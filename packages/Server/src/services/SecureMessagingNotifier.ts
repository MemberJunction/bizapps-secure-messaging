import { BaseEntity, IRunViewProvider, LogError, LogStatus, Metadata, RunView, UserInfo } from '@memberjunction/core';
import { UserInfoEngine } from '@memberjunction/core-entities';
import { EscapeSQLString } from '@memberjunction/global';
import { getSystemUser } from '@memberjunction/server';
import { UserCache } from '@memberjunction/sqlserver-dataprovider';
import { CommunicationEngine } from '@memberjunction/communication-engine';
import { Message } from '@memberjunction/communication-types';
import {
    NotificationEngine,
    NotificationResult,
    SendNotificationParams,
} from '@memberjunction/notifications';
import {
    MessageNotification,
    PortalAuthService,
    getSecureMessagingConfig,
} from '@mj-biz-apps/secure-messaging-core';

/** Canonical `MJ: User Notification Types` names shipped by `bizapps-secure-messaging`. */
export const SECURE_MESSAGING_NOTIFICATION_TYPES = {
    NEW_INBOUND_MESSAGE: 'Secure Messaging: New Inbound Message',
    FILE_REQUEST_FULFILLED: 'Secure Messaging: File Request Fulfilled',
} as const;

/** Canonical `MJ: User Notification Types` primary keys from `metadata/notification-types/`. */
export const SECURE_MESSAGING_NOTIFICATION_TYPE_IDS = {
    NEW_INBOUND_MESSAGE: '63F41C08-DBED-49A7-AAF6-6285A0F36F68',
    FILE_REQUEST_FULFILLED: '0AEB4424-D9B8-41BF-A981-F1911510DD7F',
} as const;

/** `MJ: Applications.ID` for the Secure Messages application (`metadata/applications/`). */
export const SECURE_MESSAGING_APPLICATION_ID = '1D153638-D221-4BED-B1DD-942F40EDAC83';

export const SECURE_THREADS_ENTITY_NAME = 'MJ_BizApps_SecureMessaging: Secure Threads';
export const FILE_REQUESTS_ENTITY_NAME = 'MJ_BizApps_SecureMessaging: File Requests';
export const SECURE_MESSAGES_ENTITY_NAME = 'MJ_BizApps_SecureMessaging: Secure Messages';
const USER_NOTIFICATIONS_ENTITY_NAME = 'MJ: User Notifications';
const USER_NOTIFICATION_TYPES_ENTITY_NAME = 'MJ: User Notification Types';

const UUID_REGEX = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
const BATCH_CHUNK_SIZE = 200;

/**
 * Generic, static notification copy enforcing the Zero Plaintext Leakage security invariant.
 * Neither title nor message may ever interpolate thread subjects, message bodies, decrypted
 * plaintext, contact PII, original filenames, file-request titles/instructions, or magic-link tokens.
 */
const INBOUND_MESSAGE_TITLE = 'New encrypted message in secure thread';
const INBOUND_MESSAGE_BODY =
    'An external contact posted a new encrypted message in a secure thread. Open Secure Messaging to read and respond.';

const FILE_REQUEST_FULFILLED_TITLE = 'Secure file request fulfilled';
const FILE_REQUEST_FULFILLED_BODY =
    'An external contact uploaded and completed a requested file in a secure thread. Open Secure Messaging to review it.';

/**
 * Edge-10-compatible extension of {@link SendNotificationParams}.
 * Compiles cleanly against `@memberjunction/notifications@6.3.0-edge.4..8` while forwarding
 * Unified Inbox properties natively on Edge 10+.
 */
export interface UnifiedInboxNotificationParams extends SendNotificationParams {
    priority?: 'Low' | 'Normal' | 'High';
    needsAction?: boolean;
    resourceEntityName?: string;
    sourceApplicationId?: string;
    allowFallbackEmail?: boolean;
}

/** Opaque input for {@link buildInboundMessageNotificationParams} (strict structural allowlist). */
export interface BuildInboundNotificationInput {
    recipientUserId: string;
    threadId: string;
    messageId?: string;
    /** Optional `MJ: Resource Types.ID` (NOT an Entity ID). Omit unless a valid Resource Type ID is known. */
    resourceTypeId?: string;
}

/** Opaque input for {@link buildFileRequestFulfilledNotificationParams} (strict structural allowlist). */
export interface BuildFileRequestFulfilledNotificationInput {
    recipientUserId: string;
    fileRequestId: string;
    threadId: string;
    fileCount?: number;
    /** Optional `MJ: Resource Types.ID` (NOT an Entity ID). Omit unless a valid Resource Type ID is known. */
    resourceTypeId?: string;
}

/** Event passed to {@link notifyFileRequestFulfilled} when an external contact fulfills a request. */
export interface FileRequestFulfilledEvent {
    fileRequestId: string;
    threadId: string;
    requestedByUserId?: string | null;
    fileCount?: number;
    /** Optional fulfillment timestamp used to scope dedup if a request is reopened & re-fulfilled. */
    fulfilledAt?: Date | string | null;
    contextUser?: UserInfo;
}

/** Options for {@link stampNotificationsActionCompleted}. */
export interface StampActionCompletedOptions {
    resourceRecordId: string;
    /** Required notification type name or UUID — prevents accidentally stamping unrelated apps' notifications. */
    notificationTypeNameOrId: string;
    userId?: string;
    completedAt?: Date;
    /**
     * Optional upper bound on `MJ: User Notifications.__mj_CreatedAt` (inclusive) so reading or
     * replying to an older message never clears notifications for newer unread inbound messages.
     */
    createdBefore?: Date;
    /**
     * Optional specific message UUID (`ResourceConfiguration.messageId`) that triggered a Read
     * transition. When provided alongside `createdBefore`, guarantees the exact matching message
     * notification is stamped even across slight save-to-notify clock skew while newer messages'
     * notifications are left untouched.
     */
    targetMessageId?: string;
    /** Optional `IRunViewProvider` (e.g. `entity.RunViewProviderToUse`) for multi-provider hosts. */
    provider?: IRunViewProvider | null;
}

/** Outcome returned by `ActionCompletedAt` stamping helpers. */
export interface StampActionCompletedResult {
    stampedCount: number;
    failedCount: number;
}

/** Outcome returned by participant-authorized acknowledgement helpers. */
export interface AcknowledgeNotificationResult extends StampActionCompletedResult {
    authorized: boolean;
    /** Present when a transient backend error occurred (distinct from `authorized: false` access denial). */
    error?: string;
}

interface ThreadOwnerRow {
    ID: string;
    CreatedByUserID: string | null;
    IsDeleted: boolean;
    Status: string;
}

interface FileRequestStaffRow {
    RequestedByUserID: string | null;
}

interface OutboundSenderRow {
    Sender: string;
}

