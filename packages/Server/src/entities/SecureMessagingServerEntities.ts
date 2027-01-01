import { BaseEntity, EntitySaveOptions, LogError, RunView, UserInfo } from '@memberjunction/core';
import { EscapeSQLString, RegisterClass } from '@memberjunction/global';
import { getSystemUser } from '@memberjunction/server';
import {
    mjBizAppsSecureMessagingFileRequestEntity,
    mjBizAppsSecureMessagingSecureMessageEntity,
    mjBizAppsSecureMessagingSecureThreadEntity,
} from '@mj-biz-apps/secure-messaging-entities';
import {
    FILE_REQUESTS_ENTITY_NAME,
    SECURE_MESSAGES_ENTITY_NAME,
    SECURE_MESSAGING_NOTIFICATION_TYPES,
    SECURE_THREADS_ENTITY_NAME,
    isSystemUserId,
    isValidUuid,
    stampFileRequestNotificationsCompleted,
    stampInboundMessageNotificationsCompleted,
    stampNotificationsActionCompletedBatch,
} from '../services/SecureMessagingNotifier.js';

async function getSystemUserSafe(): Promise<UserInfo | undefined> {
    try {
        return await getSystemUser();
    } catch {
        return undefined;
    }
}

function toValidDate(val: unknown): Date | undefined {
    if (val instanceof Date && !Number.isNaN(val.getTime())) {
        return val;
    }
    if (typeof val === 'string') {
        const ms = Date.parse(val);
        if (!Number.isNaN(ms)) {
            return new Date(ms);
        }
    }
    return undefined;
}

/**
 * Server-side entity subclass for `MJ_BizApps_SecureMessaging: Secure Messages`.
 *
 * Stamps `ActionCompletedAt` on open `Secure Messaging: New Inbound Message` notifications when
 * a human staff user reads (`New -> Read`, scoped strictly to that staff user and time-bounded
 * to the read message so newer unread messages remain actionable) or marks replied (`-> Replied`,
 * time-bounded to the message timestamp across thread participants).
 * Registered at priority `10` so it deterministically supersedes the codegen base class (priority `1`)
 * on MJAPI hosts regardless of import order.
 */
@RegisterClass(BaseEntity, SECURE_MESSAGES_ENTITY_NAME, 10)
export class SecureMessageServerEntity extends mjBizAppsSecureMessagingSecureMessageEntity {
    public override async Save(options?: EntitySaveOptions): Promise<boolean> {
        const wasSaved = this.IsSaved;
        const oldStatus = this.GetFieldByName('Status')?.OldValue as string | undefined;
        const newStatus = this.Status;
        const direction = this.Direction;
        const threadId = this.ThreadID;
        const messageId = this.ID;
        const messageCutoff = toValidDate(this.ReceivedAt) ?? toValidDate(this.__mj_CreatedAt);

        const transitionedToRead =
            wasSaved && direction === 'Inbound' && oldStatus === 'New' && newStatus === 'Read';
        const transitionedToReplied =
            wasSaved && direction === 'Inbound' && oldStatus !== 'Replied' && newStatus === 'Replied';

        const saved = await super.Save(options);
        if (saved && isValidUuid(threadId) && (transitionedToRead || transitionedToReplied)) {
            const actorUserId = this.ContextCurrentUser?.ID;
            const sysUser = isValidUuid(actorUserId) ? await getSystemUserSafe() : undefined;
            if (isValidUuid(actorUserId) && !isSystemUserId(actorUserId, sysUser)) {
                await stampInboundMessageNotificationsCompleted(threadId, this.ContextCurrentUser, {
                    userId: transitionedToRead ? actorUserId : undefined,
                    createdBefore: messageCutoff,
                    targetMessageId: isValidUuid(messageId) ? messageId : undefined,
                    provider: this.RunViewProviderToUse,
                });
            }
        }
        return saved;
    }
}

/**
 * Server-side entity subclass for `MJ_BizApps_SecureMessaging: File Requests`.
 *
 * 1. On create (`!IsSaved`), enforces `RequestedByUserID = ContextCurrentUser.ID` server-side when
 *    created by a real non-system staff user (preventing client-supplied user-ID spoofing via GraphQL).
 * 2. Stamps `ActionCompletedAt` on open `Secure Messaging: File Request Fulfilled` notifications when
 *    staff cancels/expires a request (`-> Cancelled` / `-> Expired`) OR when an authenticated human
 *    staff user explicitly mutates (`Dirty === true`) an already-`Fulfilled` file request.
 *
 * Explicitly does NOT stamp on `Pending -> Fulfilled` (external contact upload) or on non-dirty /
 * system-user saves of a fulfilled request.
 */
