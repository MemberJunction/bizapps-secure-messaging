# Secure Messaging — Unified Inbox Notifications

`bizapps-secure-messaging` integrates with MemberJunction's Unified Inbox (`@memberjunction/notifications` — `NotificationEngine`) for **staff-side** inbound activity while preserving strict **Zero Plaintext Leakage**, **Tier-0 participant-only isolation**, and a hard boundary keeping **external portal contacts** exclusively on `CommunicationEngine`.

---

## Notification Types (`MJ: User Notification Types`)

Metadata source: [`metadata/notification-types/.secure-messaging-notification-types.json`](../metadata/notification-types/.secure-messaging-notification-types.json) (synced via [`metadata/notification-types/.mj-sync.json`](../metadata/notification-types/.mj-sync.json) and ordered in [`metadata/.mj-sync.json`](../metadata/.mj-sync.json)).

| Type Name | Metadata ID | Trigger Event | Recipients | Default Priority (Legacy) | Needs Action | Default Channels (In-App / Email / SMS) | Icon & Color | Card Driver | Wrap In Brand Kit |
|---|---|---|---|---|---|---|---|---|---|
| `Secure Messaging: New Inbound Message` | `63F41C08-DBED-49A7-AAF6-6285A0F36F68` | External contact posts an encrypted inbound `SecureMessage` (`Direction === 'Inbound'`) via the portal REST API (`POST /threads/:threadId/messages`) | Assigned direct staff thread owner(s): `SecureThread.CreatedByUserID`, `FileRequest.RequestedByUserID` on that thread (fallback to active MJ Users matching outbound `SecureMessage.Sender` emails for promoted threads) | `High` (`5`) | `true` | `true` / `true` / `false` | `fa-lock` / `#1F5F99` | Standard | `true` |
| `Secure Messaging: File Request Fulfilled` | `0AEB4424-D9B8-41BF-A981-F1911510DD7F` | External contact uploads a file and completes a `FileRequest` (`Status: 'Pending' -> 'Fulfilled'`) via `POST /threads/:threadId/file-requests/:requestId/fulfill` (`complete !== 'false'`) | Requesting staff user (`FileRequest.RequestedByUserID`), falling back to `SecureThread.CreatedByUserID` when `RequestedByUserID` is null | `Normal` (`10`) | `true` | `true` / `true` / `false` | `fa-file-shield` / `#2E7D32` | Standard | `true` |

---

## Zero Plaintext Leakage Security Invariant (CRITICAL)

Secure Messaging exists to keep confidential client communications and documents off insecure channels (email, push previews, notification feeds, and logs). Therefore, **every field** sent to `NotificationEngine.Instance.SendNotification` — `title`, `message`, `templateData`, and `resourceConfiguration` — enforces a strict structural allowlist:

| Field | Allowed Content | Strictly Forbidden Content |
|---|---|---|
| `title` | Static generic string (`"New encrypted message in secure thread"` / `"Secure file request fulfilled"`) | Thread subject, message subject, sender name/email, file request title, filenames |
| `message` | Static generic call-to-action directing staff to open Secure Messaging | Message body, decrypted plaintext, file request instructions, original filenames, PII |
| `templateData` | Opaque validated UUIDs (`threadId`, `messageId`, `fileRequestId`), hex reference codes (`THR-XXXXXXXX`, `FRQ-XXXXXXXX`), `direction: 'Inbound'`, integer `fileCount` | Plaintext bodies, confidential subjects, original filenames, contact email/name, magic-link tokens (`sm_ml_*`), session tokens (`sm_*`) |
| `resourceConfiguration` | Entity name (`MJ_BizApps_SecureMessaging: Secure Threads` or `File Requests`), `recordId`, opaque IDs, hex reference codes, `fileCount`, `applicationId` | Any user-authored or external-contact-authored text or filename |

Defense-in-depth enforcement in [`packages/Server/src/services/SecureMessagingNotifier.ts`](../packages/Server/src/services/SecureMessagingNotifier.ts):
- [`buildInboundMessageNotificationParams`](../packages/Server/src/services/SecureMessagingNotifier.ts) and [`buildFileRequestFulfilledNotificationParams`](../packages/Server/src/services/SecureMessagingNotifier.ts) accept strictly allowlisted opaque fields and validate UUID format via `isValidUuid` before constructing payloads.
- Reference codes (`THR-XXXXXXXX`, `FRQ-XXXXXXXX`) are derived solely from uppercase hex characters of validated UUIDs (`formatOpaqueReference`) and never echo arbitrary input strings.
- All notification writes go exclusively through `NotificationEngine.Instance.SendNotification` — **zero direct writes** to `MJ: User Notifications` via `GetEntityObject` / `NewEntity`.