interface UserIdRow {
    ID: string;
    IsActive?: boolean;
}

interface NotificationTypeIdRow {
    ID: string;
}

/* ─── Bounded in-memory deduplication guard (per-process) ─── */

const MAX_DEDUP_KEYS = 2000;
const _sentNotificationKeys = new Set<string>();

function claimDedupKey(key: string): boolean {
    if (_sentNotificationKeys.has(key)) {
        return false;
    }
    if (_sentNotificationKeys.size >= MAX_DEDUP_KEYS) {
        const oldest = _sentNotificationKeys.values().next().value;
        if (oldest !== undefined) {
            _sentNotificationKeys.delete(oldest);
        }
    }
    _sentNotificationKeys.add(key);
    return true;
}

function releaseDedupKey(key: string): void {
    _sentNotificationKeys.delete(key);
}

/** Clears the in-process notification deduplication cache and memoized schema probe (intended for unit tests). */
export function clearNotificationDedupCache(): void {
    _sentNotificationKeys.clear();
    _actionCompletedAtColumnAvailable = null;
}

/* ─── Validation & Zero-Plaintext Opaque Reference Helpers ─── */

/** Returns true iff `value` is a strictly well-formed UUID string. */
export function isValidUuid(value: unknown): value is string {
    return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

/**
 * Produces an opaque short reference code (e.g. `THR-A1B2C3D4`, `FRQ-0AEB4424`) strictly from
 * hex characters of a validated UUID. Never echoes arbitrary caller-supplied strings.
 */
export function formatOpaqueReference(prefix: 'THR' | 'FRQ', id: string): string {
    if (!isValidUuid(id)) {
        return `${prefix}-OPAQUE`;
    }
    const hexOnly = id.trim().replace(/-/g, '').toUpperCase().slice(0, 8);
    return `${prefix}-${hexOnly}`;
}

function normalizePositiveCount(raw: number | undefined): number {
    if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 1) {
        return 1;
    }
    return Math.floor(raw);
}

function deduplicateUserIds(ids: readonly (string | null | undefined)[]): string[] {
    const seen = new Set<string>();
    const result: string[] = [];
    for (const raw of ids) {
        if (!isValidUuid(raw)) continue;
        const trimmed = raw.trim();
        const key = trimmed.toLowerCase();
        if (!seen.has(key)) {
            seen.add(key);
            result.push(trimmed);
        }
    }
    return result;
}

/** Returns true when `userId` matches the system user's ID (case-insensitive). */
export function isSystemUserId(userId: string | null | undefined, systemUser?: UserInfo | null): boolean {
    if (!isValidUuid(userId) || !isValidUuid(systemUser?.ID)) {
        return false;
    }
    return userId.trim().toLowerCase() === systemUser.ID.trim().toLowerCase();
}

/* ─── Pure Zero-Plaintext Payload Builders ─── */

/**
 * Builds the Unified Inbox notification payload for `Secure Messaging: New Inbound Message`.
 *
 * SECURITY INVARIANT (Zero Plaintext Leakage):
 * Uses a strict structural allowlist (`recipientUserId`, `threadId`, optional `messageId`,
 * optional `resourceTypeId`) and static generic copy. Message bodies, decrypted plaintext,
 * confidential subject lines, sender identities/emails, and magic-link tokens can never enter
 * `title`, `message`, `templateData`, or `resourceConfiguration`.
 *
 * Note: `resourceTypeId` is intentionally omitted unless the caller passes a verified
 * `MJ: Resource Types.ID` (NEVER an `MJ: Entities.ID`, which would violate the ResourceTypeID FK).
 */
export function buildInboundMessageNotificationParams(
    input: BuildInboundNotificationInput
): UnifiedInboxNotificationParams {
    const recipientUserId = input.recipientUserId.trim();
    const threadId = input.threadId.trim();
    if (!isValidUuid(recipientUserId)) {
        throw new Error('Invalid recipientUserId: expected UUID');
    }
    if (!isValidUuid(threadId)) {
        throw new Error('Invalid threadId: expected UUID');
    }

    const threadReference = formatOpaqueReference('THR', threadId);
    const safeMessageId = isValidUuid(input.messageId) ? input.messageId.trim() : undefined;
    const safeResourceTypeId = isValidUuid(input.resourceTypeId) ? input.resourceTypeId.trim() : undefined;

    const templateData: Record<string, string> = {
        threadId,
        threadReference,
        direction: 'Inbound',
    };
    if (safeMessageId) {
        templateData.messageId = safeMessageId;
    }

    return {
        userId: recipientUserId,
        typeNameOrId: SECURE_MESSAGING_NOTIFICATION_TYPES.NEW_INBOUND_MESSAGE,
        title: INBOUND_MESSAGE_TITLE,
        message: INBOUND_MESSAGE_BODY,
        priority: 'High',
        needsAction: true,
        resourceEntityName: SECURE_THREADS_ENTITY_NAME,
        ...(safeResourceTypeId ? { resourceTypeId: safeResourceTypeId } : {}),
        resourceRecordId: threadId,
        sourceApplicationId: SECURE_MESSAGING_APPLICATION_ID,
        templateData,
        resourceConfiguration: {
            entity: SECURE_THREADS_ENTITY_NAME,
            recordId: threadId,
            threadId,
            threadReference,
            ...(safeMessageId ? { messageId: safeMessageId } : {}),
            applicationId: SECURE_MESSAGING_APPLICATION_ID,
        },
    };
}

/**
 * Builds the Unified Inbox notification payload for `Secure Messaging: File Request Fulfilled`.
 *
 * SECURITY INVARIANT (Zero Plaintext Leakage):
 * Uses a strict structural allowlist (`recipientUserId`, `fileRequestId`, `threadId`,
 * `fileCount`, optional `resourceTypeId`) and static generic copy. Original filenames,
 * file request titles/instructions, thread subjects, contact PII, and message plaintext
 * can never enter `title`, `message`, `templateData`, or `resourceConfiguration`.
 */
