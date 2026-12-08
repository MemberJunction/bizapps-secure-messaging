/**
 * Strict participant-only access evaluation helpers for `bizapps-secure-messaging`.
 *
 * Mirrors the declarative `EntityAccessPolicy` rules and Native/Native SQL RLS filters
 * enforced on `SecureThread`, `SecureMessage`, `MessageFile`, `FileRequest`,
 * `PortalSession`, and `PortalMagicLink`:
 *  - Only direct thread participants (creator `User`, contact `Person`, message sender `Person`,
 *    or file-request staff `User`) hold Tier-0 grants (`InheritUpHierarchy = false`, zero
 *    broadcast `Everyone`/`Public`/`Company`).
 *  - Soft-deleted threads (`IsDeleted = true`) revoke access across the thread AND all child
 *    messages, files, and file requests.
 *  - `PortalSession` grants access only while `Status === 'Active'`; `PortalMagicLink` only
 *    while `Status === 'Pending'` under an `'Active'` session.
 */
import { UUIDsEqual } from '@memberjunction/global';

export interface SecureThreadAccessRecord {
    readonly ID: string;
    readonly ContactID: string;
    readonly CreatedByUserID: string | null;
    readonly IsDeleted: boolean;
    readonly MessageParticipantPersonIds: readonly string[];
    readonly FileRequestStaffUserIds: readonly string[];
}

export interface PortalSessionAccessRecord {
    readonly ID: string;
    readonly ContactID: string;
    readonly Status: 'Active' | 'Expired' | 'Revoked';
    readonly ExpiresAt?: Date | string | null;
}

export interface PortalMagicLinkAccessRecord {
    readonly ID: string;
    readonly PortalSessionID: string;
    readonly Status: 'Pending' | 'Used' | 'Expired';
    readonly ExpiresAt?: Date | string | null;
}

export interface EffectiveCallerIdentity {
    readonly UserID: string;
    readonly PersonID?: string | null;
    /** Subordinate User/Person IDs reachable via reporting hierarchy — MUST NEVER unlock Tier-0 secure messaging! */
    readonly SubordinateUserIds?: readonly string[];
    readonly SubordinatePersonIds?: readonly string[];
    readonly IsAnonymous?: boolean;
}

/**
 * Evaluates whether `caller` is an authorized direct participant on `thread`.
 * Intentionally ignores `SubordinateUserIds` and `SubordinatePersonIds` (enforcing `InheritUpHierarchy = false`)
 * and rejects anonymous/soft-deleted access.
 */
export function CanCallerAccessSecureThread(
    thread: SecureThreadAccessRecord,
    caller: EffectiveCallerIdentity
): boolean {
    if (thread.IsDeleted || caller.IsAnonymous) {
        return false;
    }
    if (thread.CreatedByUserID && UUIDsEqual(thread.CreatedByUserID, caller.UserID)) {
        return true;
    }
    if (caller.PersonID && UUIDsEqual(thread.ContactID, caller.PersonID)) {
        return true;
    }
    if (caller.PersonID && thread.MessageParticipantPersonIds.some((pid) => UUIDsEqual(pid, caller.PersonID!))) {
        return true;
    }
    if (thread.FileRequestStaffUserIds.some((uid) => UUIDsEqual(uid, caller.UserID))) {
        return true;
    }
    return false;
}

function isWallClockExpired(expiresAt: Date | string | null | undefined, now: Date): boolean {
    if (expiresAt === null || expiresAt === undefined) {
        return false;
    }
    const ts = typeof expiresAt === 'string' ? Date.parse(expiresAt) : expiresAt.getTime();
    if (Number.isNaN(ts)) {
        return true;
    }
    return ts <= now.getTime();
}

/** Evaluates strict owner-only access on an active, non-expired PortalSession. */
export function CanCallerAccessPortalSession(
    session: PortalSessionAccessRecord,
    caller: EffectiveCallerIdentity,
    now: Date = new Date()
): boolean {
    if (caller.IsAnonymous || session.Status !== 'Active' || !caller.PersonID) {
        return false;
    }
    if (isWallClockExpired(session.ExpiresAt, now)) {
        return false;
    }
    return UUIDsEqual(session.ContactID, caller.PersonID);
}

/** Evaluates strict owner-only access on a pending, non-expired PortalMagicLink under an active, non-expired PortalSession. */
export function CanCallerAccessPortalMagicLink(
    link: PortalMagicLinkAccessRecord,
    session: PortalSessionAccessRecord,
    caller: EffectiveCallerIdentity,
    now: Date = new Date()
): boolean {
    if (link.Status !== 'Pending' || !UUIDsEqual(link.PortalSessionID, session.ID)) {
        return false;
    }
    if (isWallClockExpired(link.ExpiresAt, now)) {
        return false;
    }
    return CanCallerAccessPortalSession(session, caller, now);
}
