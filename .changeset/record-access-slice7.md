---
"@mj-biz-apps/secure-messaging-actions": minor
"@mj-biz-apps/secure-messaging-ng": minor
"@mj-biz-apps/secure-messaging-core": minor
"@mj-biz-apps/secure-messaging-element": minor
"@mj-biz-apps/secure-messaging-entities": minor
"@mj-biz-apps/secure-messaging-server": minor
---

Adopt MJ Core Record Access & Hierarchy RLS framework (Slice 7B): enforce strict participant-only Tier-0 isolation (zero broadcast, zero reporting-chain leakage, soft-delete guard) across SecureThread, SecureMessage, MessageFile, FileRequest, PortalSession, and PortalMagicLink with declarative EntityAccessPolicy metadata, dual-DB triggers, atomic backfill, and Native/Native RLS filters.