export function buildFileRequestFulfilledNotificationParams(
    input: BuildFileRequestFulfilledNotificationInput
): UnifiedInboxNotificationParams {
    const recipientUserId = input.recipientUserId.trim();
    const fileRequestId = input.fileRequestId.trim();
    const threadId = input.threadId.trim();
    if (!isValidUuid(recipientUserId)) {
        throw new Error('Invalid recipientUserId: expected UUID');
    }
    if (!isValidUuid(fileRequestId)) {
        throw new Error('Invalid fileRequestId: expected UUID');
    }
    if (!isValidUuid(threadId)) {
        throw new Error('Invalid threadId: expected UUID');
    }

    const requestReference = formatOpaqueReference('FRQ', fileRequestId);
    const threadReference = formatOpaqueReference('THR', threadId);
    const fileCount = normalizePositiveCount(input.fileCount);
    const safeResourceTypeId = isValidUuid(input.resourceTypeId) ? input.resourceTypeId.trim() : undefined;

    return {
        userId: recipientUserId,
        typeNameOrId: SECURE_MESSAGING_NOTIFICATION_TYPES.FILE_REQUEST_FULFILLED,
        title: FILE_REQUEST_FULFILLED_TITLE,
        message: FILE_REQUEST_FULFILLED_BODY,
        priority: 'Normal',
        needsAction: true,
        resourceEntityName: FILE_REQUESTS_ENTITY_NAME,
        ...(safeResourceTypeId ? { resourceTypeId: safeResourceTypeId } : {}),
        resourceRecordId: fileRequestId,
        sourceApplicationId: SECURE_MESSAGING_APPLICATION_ID,
        templateData: {
            fileRequestId,
            requestReference,
            threadId,
            threadReference,
            fileCount,
        },
        resourceConfiguration: {
            entity: FILE_REQUESTS_ENTITY_NAME,
            recordId: fileRequestId,
            fileRequestId,
            requestReference,
            threadId,
            threadReference,
            fileCount,
            applicationId: SECURE_MESSAGING_APPLICATION_ID,
        },
    };
}

/**
 * Thin typed wrapper over `NotificationEngine.Instance.SendNotification` that configures the
 * engine idempotently and forwards Edge-10 Unified Inbox fields cleanly.
 */
export async function sendUnifiedInboxNotification(
    params: UnifiedInboxNotificationParams,
    contextUser: UserInfo
): Promise<NotificationResult> {
    await NotificationEngine.Instance.Config(false, contextUser);
    return NotificationEngine.Instance.SendNotification(params as SendNotificationParams, contextUser);
}

/* ─── Strict Participant-Only Staff Recipient & Authorization Resolution ─── */

/**
 * Filters candidate staff user IDs to exclude the system user and any deactivated (`IsActive = false`)
 * user accounts. Uses `UserCache.Instance.Users` first and queries `MJ: Users` for any IDs not in
 * cache (when `UserCache` is populated or `MJ: Users` responds).
 */
async function filterActiveHumanStaffUsers(
    candidateIds: readonly string[],
    systemUser: UserInfo
): Promise<string[]> {
    const humanIds = deduplicateUserIds(candidateIds).filter(id => !isSystemUserId(id, systemUser));
    if (humanIds.length === 0) return [];

    const cachedUsers = Array.isArray(UserCache.Instance?.Users) ? UserCache.Instance.Users : [];
    const byId = new Map<string, { IsActive?: boolean }>();
    for (const u of cachedUsers) {
        if (isValidUuid(u?.ID)) {
            byId.set(u.ID.trim().toLowerCase(), u);
        }
    }

    const active: string[] = [];
    const missingFromCache: string[] = [];

    for (const id of humanIds) {
        const cached = byId.get(id.toLowerCase());
        if (cached) {
            if (cached.IsActive !== false) {
                active.push(id);
            }
        } else {
            missingFromCache.push(id);
        }
    }

    if (missingFromCache.length > 0) {
        try {
            const inClause = missingFromCache.map(id => `'${EscapeSQLString(id)}'`).join(', ');
            const rv = new RunView();
            const res = await rv.RunView<UserIdRow>({
                EntityName: 'MJ: Users',
                ExtraFilter: `ID IN (${inClause})`,
                Fields: ['ID', 'IsActive'],
                ResultType: 'simple',
            }, systemUser);
            if (res.Success && Array.isArray(res.Results) && res.Results.length > 0) {
                const dbMap = new Map<string, boolean>();
                for (const row of res.Results) {
                    if (isValidUuid(row.ID)) {
                        dbMap.set(row.ID.trim().toLowerCase(), row.IsActive !== false);
                    }
                }
                for (const id of missingFromCache) {
                    // Fail closed: allow only confirmed active rows.
                    if (dbMap.get(id.toLowerCase()) === true) {
                        active.push(id);
                    }
                }
            } else if (!res.Success) {
                // Fail closed on query error for unknown users rather than emailing deactivated staff.
                LogError(`Secure Messaging active-user check failed: ${res.ErrorMessage || 'unknown error'}`);
            }
        } catch (e) {
            LogError(`Secure Messaging active-user lookup error: ${e instanceof Error ? e.message : String(e)}`);
        }
    }

    return deduplicateUserIds(active);
}

async function resolveActiveUsersByEmails(emails: readonly string[], systemUser: UserInfo): Promise<string[]> {
    const normalized = [...new Set(emails.map(e => e.trim().toLowerCase()).filter(Boolean))];
    if (normalized.length === 0) return [];

    const matchedIds: string[] = [];
    const missingEmails: string[] = [];

    const cachedUsers = Array.isArray(UserCache.Instance?.Users) ? UserCache.Instance.Users : [];
    for (const email of normalized) {
        const hit = cachedUsers.find(
            u => u?.Email?.toLowerCase() === email && isValidUuid(u.ID) && !isSystemUserId(u.ID, systemUser)
        );
        if (hit) {
            if (hit.IsActive !== false) {
                matchedIds.push(hit.ID);
            }
        } else {
            missingEmails.push(email);
        }
    }

    if (missingEmails.length > 0) {
        const inClause = missingEmails.map(e => `'${EscapeSQLString(e)}'`).join(', ');
        const rv = new RunView();
        const res = await rv.RunView<UserIdRow>({
            EntityName: 'MJ: Users',
            ExtraFilter: `LOWER(Email) IN (${inClause}) AND IsActive = 1`,
            Fields: ['ID'],
            ResultType: 'simple',
        }, systemUser);
        if (res.Success && res.Results) {
            for (const row of res.Results) {
                if (isValidUuid(row.ID) && !isSystemUserId(row.ID, systemUser)) {
                    matchedIds.push(row.ID);
                }
            }
        }
    }

    return deduplicateUserIds(matchedIds);
}

/**
 * Resolves strictly authorized direct staff participants on an active (non-deleted) `SecureThread`
 * from primary-key UserID grants ONLY (`SecureThread.CreatedByUserID` and `FileRequest.RequestedByUserID`),
 * mirroring Tier-0 `EntityAccessPolicy` rules 10 & 40 (`InheritUpHierarchy = false`, zero broadcast).
 *
 * NEVER consults email strings (so imported/spoofed `Sender` addresses can never grant authorization).
 */
