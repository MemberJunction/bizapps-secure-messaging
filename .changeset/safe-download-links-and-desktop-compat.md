---
"@mj-biz-apps/secure-messaging-ng": patch
---

Pass `'noopener,noreferrer'` to all pre-authenticated download `window.open(...)` calls across Secure Messaging Angular components (`SecureMessagingClientWorkspaceComponent`, `SecureMessagingExecutiveComponent`, and `ConversationComponent`) for browser security and Electron/Desktop shell compatibility, and document L0→L4 & Desktop/Electron compatibility guidelines.
