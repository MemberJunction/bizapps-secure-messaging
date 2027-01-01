import { BaseEntity, LogError, LogStatus, Metadata, RunView, UserInfo } from '@memberjunction/core';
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
    resourceTypeId?: string;
}

/** Opaque input for {@link buildFileRequestFulfilledNotificationParams} (strict structural allowlist). */
export interface BuildFileRequestFulfilledNotificationInput {
    recipientUserId: string;
    fileRequestId: string;
    threadId: string;
    fileCount?: number;
    resourceTypeId?: string;
}

/** Event passed to {@link notifyFileRequestFulfilled} when an external contact fulfills a request. */
export interface FileRequestFulfilledEvent {
    fileRequestId: string;
    threadId: string;
    requestedByUserId?: string | null;
    fileCount?: number;
    contextUser?: UserInfo;
}

/** Options for {@link stampNotificationsActionCompleted}. */
export interface StampActionCompletedOptions {
    resourceRecordId: string;
    notificationTypeNameOrId?: string;
    userId?: string;
    completedAt?: Date;
}

/** Outcome returned by `ActionCompletedAt` stamping helpers. */
export interface StampActionCompletedResult {
    stampedCount: number;
    failedCount: number;
}

/** Outcome returned by participant-authorized acknowledgement helpers. */
export interface AcknowledgeNotificationResult extends StampActionCompletedResult {
    authorized: boolean;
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
}

interface NotificationTypeIdRow {
    ID: string;
}

/* ─── Bounded in-memory deduplication guard ─── */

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

/** Clears the in-process notification deduplication cache (intended for unit tests). */
export function clearNotificationDedupCache(): void {
    _sentNotificationKeys.clear();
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

function resolveEntityIdBestEffort(entityName: string): string | undefined {
    try {
        const md = new Metadata();
        const entity = md.EntityByName(entityName);
        return isValidUuid(entity?.ID) ? entity.ID : undefined;
    } catch {
        return undefined;
    }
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

/* ─── Strict Participant-Only Staff Recipient Resolution ─── */

async function resolveUsersByEmails(emails: readonly string[], systemUser: UserInfo): Promise<string[]> {
    const normalized = [...new Set(emails.map(e => e.trim().toLowerCase()).filter(Boolean))];
    if (normalized.length === 0) return [];

    const matchedIds: string[] = [];
    const missingEmails: string[] = [];

    try {
        const cachedUsers = new UserCache().Users ?? [];
        for (const email of normalized) {
            const hit = cachedUsers.find(u => u.Email?.toLowerCase() === email && isValidUuid(u.ID));
            if (hit) {
                matchedIds.push(hit.ID);
            } else {
                missingEmails.push(email);
            }
        }
    } catch {
        missingEmails.push(...normalized);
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
                if (isValidUuid(row.ID)) {
                    matchedIds.push(row.ID);
                }
            }
        }
    }

    return deduplicateUserIds(matchedIds);
}

/**
 * Resolves the direct staff owner(s) of a `SecureThread` under strict Tier-0 participant-only
 * isolation (`InheritUpHierarchy = false`, zero broadcast, immediate soft-delete revocation):
 *   1. `SecureThread.CreatedByUserID`
 *   2. `FileRequest.RequestedByUserID` for file requests on the thread
 *   3. Fallback ONLY when (1) + (2) yield no users (e.g. promoted threads): active MJ Users
 *      matching outbound `SecureMessage.Sender` email addresses on the thread.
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

    const thread = threadRes?.Success ? (threadRes.Results?.[0] as ThreadOwnerRow | undefined) : undefined;
    if (!thread || thread.IsDeleted) {
        return [];
    }

    const candidates: Array<string | null | undefined> = [thread.CreatedByUserID];
    if (fileReqRes?.Success && Array.isArray(fileReqRes.Results)) {
        for (const row of fileReqRes.Results as FileRequestStaffRow[]) {
            candidates.push(row.RequestedByUserID);
        }
    }

    const directRecipients = deduplicateUserIds(candidates);
    if (directRecipients.length > 0) {
        return directRecipients;
    }

    // Fallback for promoted/backfilled threads whose CreatedByUserID is NULL.
    const outboundRes = await rv.RunView<OutboundSenderRow>({
        EntityName: SECURE_MESSAGES_ENTITY_NAME,
        ExtraFilter: `ThreadID = '${escapedThreadId}' AND Direction = 'Outbound'`,
        Fields: ['Sender'],
        OrderBy: 'ReceivedAt DESC',
        MaxRows: 10,
        ResultType: 'simple',
    }, systemUser);
    if (!outboundRes.Success || !outboundRes.Results || outboundRes.Results.length === 0) {
        return [];
    }

    return resolveUsersByEmails(outboundRes.Results.map(r => r.Sender), systemUser);
}

/* ─── Unified Inbox Senders ─── */