export async function resolveAuthorizedThreadStaffUsers(
    threadId: string,
    systemUser: UserInfo
): Promise<string[]> {
    if (!isValidUuid(threadId)) {
        return [];
    }
    const escapedThreadId = EscapeSQLString(threadId.trim());
    const rv = new RunView();

    const [threadRes, fileReqRes] = await rv.RunViews([
        {
            EntityName: SECURE_THREADS_ENTITY_NAME,
            ExtraFilter: `ID = '${escapedThreadId}'`,
            Fields: ['ID', 'CreatedByUserID', 'IsDeleted', 'Status'],
            MaxRows: 1,
            ResultType: 'simple',
        },
        {
            EntityName: FILE_REQUESTS_ENTITY_NAME,
            ExtraFilter: `ThreadID = '${escapedThreadId}' AND RequestedByUserID IS NOT NULL`,
            Fields: ['RequestedByUserID'],
            ResultType: 'simple',
        },
    ], systemUser);

    if (!threadRes?.Success) {
        throw new Error(threadRes?.ErrorMessage || 'Failed to load Secure Thread for authorization');
    }
    const thread = threadRes.Results?.[0] as ThreadOwnerRow | undefined;
    if (!thread || thread.IsDeleted) {
        return [];
    }

    const candidates: Array<string | null | undefined> = [thread.CreatedByUserID];
    if (fileReqRes?.Success && Array.isArray(fileReqRes.Results)) {
        for (const row of fileReqRes.Results as FileRequestStaffRow[]) {
            candidates.push(row.RequestedByUserID);
        }
    }

    return deduplicateUserIds(candidates).filter(id => !isSystemUserId(id, systemUser));
}

/**
 * Resolves the active human staff notification recipients of a `SecureThread` under strict Tier-0
 * participant-only isolation (`InheritUpHierarchy = false`, zero broadcast, immediate soft-delete
 * revocation, active human staff users only):
 *   1. `SecureThread.CreatedByUserID`
 *   2. `FileRequest.RequestedByUserID` for file requests on the thread
 *   3. Fallback ONLY when (1) + (2) yield zero active human users (e.g. promoted threads whose
 *      `CreatedByUserID` is NULL or system): active MJ Users matching native (`IsImported = 0`)
 *      outbound `SecureMessage.Sender` email addresses on the thread. Imported insecure-channel
 *      messages (`IsImported = 1`) are explicitly excluded so spoofed email headers cannot hijack
 *      recipient resolution.
 */
export async function resolveThreadStaffRecipients(
    threadId: string,
    systemUser: UserInfo
): Promise<string[]> {
    if (!isValidUuid(threadId)) {
        return [];
    }
    const escapedThreadId = EscapeSQLString(threadId.trim());
    const rv = new RunView();

    const [threadRes, fileReqRes] = await rv.RunViews([
        {
            EntityName: SECURE_THREADS_ENTITY_NAME,
            ExtraFilter: `ID = '${escapedThreadId}'`,
            Fields: ['ID', 'CreatedByUserID', 'IsDeleted', 'Status'],
            MaxRows: 1,
            ResultType: 'simple',
        },
        {
            EntityName: FILE_REQUESTS_ENTITY_NAME,
            ExtraFilter: `ThreadID = '${escapedThreadId}' AND RequestedByUserID IS NOT NULL`,
            Fields: ['RequestedByUserID'],
            ResultType: 'simple',
        },
    ], systemUser);

    if (!threadRes?.Success) {
        LogError(
            `Secure Messaging recipient lookup failed for ${formatOpaqueReference('THR', threadId)}: ` +
            `${threadRes?.ErrorMessage || 'unknown error'}`
        );
        return [];
    }
    const thread = threadRes.Results?.[0] as ThreadOwnerRow | undefined;
    if (!thread || thread.IsDeleted) {
        return [];
    }

    const candidates: Array<string | null | undefined> = [thread.CreatedByUserID];
    if (fileReqRes?.Success && Array.isArray(fileReqRes.Results)) {
        for (const row of fileReqRes.Results as FileRequestStaffRow[]) {
            candidates.push(row.RequestedByUserID);
        }
    }

    const directActiveRecipients = await filterActiveHumanStaffUsers(deduplicateUserIds(candidates), systemUser);
    if (directActiveRecipients.length > 0) {
        return directActiveRecipients;
    }

    // Fallback for promoted/backfilled threads whose CreatedByUserID is NULL or system user.
    // Strictly requires IsImported = 0 so spoofed insecure-channel From headers can never become recipients.
    const outboundRes = await rv.RunView<OutboundSenderRow>({
        EntityName: SECURE_MESSAGES_ENTITY_NAME,
        ExtraFilter: `ThreadID = '${escapedThreadId}' AND Direction = 'Outbound' AND IsImported = 0`,
        Fields: ['Sender'],
        OrderBy: 'ReceivedAt DESC',
        MaxRows: 10,
        ResultType: 'simple',
    }, systemUser);
    if (!outboundRes.Success || !outboundRes.Results || outboundRes.Results.length === 0) {
        return [];
    }

    return resolveActiveUsersByEmails(outboundRes.Results.map(r => r.Sender), systemUser);
}

/* ─── Unified Inbox Senders ─── */

/**
 * Sends `Secure Messaging: New Inbound Message` via `NotificationEngine.Instance.SendNotification`
 * to each assigned active staff owner of the thread when an external contact posts an inbound message.
 * Strictly enforces Zero Plaintext Leakage and never throws into message persistence.
 */
export async function notifyInboundSecureMessage(
    event: MessageNotification,
    contextUser?: UserInfo
): Promise<NotificationResult[]> {
    if (event.direction !== 'Inbound') {
        return [];
    }
    if (!isValidUuid(event.threadId)) {
        LogStatus('Secure Messaging inbound notify: skipped (threadId is not a valid UUID).');
        return [];
    }

    try {
        const systemUser = contextUser ?? await getSystemUser();
        const recipients = await resolveThreadStaffRecipients(event.threadId, systemUser);
        if (recipients.length === 0) {
            LogStatus(
                `Secure Messaging inbound notify: skipped (no active staff owners for thread ${formatOpaqueReference('THR', event.threadId)}).`
            );
            return [];
        }

        const results: NotificationResult[] = [];

        for (const recipientUserId of recipients) {
            const dedupScope = isValidUuid(event.messageId) ? event.messageId.trim().toLowerCase() : null;
            const dedupKey = dedupScope ? `inbound:${dedupScope}:${recipientUserId.toLowerCase()}` : null;
            if (dedupKey && !claimDedupKey(dedupKey)) {
                continue;
            }

            try {
                const params = buildInboundMessageNotificationParams({
                    recipientUserId,
                    threadId: event.threadId,
                    messageId: event.messageId,
                });
                const result = await sendUnifiedInboxNotification(params, systemUser);
                results.push(result);
                if (!result.success) {
                    // Only release dedup key if no in-app notification was persisted (prevents duplicate in-app rows on partial channel failure).
                    if (dedupKey && !result.inAppNotificationId) {
                        releaseDedupKey(dedupKey);
                    }
                    LogError(
                        `Secure Messaging inbound notify failed for ${formatOpaqueReference('THR', event.threadId)}: ` +
                        `${(result.errors ?? []).join('; ') || 'unknown error'}`
                    );
                }
            } catch (err) {
                if (dedupKey) releaseDedupKey(dedupKey);
                LogError(`Secure Messaging inbound notify error: ${err instanceof Error ? err.message : String(err)}`);
            }
        }

        return results;
    } catch (e) {
        LogError(`Secure Messaging inbound notify error: ${e instanceof Error ? e.message : String(e)}`);
        return [];
    }
}

