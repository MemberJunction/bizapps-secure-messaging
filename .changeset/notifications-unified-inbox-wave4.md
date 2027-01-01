---
"@mj-biz-apps/secure-messaging-server": minor
"@mj-biz-apps/secure-messaging-core": minor
"@mj-biz-apps/secure-messaging-actions": minor
"@mj-biz-apps/secure-messaging-ng": minor
---

Add Unified Inbox (`NotificationEngine`) notifications for Secure Messaging with strict Zero Plaintext Leakage guarantees and `ActionCompletedAt` auto-completion hooks:

- Add `MJ: User Notification Types` metadata records (`Secure Messaging: New Inbound Message` and `Secure Messaging: File Request Fulfilled`) and register `notification-types` in `metadata/.mj-sync.json`.
- Wire inbound encrypted message and fulfilled file request notifications through `NotificationEngine.Instance.SendNotification` using strictly opaque metadata (zero plaintext bodies, subjects, filenames, PII, or tokens) while keeping external portal contact magic-link nudges exclusively on `CommunicationEngine`.
- Add `ActionCompletedAt` auto-completion hooks across staff message read/reply, thread close/archive/soft-delete, and file request view/accept/cancel/expire workflows, plus server-side entity subclasses and unit/adversarial security tests.