@RegisterClass(BaseEntity, FILE_REQUESTS_ENTITY_NAME, 10)
export class FileRequestServerEntity extends mjBizAppsSecureMessagingFileRequestEntity {
    public override async Save(options?: EntitySaveOptions): Promise<boolean> {
        const wasSaved = this.IsSaved;
        const wasDirty = this.Dirty;
        const oldStatus = this.GetFieldByName('Status')?.OldValue as string | undefined;
        const newStatus = this.Status;
        const actorUserId = this.ContextCurrentUser?.ID;

        const closedByCancelOrExpire =
            wasSaved &&
            oldStatus !== newStatus &&
            (newStatus === 'Cancelled' || newStatus === 'Expired');
        const needsHumanCheck =
            !wasSaved ||
            (wasSaved && wasDirty && oldStatus === 'Fulfilled' && newStatus === 'Fulfilled');

        let isHumanStaffActor = false;
        if (needsHumanCheck && isValidUuid(actorUserId)) {
            const sysUser = await getSystemUserSafe();
            isHumanStaffActor = !isSystemUserId(actorUserId, sysUser);
        }

        // Enforce server-side requester attribution on create for human staff callers so a client
        // cannot spoof RequestedByUserID to another user via GraphQL.
        if (!wasSaved && isHumanStaffActor && isValidUuid(actorUserId)) {
            this.RequestedByUserID = actorUserId;
        }

        const staffAcceptedOrReviewedFulfilled =
            wasSaved &&
            wasDirty &&
            isHumanStaffActor &&
            oldStatus === 'Fulfilled' &&
            newStatus === 'Fulfilled';

        const saved = await super.Save(options);
        const requestId = this.ID;
        if (saved && isValidUuid(requestId) && (closedByCancelOrExpire || staffAcceptedOrReviewedFulfilled)) {
            await stampFileRequestNotificationsCompleted(requestId, this.ContextCurrentUser, {
                provider: this.RunViewProviderToUse,
            });
        }
        return saved;
    }
}

/**
 * Server-side entity subclass for `MJ_BizApps_SecureMessaging: Secure Threads`.
 *
 * Stamps `ActionCompletedAt` on open `Secure Messaging: New Inbound Message` AND child
 * `Secure Messaging: File Request Fulfilled` notifications (using batched `IN (...)` stamping,
 * zero N+1 waterfall) when a thread is closed, archived, or soft-deleted (including automated
 * retention / compliance workflows).
 */
@RegisterClass(BaseEntity, SECURE_THREADS_ENTITY_NAME, 10)
export class SecureThreadServerEntity extends mjBizAppsSecureMessagingSecureThreadEntity {
    public override async Save(options?: EntitySaveOptions): Promise<boolean> {
        const wasSaved = this.IsSaved;
        const oldStatus = this.GetFieldByName('Status')?.OldValue as string | undefined;
        const oldIsDeleted = Boolean(this.GetFieldByName('IsDeleted')?.OldValue);
        const newStatus = this.Status;
        const newIsDeleted = Boolean(this.IsDeleted);
        const threadId = this.ID;

        const threadClosedOrArchived =
            wasSaved &&
            oldStatus !== newStatus &&
            (newStatus === 'Closed' || newStatus === 'Archived');
        const threadSoftDeleted = wasSaved && !oldIsDeleted && newIsDeleted;

        const saved = await super.Save(options);
        if (saved && isValidUuid(threadId) && (threadClosedOrArchived || threadSoftDeleted)) {
            const rvProvider = this.RunViewProviderToUse;
            await stampInboundMessageNotificationsCompleted(threadId, this.ContextCurrentUser, {
                provider: rvProvider,
            });

            // Batch-resolve open File Request Fulfilled notifications for child file requests in
            // this thread (single projected RunView + chunked IN(...) stamp — no N+1 waterfall).
            try {
                const rv = new RunView(rvProvider);
                const frRes = await rv.RunView<{ ID: string }>({
                    EntityName: FILE_REQUESTS_ENTITY_NAME,
                    ExtraFilter: `ThreadID = '${EscapeSQLString(threadId.trim())}'`,
                    Fields: ['ID'],
                    ResultType: 'simple',
                }, this.ContextCurrentUser);
                if (frRes.Success && frRes.Results && frRes.Results.length > 0) {
                    const requestIds = frRes.Results.map(fr => fr.ID).filter(isValidUuid);
                    if (requestIds.length > 0) {
                        await stampNotificationsActionCompletedBatch(
                            requestIds,
                            SECURE_MESSAGING_NOTIFICATION_TYPES.FILE_REQUEST_FULFILLED,
                            this.ContextCurrentUser,
                            { provider: rvProvider }
                        );
                    }
                }
            } catch (e) {
                LogError(
                    `Secure Messaging thread closure file-request notification cleanup failed: ` +
                    `${e instanceof Error ? e.message : String(e)}`
                );
            }
        }
        return saved;
    }
}