/**
 * Sends `Secure Messaging: File Request Fulfilled` via `NotificationEngine.Instance.SendNotification`
 * to the requesting active staff user (falling back to the thread creator when `RequestedByUserID` is
 * null/inactive/system) when an external contact completes/uploads a file for a `FileRequest`.
 * Strictly enforces Zero Plaintext Leakage (no filenames, no request title/instructions) and never throws.
 */
export async function notifyFileRequestFulfilled(
    event: FileRequestFulfilledEvent
): Promise<NotificationResult | null> {
    if (!isValidUuid(event.fileRequestId) || !isValidUuid(event.threadId)) {
        LogStatus('Secure Messaging file-request notify: skipped (invalid fileRequestId or threadId).');
        return null;
    }

    try {
        const systemUser = event.contextUser ?? await getSystemUser();
        const escapedThreadId = EscapeSQLString(event.threadId.trim());
        const rv = new RunView();
        const threadRes = await rv.RunView<ThreadOwnerRow>({
            EntityName: SECURE_THREADS_ENTITY_NAME,
            ExtraFilter: `ID = '${escapedThreadId}'`,
            Fields: ['ID', 'CreatedByUserID', 'IsDeleted', 'Status'],
            MaxRows: 1,
            ResultType: 'simple',
        }, systemUser);

        const thread = threadRes.Success ? threadRes.Results?.[0] : undefined;
        if (!thread || thread.IsDeleted) {
            return null;
        }

        // Prefer active RequestedByUserID; fall back to active thread creator only when needed.
        let recipientUserId: string | null = null;
        if (isValidUuid(event.requestedByUserId)) {
            const activeReq = await filterActiveHumanStaffUsers([event.requestedByUserId], systemUser);
            recipientUserId = activeReq[0] ?? null;
        }
        if (!recipientUserId && isValidUuid(thread.CreatedByUserID)) {
            const activeOwner = await filterActiveHumanStaffUsers([thread.CreatedByUserID], systemUser);
            recipientUserId = activeOwner[0] ?? null;
        }

        if (!recipientUserId) {
            LogStatus(
                `Secure Messaging file-request notify: skipped (no active requesting staff user for ${formatOpaqueReference('FRQ', event.fileRequestId)}).`
            );
            return null;
        }

        const fulfilledStamp = event.fulfilledAt
            ? (event.fulfilledAt instanceof Date ? event.fulfilledAt.toISOString() : String(event.fulfilledAt))
            : 'fulfilled';
        const dedupKey = `filereq:${event.fileRequestId.trim().toLowerCase()}:${recipientUserId.toLowerCase()}:${fulfilledStamp}`;
        if (!claimDedupKey(dedupKey)) {
            return null;
        }

        try {
            const params = buildFileRequestFulfilledNotificationParams({
                recipientUserId,
                fileRequestId: event.fileRequestId,
                threadId: event.threadId,
                fileCount: event.fileCount,
            });
            const result = await sendUnifiedInboxNotification(params, systemUser);
            if (!result.success) {
                if (!result.inAppNotificationId) {
                    releaseDedupKey(dedupKey);
                }
                LogError(
                    `Secure Messaging file-request notify failed for ${formatOpaqueReference('FRQ', event.fileRequestId)}: ` +
                    `${(result.errors ?? []).join('; ') || 'unknown error'}`
                );
            }
            return result;
        } catch (err) {
            releaseDedupKey(dedupKey);
            LogError(`Secure Messaging file-request notify error: ${err instanceof Error ? err.message : String(err)}`);
            return null;
        }
    } catch (e) {
        LogError(`Secure Messaging file-request notify error: ${e instanceof Error ? e.message : String(e)}`);
        return null;
    }
}

/* ─── ActionCompletedAt Auto-Completion Sync ─── */

let _actionCompletedAtColumnAvailable: boolean | null = null;

/**
 * Checks once via Metadata whether `MJ: User Notifications` exposes the Edge 10 `ActionCompletedAt`
 * field. Returns `false` ONLY when entity metadata is loaded and confirms the column is absent;
 * returns `true` when present or when metadata isn't loaded (e.g. unit tests) so the SQL query
 * path still runs with error-based fallback.
 */
function hasActionCompletedAtColumn(): boolean {
    if (_actionCompletedAtColumnAvailable !== null) {
        return _actionCompletedAtColumnAvailable;
    }
    try {
        const md = new Metadata();
        const entity = md.EntityByName(USER_NOTIFICATIONS_ENTITY_NAME);
        if (entity && Array.isArray(entity.Fields) && entity.Fields.length > 0) {
            _actionCompletedAtColumnAvailable = entity.Fields.some(
                f => f.Name?.toLowerCase() === 'actioncompletedat'
            );
            return _actionCompletedAtColumnAvailable;
        }
    } catch {
        // Metadata not initialized (e.g. standalone unit tests) — let RunView decide.
    }
    return true;
}

async function resolveNotificationTypeId(
    typeNameOrId: string,
    contextUser: UserInfo
): Promise<string | null> {
    if (!typeNameOrId) return null;
    const trimmed = typeNameOrId.trim();
    if (UUID_REGEX.test(trimmed)) {
        return trimmed;
    }

    // 1. Check UserInfoEngine's cached notification types (if initialized).
    try {
        const cached = UserInfoEngine.Instance?.NotificationTypes;
        if (Array.isArray(cached) && cached.length > 0) {
            const match = cached.find(t => t.Name?.toLowerCase() === trimmed.toLowerCase());
            if (isValidUuid(match?.ID)) {
                return match.ID;
            }
        }
    } catch {
        // UserInfoEngine may not be initialized in standalone server tests.
    }

    // 2. Query MJ: User Notification Types by exact name.
    try {
        const rv = new RunView();
        const res = await rv.RunView<NotificationTypeIdRow>({
            EntityName: USER_NOTIFICATION_TYPES_ENTITY_NAME,
            ExtraFilter: `Name = '${EscapeSQLString(trimmed)}'`,
            Fields: ['ID'],
            MaxRows: 1,
            ResultType: 'simple',
        }, contextUser);
        const row = res.Success ? res.Results?.[0] : undefined;
        if (isValidUuid(row?.ID)) {
            return row.ID;
        }
    } catch {
        // Fall back to canonical metadata UUID below.
    }

    // 3. Canonical metadata UUID fallback for Secure Messaging notification types.
    if (trimmed.toLowerCase() === SECURE_MESSAGING_NOTIFICATION_TYPES.NEW_INBOUND_MESSAGE.toLowerCase()) {
        return SECURE_MESSAGING_NOTIFICATION_TYPE_IDS.NEW_INBOUND_MESSAGE;
    }
    if (trimmed.toLowerCase() === SECURE_MESSAGING_NOTIFICATION_TYPES.FILE_REQUEST_FULFILLED.toLowerCase()) {
        return SECURE_MESSAGING_NOTIFICATION_TYPE_IDS.FILE_REQUEST_FULFILLED;
    }
    return null;
}