---

## External Portal Boundary (`CommunicationEngine`)

External portal contacts are represented as `MJ_BizApps_Common: People` records authenticated by opaque portal session tokens (`sm_*`) and single-use SHA-256 magic links (`sm_ml_*`). They are **not** MemberJunction `MJ: Users` accounts.

- **Outbound (staff → external contact):** Handled strictly by `CommunicationEngine.Instance.SendSingleMessage` inside [`nudgeExternalContactViaCommunicationEngine`](../packages/Server/src/services/SecureMessagingNotifier.ts) (generic nudge email containing a freshly minted single-use magic link — also zero plaintext). Outbound nudges **never** call `NotificationEngine`.
- **Inbound / File Request Fulfilled (external contact → staff):** Handled strictly by `NotificationEngine.Instance.SendNotification` targeting internal MJ staff users only.
- **Historical Thread Promotion (`PromoteThreadAction` / `POST /promote`):** `MessageStore.importMessages` copies prior insecure-channel messages as already-read history (`IsImported = true`, `Status = 'Read'`) and intentionally does **not** invoke the live notifier.

---

## Tier-0 Participant Isolation & Deduplication

- **Strict participant-only targeting (`InheritUpHierarchy = false`):** Recipient resolution in [`resolveThreadStaffRecipients`](../packages/Server/src/services/SecureMessagingNotifier.ts) mirrors [`packages/Core/src/security/SecureMessagingAccessPolicy.ts`](../packages/Core/src/security/SecureMessagingAccessPolicy.ts) and [`metadata/entity-access-policies/.entity-access-policies.json`](../metadata/entity-access-policies/.entity-access-policies.json). Managers, reporting chains, roles, and company-wide broadcasts are never notified.
- **Soft-delete revocation:** Threads with `IsDeleted = true` produce **zero** notifications for both inbound messages and file request fulfillments.
- **Multi-file upload dedup:** Intermediate uploads (`complete=false`) on `POST /threads/:threadId/file-requests/:requestId/fulfill` do not emit notifications; `Secure Messaging: File Request Fulfilled` fires only when `markComplete` transitions `Pending -> Fulfilled`.
- **In-process dedup & fail-open safety:** Recipient UUIDs are deduplicated case-insensitively, and a bounded in-memory dedup key (`inbound:<messageId>:<userId>`, `filereq:<fileRequestId>:<userId>`) prevents duplicate notifications on retried hooks while releasing the key on failure so legitimate retries succeed. All notification errors are logged and swallowed so domain persistence never breaks.

---

## `ActionCompletedAt` Auto-Completion Hooks

Both notification types ship with `DefaultNeedsAction: true` and automatically stamp `ActionCompletedAt` on open `MJ: User Notifications` rows (queried via `RunView` with `ResultType: 'entity_object'` and `ActionCompletedAt IS NULL`, updated via `row.Set('ActionCompletedAt', now)` + `row.Save()`, with graceful pre-Edge-10 fallback when `ActionCompletedAt` is not yet migrated):

