import { BaseEntity, EntitySaveOptions, LogError, RunView } from '@memberjunction/core';
import { EscapeSQLString, RegisterClass } from '@memberjunction/global';
import {
    mjBizAppsSecureMessagingFileRequestEntity,
    mjBizAppsSecureMessagingSecureMessageEntity,
    mjBizAppsSecureMessagingSecureThreadEntity,
} from '@mj-biz-apps/secure-messaging-entities';
import {
    FILE_REQUESTS_ENTITY_NAME,
    SECURE_MESSAGES_ENTITY_NAME,
    SECURE_THREADS_ENTITY_NAME,
    isValidUuid,
    stampFileRequestNotificationsCompleted,
    stampInboundMessageNotificationsCompleted,
} from '../services/SecureMessagingNotifier.js';

/**
 * Server-side entity subclass for `MJ_BizApps_SecureMessaging: Secure Messages`.
 *
 * Stamps `ActionCompletedAt` on open `Secure Messaging: New Inbound Message` notifications when
 * staff reads (`New -> Read`) or marks replied (`-> Replied`) an inbound message.
 * Registered at priority `10` so it deterministically supersedes the codegen base class (auto-assigned priority `1`) on MJAPI hosts regardless of import order.
 */
@RegisterClass(BaseEntity, SECURE_MESSAGES_ENTITY_NAME, 10)
export class SecureMessageServerEntity extends mjBizAppsSecureMessagingSecureMessageEntity {
    public override async Save(options?: EntitySaveOptions): Promise<boolean> {
        const wasSaved = this.IsSaved;
        const oldStatus = this.GetFieldByName('Status')?.OldValue as string | undefined;
        const newStatus = this.Status;
        const direction = this.Direction;
        const threadId = this.ThreadID;

        const transitionedToRead =
            wasSaved && direction === 'Inbound' && oldStatus === 'New' && newStatus === 'Read';
        const transitionedToReplied =
            wasSaved && direction === 'Inbound' && oldStatus !== 'Replied' && newStatus === 'Replied';

        const saved = await super.Save(options);
        if (saved && isValidUuid(threadId)) {
            if (transitionedToReplied) {
                // Replying resolves the thread's open inbound notifications across all participants.
                await stampInboundMessageNotificationsCompleted(threadId, this.ContextCurrentUser);
            } else if (transitionedToRead) {
                // Reading resolves ONLY the acting staff member's own notification.
                const actorUserId = this.ContextCurrentUser?.ID;
                if (isValidUuid(actorUserId)) {
                    await stampInboundMessageNotificationsCompleted(threadId, this.ContextCurrentUser, {
                        userId: actorUserId,
                    });
                }
            }
        }
        return saved;
    }
}

/**
 * Server-side entity subclass for `MJ_BizApps_SecureMessaging: File Requests`.
 *
 * Stamps `ActionCompletedAt` on open `Secure Messaging: File Request Fulfilled` notifications when
 * staff cancels/expires a request (`-> Cancelled` / `-> Expired`) OR updates/accepts/completes an
 * already-`Fulfilled` file request (`Fulfilled -> Fulfilled`).
 *
 * Explicitly does NOT stamp on `Pending -> Fulfilled` (that transition is the external contact
 * fulfilling the request and triggers the new notification instead).
 */
@RegisterClass(BaseEntity, FILE_REQUESTS_ENTITY_NAME, 10)
export class FileRequestServerEntity extends mjBizAppsSecureMessagingFileRequestEntity {
    public override async Save(options?: EntitySaveOptions): Promise<boolean> {
        const wasSaved = this.IsSaved;
        const oldStatus = this.GetFieldByName('Status')?.OldValue as string | undefined;
        const newStatus = this.Status;
        const requestId = this.ID;

        const closedByCancelOrExpire =
            wasSaved &&
            oldStatus !== newStatus &&
            (newStatus === 'Cancelled' || newStatus === 'Expired');
        const staffAcceptedOrReviewedFulfilled =
            wasSaved && oldStatus === 'Fulfilled' && newStatus === 'Fulfilled';

        const saved = await super.Save(options);
        if (saved && isValidUuid(requestId) && (closedByCancelOrExpire || staffAcceptedOrReviewedFulfilled)) {
            await stampFileRequestNotificationsCompleted(requestId, this.ContextCurrentUser);
        }
        return saved;
    }
}

/**
 * Server-side entity subclass for `MJ_BizApps_SecureMessaging: Secure Threads`.
 *
 * Stamps `ActionCompletedAt` on open `Secure Messaging: New Inbound Message` notifications when
 * staff closes, archives, or soft-deletes a thread. On soft-delete (`IsDeleted: false -> true`),
 * also resolves any open `Secure Messaging: File Request Fulfilled` notifications for the thread's
 * file requests so soft-deleted threads never leave dangling actionable items.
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
            await stampInboundMessageNotificationsCompleted(threadId, this.ContextCurrentUser);

            if (threadSoftDeleted) {
                try {
                    const rv = new RunView();
                    const frRes = await rv.RunView<{ ID: string }>({
                        EntityName: FILE_REQUESTS_ENTITY_NAME,
                        ExtraFilter: `ThreadID = '${EscapeSQLString(threadId.trim())}'`,
                        Fields: ['ID'],
                        ResultType: 'simple',
                    }, this.ContextCurrentUser);
                    if (frRes.Success && frRes.Results) {
                        for (const fr of frRes.Results) {
                            if (isValidUuid(fr.ID)) {
                                await stampFileRequestNotificationsCompleted(fr.ID, this.ContextCurrentUser);
                            }
                        }
                    }
                } catch (e) {
                    LogError(
                        `Secure Messaging soft-delete file-request notification cleanup failed: ` +
                        `${e instanceof Error ? e.message : String(e)}`
                    );
                }
            }
        }
        return saved;
    }
}