async function resolveStampingContextUser(contextUser?: UserInfo): Promise<UserInfo> {
    try {
        const sysUser = await getSystemUser();
        if (sysUser) return sysUser;
    } catch {
        // Fall back to caller contextUser when getSystemUser is unavailable (e.g. unit tests).
    }
    if (contextUser) return contextUser;
    throw new Error('No user context available for ActionCompletedAt stamping');
}

function isMissingActionCompletedColumnError(errorMessage: string | undefined): boolean {
    if (!errorMessage) return false;
    return /ActionCompletedAt/i.test(errorMessage) &&
        /(invalid column|does not exist|no such column|unknown column)/i.test(errorMessage);
}

function extractResourceConfigMessageId(row: BaseEntity): string | null {
    try {
        const raw = row.Get('ResourceConfiguration');
        if (!raw) return null;
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        const candidate = (parsed as Record<string, unknown>)?.messageId;
        return isValidUuid(candidate) ? candidate.trim().toLowerCase() : null;
    } catch {
        return null;
    }
}

/**
 * Stamps `ActionCompletedAt` on open `MJ: User Notifications` rows matching one or more
 * `resourceRecordIds` and a REQUIRED `notificationTypeNameOrId` (chunked at 200 IDs to avoid
 * N+1 waterfalls and SQL parameter limits).
 *
 * Per Wave 4B standards: uses `RunView` with `ResultType: 'entity_object'` and
 * `row.Set('ActionCompletedAt', now)` + `row.Save()` (works both before and after Edge 10 codegen)
 * — NEVER creates `MJ: User Notifications` records directly.
 *
 * Fail-closed on type resolution: if `notificationTypeNameOrId` cannot be resolved, returns
 * `{ stampedCount: 0, failedCount: 0 }` rather than stamping unrelated apps' notifications.
 */
export async function stampNotificationsActionCompletedBatch(
    resourceRecordIds: readonly string[],
    notificationTypeNameOrId: string,
    contextUser?: UserInfo,
    options?: {
        userId?: string;
        completedAt?: Date;
        createdBefore?: Date;
        targetMessageId?: string;
        provider?: IRunViewProvider | null;
    }
): Promise<StampActionCompletedResult> {
    const validIds = deduplicateUserIds(resourceRecordIds);
    if (validIds.length === 0) {
        return { stampedCount: 0, failedCount: 0 };
    }
    if (options?.userId !== undefined && !isValidUuid(options.userId)) {
        return { stampedCount: 0, failedCount: 0 };
    }
    if (!hasActionCompletedAtColumn()) {
        return { stampedCount: 0, failedCount: 0 };
    }

    const createdBeforeMs =
        options?.createdBefore instanceof Date && !Number.isNaN(options.createdBefore.getTime())
            ? options.createdBefore.getTime()
            : null;
    const targetMessageIdLower = isValidUuid(options?.targetMessageId)
        ? options.targetMessageId.trim().toLowerCase()
        : null;
    // Allow a small persistence-lag window (5s) in SQL when matching a specific targetMessageId so
    // a notification persisted right after SecureMessage.Save() is still fetched, then filter
    // strictly by messageId/createdBefore in-memory.
    const sqlUpperBoundIso = createdBeforeMs !== null
        ? new Date(targetMessageIdLower ? createdBeforeMs + 5000 : createdBeforeMs).toISOString()
        : null;

    try {
        const effectiveUser = await resolveStampingContextUser(contextUser);
        const typeId = await resolveNotificationTypeId(notificationTypeNameOrId, effectiveUser);
        if (!typeId) {
            // Fail closed: never stamp without a resolved NotificationTypeID.
            return { stampedCount: 0, failedCount: 0 };
        }

        const completedAt = options?.completedAt ?? new Date();
        let stampedCount = 0;
        let failedCount = 0;
        const rv = options?.provider ? new RunView(options.provider) : new RunView();

        for (let i = 0; i < validIds.length; i += BATCH_CHUNK_SIZE) {
            const chunk = validIds.slice(i, i + BATCH_CHUNK_SIZE);
            const recordFilter = chunk.length === 1
                ? `ResourceRecordID = '${EscapeSQLString(chunk[0])}'`
                : `ResourceRecordID IN (${chunk.map(id => `'${EscapeSQLString(id)}'`).join(', ')})`;

            const filterParts: string[] = [
                recordFilter,
                'ActionCompletedAt IS NULL',
                `NotificationTypeID = '${EscapeSQLString(typeId)}'`,
            ];
            if (options?.userId) {
                filterParts.push(`UserID = '${EscapeSQLString(options.userId.trim())}'`);
            }
            if (sqlUpperBoundIso) {
                filterParts.push(`__mj_CreatedAt <= '${EscapeSQLString(sqlUpperBoundIso)}'`);
            }

            const result = await rv.RunView<BaseEntity>({
                EntityName: USER_NOTIFICATIONS_ENTITY_NAME,
                ExtraFilter: filterParts.join(' AND '),
                ResultType: 'entity_object',
            }, effectiveUser);

            if (!result.Success) {
                if (isMissingActionCompletedColumnError(result.ErrorMessage)) {
                    _actionCompletedAtColumnAvailable = false;
                    LogStatus('Secure Messaging ActionCompletedAt sync: skipped (pre-Edge-10 schema without ActionCompletedAt).');
                    return { stampedCount, failedCount };
                }
                LogError(`Secure Messaging ActionCompletedAt query failed: ${result.ErrorMessage || 'unknown error'}`);
                continue;
            }

            for (const row of result.Results ?? []) {
                try {
                    if (row.Get('ActionCompletedAt') != null) {
                        continue;
                    }
                    if (createdBeforeMs !== null) {
                        const rowMessageId = extractResourceConfigMessageId(row);
                        const isExactMessageMatch = targetMessageIdLower !== null && rowMessageId === targetMessageIdLower;
                        if (!isExactMessageMatch) {
                            const rawCreated = row.Get('__mj_CreatedAt');
                            const rowCreatedMs = rawCreated instanceof Date
                                ? rawCreated.getTime()
                                : (typeof rawCreated === 'string' ? Date.parse(rawCreated) : Number.NaN);
                            if (!Number.isNaN(rowCreatedMs) && rowCreatedMs > createdBeforeMs) {
                                continue;
                            }
                        }
                    }
                    row.Set('ActionCompletedAt', completedAt);
                    const saved = await row.Save();
                    if (saved) {
                        stampedCount++;
                    } else {
                        failedCount++;
                        LogError(
                            `Secure Messaging ActionCompletedAt save failed: ${row.LatestResult?.CompleteMessage || 'unknown error'}`
                        );
                    }
                } catch (rowErr) {
                    failedCount++;
                    LogError(
                        `Secure Messaging ActionCompletedAt row error: ${rowErr instanceof Error ? rowErr.message : String(rowErr)}`
                    );
                }
            }
        }

        return { stampedCount, failedCount };
    } catch (e) {
        LogError(`Secure Messaging ActionCompletedAt error: ${e instanceof Error ? e.message : String(e)}`);
        return { stampedCount: 0, failedCount: 0 };
    }
}