/**
 * Sends `Secure Messaging: New Inbound Message` via `NotificationEngine.Instance.SendNotification`
 * to each assigned staff owner of the thread when an external contact posts an inbound message.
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
            LogStatus(`Secure Messaging inbound notify: skipped (no active staff owners for thread ${formatOpaqueReference('THR', event.threadId)}).`);
            return [];
        }

        const resourceTypeId = resolveEntityIdBestEffort(SECURE_THREADS_ENTITY_NAME);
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
                    resourceTypeId,
                });
                const result = await sendUnifiedInboxNotification(params, systemUser);
                results.push(result);
                if (!result.success) {
                    if (dedupKey) releaseDedupKey(dedupKey);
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
 * to the requesting staff user (falling back to the thread creator when `RequestedByUserID` is null)
 * when an external contact completes/uploads a file for a `FileRequest`.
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

        const recipientUserId = isValidUuid(event.requestedByUserId)
            ? event.requestedByUserId.trim()
            : isValidUuid(thread.CreatedByUserID)
                ? thread.CreatedByUserID.trim()
                : null;

        if (!recipientUserId) {
            LogStatus(
                `Secure Messaging file-request notify: skipped (no requesting staff user for ${formatOpaqueReference('FRQ', event.fileRequestId)}).`
            );
            return null;
        }

        const dedupKey = `filereq:${event.fileRequestId.trim().toLowerCase()}:${recipientUserId.toLowerCase()}`;
        if (!claimDedupKey(dedupKey)) {
            return null;
        }

        try {
            const resourceTypeId = resolveEntityIdBestEffort(FILE_REQUESTS_ENTITY_NAME);
            const params = buildFileRequestFulfilledNotificationParams({
                recipientUserId,
                fileRequestId: event.fileRequestId,
                threadId: event.threadId,
                fileCount: event.fileCount,
                resourceTypeId,
            });
            const result = await sendUnifiedInboxNotification(params, systemUser);
            if (!result.success) {
                releaseDedupKey(dedupKey);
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

async function resolveNotificationTypeId(
    typeNameOrId: string | undefined,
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

/**
 * Stamps `ActionCompletedAt` on open `MJ: User Notifications` rows matching `resourceRecordId`
 * (plus optional `notificationTypeNameOrId` and `userId` filters).
 *
 * Uses `RunView` with `ResultType: 'entity_object'` and `row.Set('ActionCompletedAt', now)` —
 * NEVER creates `MJ: User Notifications` records directly (creation always routes through
 * `NotificationEngine.Instance.SendNotification`).
 * Fails gracefully (logs and returns counts without throwing), including on pre-Edge-10 databases
 * where `ActionCompletedAt` has not yet been migrated.
 */