| Notification Type | Resolution Event | Trigger Location | Scope & Authorization |
|---|---|---|---|
| `Secure Messaging: New Inbound Message` | Staff replies to thread (`Outbound` message) | [`secureMessagingNotifier`](../packages/Server/src/services/SecureMessagingNotifier.ts) via [`SendSecureMessageAction`](../packages/Actions/src/custom/SendSecureMessageAction.ts) / `MessageStore.createOutboundMessage` | All open inbound notifications for `threadId` |
| `Secure Messaging: New Inbound Message` | Staff opens/reads inbound message (`Status: 'New' -> 'Read'`) | [`SecureMessageServerEntity.Save`](../packages/Server/src/entities/SecureMessagingServerEntities.ts) (triggered by [`SecureMessagingExecutiveComponent.persistRead`](../packages/Angular/src/lib/secure-messaging-executive.component.ts)) | Scoped to the reading staff user (`ContextCurrentUser.ID`) |
| `Secure Messaging: New Inbound Message` | Staff marks inbound message `'Replied'` | [`SecureMessageServerEntity.Save`](../packages/Server/src/entities/SecureMessagingServerEntities.ts) | All open inbound notifications for `threadId` |
| `Secure Messaging: New Inbound Message` | Staff archives, closes, or soft-deletes thread | [`SecureThreadServerEntity.Save`](../packages/Server/src/entities/SecureMessagingServerEntities.ts) | All open inbound notifications for `threadId` (soft-delete also resolves open file-request notifications in the thread) |
| `Secure Messaging: New Inbound Message` | Explicit staff acknowledgement helper | [`acknowledgeThreadInboundNotifications`](../packages/Server/src/services/SecureMessagingNotifier.ts) | Verifies caller is a direct staff participant before stamping caller's notifications |
| `Secure Messaging: File Request Fulfilled` | Staff views/accepts/completes fulfilled file request via staff verb | [`acknowledgeFileRequest`](../packages/Server/src/handlers/fileRequests.ts) → [`acknowledgeFileRequestFulfilledNotifications`](../packages/Server/src/services/SecureMessagingNotifier.ts) | Staff-only handler (never mounted on external portal router); verifies caller is `RequestedByUserID` or direct thread participant (and verifies `:threadId` matches `FileRequest.ThreadID`) |
| `Secure Messaging: File Request Fulfilled` | Staff accepts/updates an already-`Fulfilled` `FileRequest` or cancels/expires a `FileRequest` | [`FileRequestServerEntity.Save`](../packages/Server/src/entities/SecureMessagingServerEntities.ts) | Stamps open notifications for `fileRequestId`; explicitly skips `Pending -> Fulfilled` (external contact upload) |

---

## Source File Reference

- **Notification Types Metadata:**
  - [`metadata/notification-types/.secure-messaging-notification-types.json`](../metadata/notification-types/.secure-messaging-notification-types.json)
  - [`metadata/notification-types/.mj-sync.json`](../metadata/notification-types/.mj-sync.json)
  - [`metadata/.mj-sync.json`](../metadata/.mj-sync.json)
- **Server Notifier, Payload Builders & `ActionCompletedAt` Sync:**
  - [`packages/Server/src/services/SecureMessagingNotifier.ts`](../packages/Server/src/services/SecureMessagingNotifier.ts)
  - [`packages/Server/src/entities/SecureMessagingServerEntities.ts`](../packages/Server/src/entities/SecureMessagingServerEntities.ts)
  - [`packages/Server/src/handlers/fileRequests.ts`](../packages/Server/src/handlers/fileRequests.ts)
  - [`packages/Server/src/handlers/messages.ts`](../packages/Server/src/handlers/messages.ts)
  - [`packages/Server/src/handlers/promote.ts`](../packages/Server/src/handlers/promote.ts)
  - [`packages/Server/src/index.ts`](../packages/Server/src/index.ts)
- **Core Stores, Actions & Staff UI Attribution:**
  - [`packages/Core/src/stores/MessageStore.ts`](../packages/Core/src/stores/MessageStore.ts)
  - [`packages/Core/src/stores/OwnedMessageStore.ts`](../packages/Core/src/stores/OwnedMessageStore.ts)
  - [`packages/Core/src/stores/ChannelMessageStore.ts`](../packages/Core/src/stores/ChannelMessageStore.ts)
  - [`packages/Actions/src/custom/SendSecureMessageAction.ts`](../packages/Actions/src/custom/SendSecureMessageAction.ts)
  - [`packages/Actions/src/custom/StartSecureThreadAction.ts`](../packages/Actions/src/custom/StartSecureThreadAction.ts)
  - [`packages/Actions/src/custom/PromoteThreadAction.ts`](../packages/Actions/src/custom/PromoteThreadAction.ts)
  - [`packages/Angular/src/lib/secure-messaging-action-panel.component.ts`](../packages/Angular/src/lib/secure-messaging-action-panel.component.ts)
- **Unit & Adversarial Security Tests:**
  - [`packages/Server/src/__tests__/SecureMessagingNotifications.test.mjs`](../packages/Server/src/__tests__/SecureMessagingNotifications.test.mjs)