/**
 * Stamps `ActionCompletedAt` on open `MJ: User Notifications` rows for a single `resourceRecordId`
 * and required `notificationTypeNameOrId`.
 */
export async function stampNotificationsActionCompleted(
    options: StampActionCompletedOptions,
    contextUser?: UserInfo
): Promise<StampActionCompletedResult> {
    if (!isValidUuid(options.resourceRecordId)) {
        return { stampedCount: 0, failedCount: 0 };
    }
    return stampNotificationsActionCompletedBatch(
        [options.resourceRecordId],
        options.notificationTypeNameOrId,
        contextUser,
        {
            userId: options.userId,
            completedAt: options.completedAt,
            createdBefore: options.createdBefore,
            targetMessageId: options.targetMessageId,
            provider: options.provider,
        }
    );
}

/**
 * Stamps `ActionCompletedAt` on open `Secure Messaging: New Inbound Message` notifications
 * for a thread (e.g. when staff opens/reads/replies to/closes/archives the thread).
 */
export async function stampInboundMessageNotificationsCompleted(
    threadId: string,
    contextUser?: UserInfo,
    options?: {
        userId?: string;
        completedAt?: Date;
        createdBefore?: Date;
        targetMessageId?: string;
        provider?: IRunViewProvider | null;
    }
): Promise<StampActionCompletedResult> {
    return stampNotificationsActionCompleted(
        {
            resourceRecordId: threadId,
            notificationTypeNameOrId: SECURE_MESSAGING_NOTIFICATION_TYPES.NEW_INBOUND_MESSAGE,
            userId: options?.userId,
            completedAt: options?.completedAt,
            createdBefore: options?.createdBefore,
            targetMessageId: options?.targetMessageId,
            provider: options?.provider,
        },
        contextUser
    );
}

/**
 * Stamps `ActionCompletedAt` on open `Secure Messaging: File Request Fulfilled` notifications
 * for one or more file requests (e.g. when staff views/accepts/completes/cancels the file request,
 * or closes/archives/soft-deletes the parent thread).
 */
export async function stampFileRequestNotificationsCompleted(
    fileRequestId: string,
    contextUser?: UserInfo,
    options?: {
        userId?: string;
        completedAt?: Date;
        provider?: IRunViewProvider | null;
    }
): Promise<StampActionCompletedResult> {
    return stampNotificationsActionCompleted(
        {
            resourceRecordId: fileRequestId,
            notificationTypeNameOrId: SECURE_MESSAGING_NOTIFICATION_TYPES.FILE_REQUEST_FULFILLED,
            userId: options?.userId,
            completedAt: options?.completedAt,
            provider: options?.provider,
        },
        contextUser
    );
}

/**
 * Participant-authorized staff acknowledgement for opening/reading a thread's inbound message
 * notifications. Enforces Tier-0 direct participant ownership (`CreatedByUserID` / `RequestedByUserID`
 * ONLY — never email fallback) before stamping `ActionCompletedAt` scoped strictly to `callerUser.ID`.
 */
export async function acknowledgeThreadInboundNotifications(
    threadId: string,
    callerUser: UserInfo
): Promise<AcknowledgeNotificationResult> {
    if (!isValidUuid(threadId) || !isValidUuid(callerUser?.ID)) {
        return { authorized: false, stampedCount: 0, failedCount: 0 };
    }
    try {
        const systemUser = await resolveStampingContextUser(callerUser);
        if (isSystemUserId(callerUser.ID, systemUser)) {
            return { authorized: false, stampedCount: 0, failedCount: 0 };
        }
        const authorizedUsers = await resolveAuthorizedThreadStaffUsers(threadId, systemUser);
        const callerIdLower = callerUser.ID.trim().toLowerCase();
        if (!authorizedUsers.some(id => id.toLowerCase() === callerIdLower)) {
            return { authorized: false, stampedCount: 0, failedCount: 0 };
        }
        const stamped = await stampInboundMessageNotificationsCompleted(threadId, systemUser, {
            userId: callerUser.ID,
        });
        return { authorized: true, ...stamped };
    } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        LogError(`Secure Messaging acknowledge thread error: ${msg}`);
        return { authorized: false, stampedCount: 0, failedCount: 0, error: msg };
    }
}

/**
 * Participant-authorized staff acknowledgement when staff views, accepts, or completes a
 * fulfilled `FileRequest`. Verifies `callerUser` is either `FileRequest.RequestedByUserID` or
 * a direct staff participant on the parent non-deleted `SecureThread` (never email fallback)
 * before stamping `ActionCompletedAt` on open `Secure Messaging: File Request Fulfilled` notifications.
 */