export async function stampNotificationsActionCompleted(
    options: StampActionCompletedOptions,
    contextUser?: UserInfo
): Promise<StampActionCompletedResult> {
    if (!isValidUuid(options.resourceRecordId)) {
        return { stampedCount: 0, failedCount: 0 };
    }
    if (options.userId !== undefined && !isValidUuid(options.userId)) {
        return { stampedCount: 0, failedCount: 0 };
    }

    try {
        const effectiveUser = await resolveStampingContextUser(contextUser);
        const typeId = await resolveNotificationTypeId(options.notificationTypeNameOrId, effectiveUser);

        const filterParts: string[] = [
            `ResourceRecordID = '${EscapeSQLString(options.resourceRecordId.trim())}'`,
            'ActionCompletedAt IS NULL',
        ];
        if (typeId) {
            filterParts.push(`NotificationTypeID = '${EscapeSQLString(typeId)}'`);
        }
        if (options.userId) {
            filterParts.push(`UserID = '${EscapeSQLString(options.userId.trim())}'`);
        }

        const rv = new RunView();
        const result = await rv.RunView<BaseEntity>({
            EntityName: USER_NOTIFICATIONS_ENTITY_NAME,
            ExtraFilter: filterParts.join(' AND '),
            ResultType: 'entity_object',
        }, effectiveUser);

        if (!result.Success) {
            if (isMissingActionCompletedColumnError(result.ErrorMessage)) {
                LogStatus('Secure Messaging ActionCompletedAt sync: skipped (pre-Edge-10 schema without ActionCompletedAt).');
                return { stampedCount: 0, failedCount: 0 };
            }
            LogError(`Secure Messaging ActionCompletedAt query failed: ${result.ErrorMessage || 'unknown error'}`);
            return { stampedCount: 0, failedCount: 0 };
        }

        const completedAt = options.completedAt ?? new Date();
        let stampedCount = 0;
        let failedCount = 0;

        for (const row of result.Results ?? []) {
            try {
                // Idempotent guard against concurrent stamps.
                if (row.Get('ActionCompletedAt') != null) {
                    continue;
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

        return { stampedCount, failedCount };
    } catch (e) {
        LogError(`Secure Messaging ActionCompletedAt error: ${e instanceof Error ? e.message : String(e)}`);
        return { stampedCount: 0, failedCount: 0 };
    }
}

/**
 * Stamps `ActionCompletedAt` on open `Secure Messaging: New Inbound Message` notifications
 * for a thread (e.g. when staff opens/reads/replies to/closes/archives the thread).
 */
export async function stampInboundMessageNotificationsCompleted(
    threadId: string,
    contextUser?: UserInfo,
    options?: { userId?: string; completedAt?: Date }
): Promise<StampActionCompletedResult> {
    return stampNotificationsActionCompleted(
        {
            resourceRecordId: threadId,
            notificationTypeNameOrId: SECURE_MESSAGING_NOTIFICATION_TYPES.NEW_INBOUND_MESSAGE,
            userId: options?.userId,
            completedAt: options?.completedAt,
        },
        contextUser
    );
}

/**
 * Stamps `ActionCompletedAt` on open `Secure Messaging: File Request Fulfilled` notifications
 * for a file request (e.g. when staff views/accepts/completes/cancels the file request).
 */
export async function stampFileRequestNotificationsCompleted(
    fileRequestId: string,
    contextUser?: UserInfo,
    options?: { userId?: string; completedAt?: Date }
): Promise<StampActionCompletedResult> {
    return stampNotificationsActionCompleted(
        {
            resourceRecordId: fileRequestId,
            notificationTypeNameOrId: SECURE_MESSAGING_NOTIFICATION_TYPES.FILE_REQUEST_FULFILLED,
            userId: options?.userId,
            completedAt: options?.completedAt,
        },
        contextUser
    );
}

/**
 * Participant-authorized staff acknowledgement for opening/reading a thread's inbound message
 * notifications. Enforces Tier-0 participant ownership before stamping `ActionCompletedAt`
 * scoped strictly to `callerUser.ID`.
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
        const recipients = await resolveThreadStaffRecipients(threadId, systemUser);
        const callerIdLower = callerUser.ID.trim().toLowerCase();
        const isParticipant = recipients.some(id => id.toLowerCase() === callerIdLower);
        if (!isParticipant) {
            return { authorized: false, stampedCount: 0, failedCount: 0 };
        }
        const stamped = await stampInboundMessageNotificationsCompleted(threadId, systemUser, {
            userId: callerUser.ID,
        });
        return { authorized: true, ...stamped };
    } catch (e) {
        LogError(`Secure Messaging acknowledge thread error: ${e instanceof Error ? e.message : String(e)}`);
        return { authorized: false, stampedCount: 0, failedCount: 0 };
    }
}

/**
 * Participant-authorized staff acknowledgement when staff views, accepts, or completes a
 * fulfilled `FileRequest`. Verifies `callerUser` is either `FileRequest.RequestedByUserID` or
 * a direct staff participant on the parent non-deleted `SecureThread` before stamping
 * `ActionCompletedAt` on open `Secure Messaging: File Request Fulfilled` notifications.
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
        const rv = new RunView();
        const frRes = await rv.RunView<{ ID: string; ThreadID: string; RequestedByUserID: string | null }>({
            EntityName: FILE_REQUESTS_ENTITY_NAME,
            ExtraFilter: `ID = '${EscapeSQLString(fileRequestId.trim())}'`,
            Fields: ['ID', 'ThreadID', 'RequestedByUserID'],
            MaxRows: 1,
            ResultType: 'simple',
        }, systemUser);

        const fr = frRes.Success ? frRes.Results?.[0] : undefined;
        if (!fr || !isValidUuid(fr.ThreadID)) {
            return { authorized: false, stampedCount: 0, failedCount: 0 };
        }
        if (
            options?.expectedThreadId &&
            fr.ThreadID.trim().toLowerCase() !== options.expectedThreadId.trim().toLowerCase()
        ) {
            return { authorized: false, stampedCount: 0, failedCount: 0 };
        }

        const threadRecipients = await resolveThreadStaffRecipients(fr.ThreadID, systemUser);
        const allowedUsers = deduplicateUserIds([fr.RequestedByUserID, ...threadRecipients]);
        const callerIdLower = callerUser.ID.trim().toLowerCase();
        if (!allowedUsers.some(id => id.toLowerCase() === callerIdLower)) {
            return { authorized: false, stampedCount: 0, failedCount: 0 };
        }

        const stamped = await stampFileRequestNotificationsCompleted(fileRequestId, systemUser, {
            userId: options?.resolveForAllParticipants ? undefined : callerUser.ID,
        });
        return { authorized: true, ...stamped };
    } catch (e) {
        LogError(`Secure Messaging acknowledge file request error: ${e instanceof Error ? e.message : String(e)}`);
        return { authorized: false, stampedCount: 0, failedCount: 0 };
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
            LogError(`Secure Messaging notify: send failed via ${notify.emailProvider}: ${result.Error}`);
        } else {
            LogStatus(`Secure Messaging notify: nudged ${event.contactEmail} for thread ${formatOpaqueReference('THR', event.threadId)}.`);
        }
    } catch (e) {
        // A failing notifier must never break message persistence — swallow after logging.
        LogError(`Secure Messaging notify error: ${e instanceof Error ? e.message : String(e)}`);
    }
}

/**
 * The unified notify hook (PRD §9 + Unified Inbox Wave 4B). Registered at server bootstrap via
 * {@link setMessageNotifier}, this fires after every live `SecureMessage` is persisted:
 *
 * - **Inbound (external contact → staff):** Notifies assigned staff thread owner(s) via
 *   `NotificationEngine.Instance.SendNotification` (`Secure Messaging: New Inbound Message`)
 *   with generic metadata ONLY (Zero Plaintext Leakage).
 * - **Outbound (staff → external contact):**
 *   1. Stamps `ActionCompletedAt` on open `Secure Messaging: New Inbound Message` notifications
 *      for the thread (staff has replied).
 *   2. Emails the external contact a magic-link nudge strictly via `CommunicationEngine`
 *      (external portal guests are not MJ Users and never enter `NotificationEngine`).
 */
export async function secureMessagingNotifier(event: MessageNotification): Promise<void> {
    if (event.direction === 'Inbound') {
        await notifyInboundSecureMessage(event);
        return;
    }

    if (event.direction === 'Outbound') {
        // Staff replied to the thread — resolve any open inbound message action notifications.
        if (isValidUuid(event.threadId)) {
            await stampInboundMessageNotificationsCompleted(event.threadId);
        }
        // Keep external contact portal magic-link nudges strictly on CommunicationEngine.
        await nudgeExternalContactViaCommunicationEngine(event);
    }
}