export async function acknowledgeFileRequestFulfilledNotifications(
    fileRequestId: string,
    callerUser: UserInfo,
    options?: { resolveForAllParticipants?: boolean; expectedThreadId?: string }
): Promise<AcknowledgeNotificationResult> {
    if (!isValidUuid(fileRequestId) || !isValidUuid(callerUser?.ID)) {
        return { authorized: false, stampedCount: 0, failedCount: 0 };
    }
    if (options?.expectedThreadId !== undefined && !isValidUuid(options.expectedThreadId)) {
        return { authorized: false, stampedCount: 0, failedCount: 0 };
    }
    try {
        const systemUser = await resolveStampingContextUser(callerUser);
        if (isSystemUserId(callerUser.ID, systemUser)) {
            return { authorized: false, stampedCount: 0, failedCount: 0 };
        }

        const rv = new RunView();
        const frRes = await rv.RunView<{ ID: string; ThreadID: string; RequestedByUserID: string | null }>({
            EntityName: FILE_REQUESTS_ENTITY_NAME,
            ExtraFilter: `ID = '${EscapeSQLString(fileRequestId.trim())}'`,
            Fields: ['ID', 'ThreadID', 'RequestedByUserID'],
            MaxRows: 1,
            ResultType: 'simple',
        }, systemUser);

        if (!frRes.Success) {
            throw new Error(frRes.ErrorMessage || 'Failed to load File Request for authorization');
        }

        const fr = frRes.Results?.[0];
        if (!fr || !isValidUuid(fr.ThreadID)) {
            return { authorized: false, stampedCount: 0, failedCount: 0 };
        }
        if (
            options?.expectedThreadId &&
            fr.ThreadID.trim().toLowerCase() !== options.expectedThreadId.trim().toLowerCase()
        ) {
            return { authorized: false, stampedCount: 0, failedCount: 0 };
        }

        // Verify parent thread is active (non-deleted) and get direct authorized staff participants.
        const threadStaff = await resolveAuthorizedThreadStaffUsers(fr.ThreadID, systemUser);
        if (threadStaff.length === 0) {
            // Thread does not exist or is soft-deleted — Tier-0 soft-delete revokes child access.
            return { authorized: false, stampedCount: 0, failedCount: 0 };
        }
        const allowedUsers = deduplicateUserIds([fr.RequestedByUserID, ...threadStaff])
            .filter(id => !isSystemUserId(id, systemUser));
        const callerIdLower = callerUser.ID.trim().toLowerCase();
        if (!allowedUsers.some(id => id.toLowerCase() === callerIdLower)) {
            return { authorized: false, stampedCount: 0, failedCount: 0 };
        }

        const stamped = await stampFileRequestNotificationsCompleted(fileRequestId, systemUser, {
            userId: options?.resolveForAllParticipants ? undefined : callerUser.ID,
        });
        return { authorized: true, ...stamped };
    } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        LogError(`Secure Messaging acknowledge file request error: ${msg}`);
        return { authorized: false, stampedCount: 0, failedCount: 0, error: msg };
    }
}

/* ─── External Contact Portal Magic-Link Nudge (CommunicationEngine boundary) ─── */

async function nudgeExternalContactViaCommunicationEngine(event: MessageNotification): Promise<void> {
    const { notify } = getSecureMessagingConfig();
    if (!notify.emailProvider || !notify.fromEmail) {
        // Not configured — no mailer. Stay silent-but-observable so deployments know why.
        LogStatus('Secure Messaging notify: skipped (SECURE_MESSAGING_EMAIL_PROVIDER / FROM_EMAIL not set).');
        return;
    }
    if (!event.contactEmail) {
        LogStatus('Secure Messaging notify: skipped (no contact email on the notification).');
        return;
    }

    try {
        const systemUser = await getSystemUser();

        // Mint a fresh single-use magic link on the contact's session, deep-linked to this thread,
        // so the contact clicks straight into the conversation that has the new message.
        let portalUrl = notify.portalBaseUrl;
        if (event.sessionId) {
            const link = await PortalAuthService.Instance.generateMagicLink(event.sessionId, systemUser, event.threadId);
            if (link.success && link.rawToken) {
                portalUrl = `${notify.portalBaseUrl}/?ml=${encodeURIComponent(link.rawToken)}`;
            }
        }

        const message = new Message();
        message.From = notify.fromEmail;
        message.FromName = notify.fromName;
        message.To = event.contactEmail;
        message.Subject = 'You have a new secure message';
        message.Body =
            `You have a new secure message waiting for you.\n\n` +
            `Open the secure portal to read and reply:\n${portalUrl}\n\n` +
            `This link is private to you. If you weren't expecting this, you can ignore it.`;
        message.HTMLBody =
            `<p>You have a new secure message waiting for you.</p>` +
            `<p><a href="${portalUrl}">Open the secure portal</a> to read and reply.</p>` +
            `<p style="color:#888;font-size:12px">This link is private to you. ` +
            `If you weren't expecting this, you can ignore it.</p>`;

        // Ensure the engine has metadata loaded (idempotent), then send via the configured provider.
        await CommunicationEngine.Instance.Config(false, systemUser);
        const result = await CommunicationEngine.Instance.SendSingleMessage(notify.emailProvider, 'Email', message);
        if (!result.Success) {
            // Zero-PII log line: omit raw provider result.Error which may echo recipient email addresses.
            LogError(`Secure Messaging notify: send failed via ${notify.emailProvider} for thread ${formatOpaqueReference('THR', event.threadId)}.`);
        } else {
            // Zero-PII log line: never log external contactEmail.
            LogStatus(`Secure Messaging notify: nudged external contact for thread ${formatOpaqueReference('THR', event.threadId)}.`);
        }
    } catch {
        // A failing notifier must never break message persistence — log opaque reference only so
        // provider exceptions echoing contactEmail or tokens cannot leak into logs.
        LogError(`Secure Messaging notify error for thread ${formatOpaqueReference('THR', event.threadId)}.`);
    }
}

/**
 * The unified notify hook (PRD §9 + Unified Inbox Wave 4B). Registered at server bootstrap via
 * {@link setMessageNotifier}, this fires after every live `SecureMessage` is persisted:
 *
 * - **Inbound (external contact → staff):** Notifies assigned active staff thread owner(s) via
 *   `NotificationEngine.Instance.SendNotification` (`Secure Messaging: New Inbound Message`)
 *   with generic metadata ONLY (Zero Plaintext Leakage).
 * - **Outbound (staff → external contact):**
 *   1. When sent by an authenticated human staff actor (`event.actorUserId` present and not the
 *      system user), stamps `ActionCompletedAt` on open `Secure Messaging: New Inbound Message`
 *      notifications created at or before the outbound reply's timestamp (`createdBefore`).
 *   2. Emails the external contact a magic-link nudge strictly via `CommunicationEngine`
 *      (external portal guests are not MJ Users and never enter `NotificationEngine`).
 */
export async function secureMessagingNotifier(event: MessageNotification): Promise<void> {
    if (event.direction === 'Inbound') {
        await notifyInboundSecureMessage(event);
        return;
    }

    if (event.direction === 'Outbound') {
        // Only human staff replies clear open inbound message action notifications (system/automated
        // outbound messages must not silently dismiss human staff inbox items), bounded by the
        // reply timestamp so newer inbound messages arriving after the reply remain actionable.
        if (isValidUuid(event.threadId) && isValidUuid(event.actorUserId)) {
            let sysUser: UserInfo | undefined;
            try {
                sysUser = await getSystemUser();
            } catch {
                sysUser = undefined;
            }
            if (!isSystemUserId(event.actorUserId, sysUser)) {
                const replyCutoff = event.createdAt instanceof Date && !Number.isNaN(event.createdAt.getTime())
                    ? event.createdAt
                    : new Date();
                await stampInboundMessageNotificationsCompleted(event.threadId, sysUser, {
                    createdBefore: replyCutoff,
                });
            }
        }
        // Keep external contact portal magic-link nudges strictly on CommunicationEngine.
        await nudgeExternalContactViaCommunicationEngine(event);
    }
}
