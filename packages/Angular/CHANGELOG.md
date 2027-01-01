# @mj-biz-apps/secure-messaging-ng

## 7.2.0

### Minor Changes

- 01b16d9: Add Unified Inbox (`NotificationEngine`) notifications for Secure Messaging with strict Zero Plaintext Leakage guarantees and `ActionCompletedAt` auto-completion hooks:

  - Add `MJ: User Notification Types` metadata records (`Secure Messaging: New Inbound Message` and `Secure Messaging: File Request Fulfilled`) and register `notification-types` in `metadata/.mj-sync.json`.
  - Wire inbound encrypted message and fulfilled file request notifications through `NotificationEngine.Instance.SendNotification` using strictly opaque metadata (zero plaintext bodies, subjects, filenames, PII, or tokens) while keeping external portal contact magic-link nudges exclusively on `CommunicationEngine`.
  - Add `ActionCompletedAt` auto-completion hooks across staff message read/reply, thread close/archive/soft-delete, and file request view/accept/cancel/expire workflows, plus server-side entity subclasses and unit/adversarial security tests.

### Patch Changes

- Updated dependencies [01b16d9]
  - @mj-biz-apps/secure-messaging-core@7.2.0
  - @mj-biz-apps/secure-messaging-entities@7.2.0

## 7.1.0

### Patch Changes

- 35527ad: Add responsive mobile layouts (390x844 and narrow viewports) across Secure Messaging Angular components, fixing Executive Inbox header overlap and message bubble clipping, Client Workspace horizontal tab overflow and mobile row wrapping, Signature Field Placer vertical stacking on mobile, Portal Conversation header/attachment truncation, Artifact Preview maximized drawer width, Action Panel wrapping, and widget filter wrapping without altering desktop layouts.
- a585337: Pass `'noopener,noreferrer'` to all pre-authenticated download `window.open(...)` calls across Secure Messaging Angular components (`SecureMessagingClientWorkspaceComponent`, `SecureMessagingExecutiveComponent`, and `ConversationComponent`) for browser security and Electron/Desktop shell compatibility, and document L0→L4 & Desktop/Electron compatibility guidelines.
- Updated dependencies [199097d]
- Updated dependencies [fa6bba0]
- Updated dependencies [1007014]
  - @mj-biz-apps/secure-messaging-entities@7.1.0
  - @mj-biz-apps/secure-messaging-core@7.1.0

## 7.0.0

### Major Changes

- 70c7841: Release `v7.0.0` for the MemberJunction `6.3` release line (`>=6.3.0-edge.4 <6.4.0`) and BizApps `7.0.0` (`common`), including RecordAccess RLS and metadata sync migrations.

### Minor Changes

- 863192a: Set `Secure Messages` application to `DefaultForNewUser: false` and `DefaultSequence: 440`, and add declarative metadata disablement for the generated `__mj_BizAppsSecureMessaging` schema application.
- 2da0f2e: Wire `@memberjunction/ng-artifacts` (`<mj-artifact-viewer-panel>`) into a theme-native in-place slide-over/modal preview host for `MessageFile.ArtifactID` attachments, with Escape-to-close keyboard handling, non-artifact download fallback, `<mj-page-layout>` chrome parity on `SecureMessagingResource`, OpenApp Dual Form Registration Parity in `LoadSecureMessagingClient()`, `UserInfoEngine.Instance` preference persistence, and exclusive `--mj-*` CSS design tokens.
- de76782: Adopt MJ Core Record Access & Hierarchy RLS framework (Slice 7B): enforce strict participant-only Tier-0 isolation (zero broadcast, zero reporting-chain leakage, soft-delete guard) across SecureThread, SecureMessage, MessageFile, FileRequest, PortalSession, and PortalMagicLink with declarative EntityAccessPolicy metadata, dual-DB triggers, atomic backfill, and Native/Native RLS filters.
- 9dced51: Register the compiled `SecureMessagingUnreadThreadsWidget` and `SecureMessagingActionQueueWidget` dashboard parts in `metadata/applications/.secure-messaging-application.json` under `relatedEntities["MJ: Components"]` for central Part Gallery discovery and lazy loading.
- 0708377: Add compiled Angular pluggable dashboard widgets (`SecureMessagingUnreadThreadsWidgetComponent` and `SecureMessagingActionQueueWidgetComponent`) registered under `BaseDashboardPart`, exported from `src/public-api.ts` with `WidgetDiscoveryMetadata`, UI primitives composition, `RunViews` batched data loading, and Vitest coverage.
- 82e9e40: Adopt `@memberjunction/ui-primitives-core` (`mj-surface`, `mj-card`, `mj-stat-tile`, `mj-row`, `mj-badge`, `mj-icon`) and declare `@memberjunction/ui-primitives-core` and `@memberjunction/ng-dashboard-viewer` at `^6.3.0-edge.1` across `SecureMessagingExecutiveComponent`, `SecureMessagingClientWorkspaceComponent`, and `SecureMessagingActionPanelComponent`, with `Level="bare"`, `[Frameless]="true"`, `Padding="none"` outer surfaces, FA6 Free Solid icon hygiene, Markdown preview stripping, and caret-pinned `@angular/*` devDependencies.

### Patch Changes

- c385506: Dependency ranges are caret: `@mj-biz-apps/common-entities` is `^5.34.0` instead of exact `5.34.0`, so a host on a later release keeps one copy.
- 0f6966f: Declare `@memberjunction/actions-base` (`^6.3.0-edge.1`) in `@mj-biz-apps/secure-messaging-ng` `peerDependencies` (imported directly by the workspace components), add exact `6.3.0-edge.1` `devDependencies` anchors for `@memberjunction/*` peers across published packages, and pass `--no-sync-deps` to `mj codegen manifest` in the `secure-messaging-ng` and `secure-messaging-server` `prebuild` scripts so local builds do not write imported sibling packages back into `dependencies`.
- 0f6966f: Make `@mj-biz-apps/secure-messaging-element` Angular and runtime dependencies build-time only (`devDependencies`).

  `ng build` compiles Angular, `rxjs`, `zone.js`, and `@mj-biz-apps/secure-messaging-ng` into the self-contained widget bundle, so none of them are runtime `dependencies`. Moving them to `devDependencies` prevents installing a duplicate Angular version into a host.

  Pin the workspace `pnpm.overrides` and Angular `devDependencies` to match the MemberJunction host (`@angular/*` at `21.2.22`, `@angular/cdk` at `21.2.14`, Angular build tools at `21.2.23`), including `@angular/elements` and `@angular/service-worker`, so the lockfile resolves a single `@angular/core` (`21.2.22`).

- fc1dc61: Performance and caching wave across Secure Messaging packages:

  - Added `SecureMessagingEngineBase` (`BaseEngine` + `@RegisterForStartup()`) in `@mj-biz-apps/secure-messaging-entities` (`shared` tier) caching bounded config/lookup metadata (`MJ: Artifact Types` and bounded `MJ: Actions` with `CacheLocal: true`; `MJ: File Storage Accounts` and `MJ: Signature Accounts` with `CacheLocal: false` and `CanRead` gating), tracking active `ProviderToUse` across provider switches, and providing a bounded `ConversationEngine`-style per-thread LRU window cache (`LoadThreadWindow`) scoped to viewer + provider with automatic `BaseEntity` save/delete/remote-invalidate eviction.
  - Collapsed sequential and `Promise.all` `RunView` waterfalls into batched `rv.RunViews([...])` calls with `ResultType: 'simple'` and explicit `Fields` projections across Executive Inbox, Client Workspace, Action Panel, `PortalAuthService`, `OwnedMessageStore`, `ChannelMessageStore`, `ArtifactFileStore`, and server handlers (`fileRequests`, `signatures`).
  - Threaded optional `@Input() Provider` (`ProviderToUse`) through Angular staff components and replaced uncached lookup queries (`MJ: Actions`, `MJ: Artifact Types`, `MJ: File Storage Accounts`, `MJ: Signature Accounts`) with `SecureMessagingEngineBase` lookups.
  - Added unit tests for `SecureMessagingEngineBase` and Core batched loaders, and documented the 5-Rule BizApps Performance & Caching Standard in `CLAUDE.md` and `AGENTS.md`.

- 4b59bc3: Move `@mj-biz-apps/common-entities` from `dependencies` to `peerDependencies` (`^5.34.0`) with an exact `devDependencies` anchor (`5.34.0`), matching the Open App dependency model so hosts keep a single copy of sibling app entity packages.
- 09033e5: Consolidated security hardening for the contact-facing portal API and core services:

  - Removed staff-side verbs (`POST /threads/:threadId/signature-requests`, `POST /threads/:threadId/signature-requests/:requestId/void`, `POST /threads/:threadId/file-requests`) from the contact-facing portal router; handlers remain exported for staff-authenticated hosts and now also enforce the Closed/Archived read-only guard (`assertThreadWritable`).
  - Stopped disclosing `signatureAccountId` to external contacts in `GET /threads/:threadId/signature-requests` (`SignatureRequest.signatureAccountId` made optional in `@mj-biz-apps/secure-messaging-ng`).
  - Verified caller-supplied `secureMessageId` / `externalMessageId` on attachment uploads belong to the authenticated thread (with UUID validation and requiring `messageBackend === 'channel'` for `externalMessageId`).
  - Hardened magic-link redemption (`PortalAuthService.redeemMagicLink`) to check `Save()` results on both magic link and session, check `InnerLoad()` success, and perform a post-save winner re-read to prevent concurrent TOCTOU redemption.
  - Sanitized uploaded filenames (`sanitizeFilename`) in `ArtifactFileStore` to strip path separators, ASCII control characters, Unicode bidirectional overrides, and dot-only names.

- Updated dependencies [7fbc1c4]
- Updated dependencies [0f6966f]
- Updated dependencies [0f6966f]
- Updated dependencies [fc1dc61]
- Updated dependencies [70c7841]
- Updated dependencies [de76782]
- Updated dependencies [09033e5]
  - @mj-biz-apps/secure-messaging-core@7.0.0
  - @mj-biz-apps/secure-messaging-entities@7.0.0

## 2.2.0

### Patch Changes

- c385506: Dependency ranges are caret: `@mj-biz-apps/common-entities` is `^5.34.0` instead of exact `5.34.0`, so a host on a later release keeps one copy.
- 4b59bc3: Move `@mj-biz-apps/common-entities` from `dependencies` to `peerDependencies` (`^5.34.0`) with an exact `devDependencies` anchor (`5.34.0`), matching the Open App dependency model so hosts keep a single copy of sibling app entity packages.
- Updated dependencies [2145848]
- Updated dependencies [af18fa5]
  - @mj-biz-apps/secure-messaging-entities@2.2.0
  - @mj-biz-apps/secure-messaging-core@2.2.0

## 2.1.0

### Minor Changes

- 3347da4: Ship the app's metadata as a migration, so `mj app install` delivers it.

  `mj app install` applies migrations and nothing else, and no earlier release carried a
  `Metadata_Sync` migration. A host that installed v1.0.0 through v2.0.0 without running
  `mj sync push` by hand is therefore missing everything under `metadata/`. This release adds
  `V202609291543__v2.0.x__Metadata_Sync` for SQL Server and PostgreSQL, which installs:

  - the **Secure Messages** application (the Explorer app with the Inbox nav item);
  - the **Secure Messaging** action category and its 4 actions (Issue Portal Magic Link, Send
    Secure Message, Start Secure Thread, Promote Thread) with their 19 params;
  - the entity settings: user search off on all 6 entities (secure messaging content stays out of
    global search), delete via the API off on Portal Sessions, Portal Magic Links, Secure Messages
    and File Requests, and the Secure Threads left-nav form with its related-list layout.

  The migration is idempotent. On a host that already ran `mj sync push`, it attaches to the
  existing rows instead of failing, and running it twice changes nothing. Both files were proven
  on databases built from migrations only (MJ core 6.1.2 and bizapps-common 5.47.0), and each
  ends in the same state a push produces.

  Entity descriptions are no longer overridden from `metadata/`. The old overrides carried
  pre-v2 text, such as a portal session "maps a contact to a channel thread", which pushes wrote
  over the baseline's descriptions. Descriptions now come only from the migration's
  `MS_Description` properties, as in MJ core and the other BizApps.

### Patch Changes

- Updated dependencies [3347da4]
  - @mj-biz-apps/secure-messaging-core@2.1.0
  - @mj-biz-apps/secure-messaging-entities@2.1.0

## 2.0.0

### Major Changes

- b5c64cb: Move to MemberJunction 6.1.2 and harden the portal's external-facing surface.

  **Breaking — MemberJunction 6 is now required.** The MJ floor moves from `^5.45` to `^6.1.2`
  across every package, and `mj-app.json`'s `mjVersionRange` from `>=5.45.0 <6.0.0` to
  `>=6.1.2 <7.0.0`. Angular moves to 21.x. A host still on MJ 5 cannot run this release.

  **Breaking — `POST /auth/magic-link` is gone.** It minted a raw magic-link token from a
  caller-supplied `PortalSession.ID` with no authentication, and session IDs are sequential
  GUIDs — unauthenticated contact account takeover. The widget never called it. Magic links
  remain server-issued (provisioning / promote) and delivered out-of-band. Any caller of this
  endpoint must move to the server-issued path.

  Other fixes from the same adversarial security review:

  - **Executive Inbox XSS.** Contact-authored message content was rendered through
    `bypassSecurityTrustHtml` + `[innerHTML]`, letting any external contact run script in a
    staff Explorer session. Now rendered as plain text with `white-space: pre-wrap`.
  - **Signature-route authorization.** `refresh` / `void` / `download` now verify the
    `requestId` is linked to the asserted thread, and `createSignatureRequest` verifies the
    artifact is attached to the thread via a `MessageFile` row. Previously any contact could
    exfiltrate arbitrary artifacts instance-wide, void other clients' envelopes, and drive the
    org's e-sign account.
  - **SQL injection.** `artifactId` / `messageFileId` are UUID-validated before `ExtraFilter`
    interpolation in `ArtifactFileStore`; `contactId` is escaped in `PortalAuthService`.
  - **Header injection.** `Content-Disposition` filename is sanitized.
  - **Immortal sessions.** Portal sessions gain a 30-day absolute age cap alongside the sliding
    7-day extension; aged-out sessions are retired and a fresh magic link mints a new session
    rather than resurrecting the old one.

  Also in this release:

  - Secure Threads gains left-nav chrome and L1 form inclusion in Explorer.
  - CodeGen is scoped with an `includeSchemas` allow-list so it no longer walks schemas this
    app does not own.
  - Generated Angular forms are re-emitted under MJ 6.1.x module partitioning (an FNV-1a hash
    of the component class name, not `maxComponentsPerModule`, now decides submodule placement).

### Patch Changes

- 97fe77a: Migrate the repo to pnpm and remove the private dev harness, matching the bizapps family baseline.

  - `packageManager` moves from npm 10.5.0 to pnpm 10.33.0; `package-lock.json` is replaced by `pnpm-lock.yaml`; CI installs with `pnpm install --frozen-lockfile`.
  - `apps/MJAPI` and `apps/MJExplorer` are removed. They were private and unpublished, and under pnpm's strict layout an in-repo MJAPI cannot boot (two physical copies of `@memberjunction/server` collide in type-graphql's process-global metadata).
  - Two dependency declarations that npm hoisting used to hide are now explicit: `class-validator` in the server package (the generated GraphQL input types decorate with it), and `@memberjunction/ng-base-forms`, `@memberjunction/ng-entity-viewer` and `@memberjunction/ng-link-directives` in the Angular package (the generated forms import them).
  - `@types/express` is overridden to 5.x so the express 5 types that `@memberjunction/server` publishes against are the ones every workspace package resolves.
  - The class-registration manifest prebuild now passes `--scan-dist`, so published (dist-only) dependencies such as `@mj-biz-apps/common-entities` keep contributing their registered classes. The regenerated manifests register exactly the same classes as before; only the generator's chunked layout changed.

- Updated dependencies [b5c64cb]
- Updated dependencies [97fe77a]
  - @mj-biz-apps/secure-messaging-core@2.0.0
  - @mj-biz-apps/secure-messaging-entities@2.0.0

## 1.2.0

### Minor Changes

- Make MJ Secure Messaging compatible with MemberJunction 6.1.0-edge.4.

  Every `@memberjunction/*` dependency, devDependency, and peerDependency across all
  six published packages plus the two test-harness apps moves from `^5.45.0` to
  `^6.1.0-edge.4` (81 specifiers), and `mj-app.json` `mjVersionRange` moves from
  `>=5.45.0 <6.0.0` to `>=6.1.0-edge.4 <7.0.0`.

  Why: a tenant upgrading to MJ 6.1.0-edge.4 could not consume this app at all. It
  failed twice — `npm ci` aborted with ERESOLVE because the 5.x peer ranges cannot be
  satisfied against a 6.1 host, and `mj app install` hard-rejected the manifest because
  the declared `mjVersionRange` excludes 6.x. The caret (rather than a frozen pin) keeps
  the packages installable against later 6.x releases without another republish.

  The ranges are the only change required: no MemberJunction API used by this app broke
  between 5.45 and 6.1, so there are no source changes. All six packages compile clean
  against the 6.1 type definitions.

  Also regenerates `package-lock.json`. The committed lockfile was not this repository's —
  its workspace entries described the `bizapps-sonar` packages (`@mj-biz-apps/sonar-ng`,
  `sonar-actions`, `sonar-entities`, `sonar-server`) and included `packages/Engine` and
  `packages/CoreEntitiesServer`, directories that do not exist here, while omitting
  `packages/Core` and `packages/Element` entirely. `npm ci` therefore installed the wrong
  dependency graph for every secure-messaging package. The regenerated lockfile contains
  the correct eight workspaces and resolves `@mj-biz-apps/common-*` to 5.36.0, whose
  MemberJunction peer ranges (`^6.1.0-edge.3`) are satisfied under 6.1 — the previously
  locked 5.31.2 peers on `@memberjunction/core@^5.40.2` and would have been unsatisfiable.

### Patch Changes

- 849db13: Update tsconfig.angular.json path mappings and sync class registration manifest for Angular components.
- Updated dependencies [7981928]
- Updated dependencies [a756b84]
- Updated dependencies
  - @mj-biz-apps/secure-messaging-entities@1.2.0
  - @mj-biz-apps/secure-messaging-core@1.2.0

## 1.1.0

### Minor Changes

- 69e58ff: v1.1: raise the MemberJunction dependency floor from ^5.43.0 to ^5.45.0 across all packages (and `mjVersionRange` to >=5.45.0), and fix the app manifest — the element package was declared with the invalid OpenApp role `widget`, which the manifest schema rejects on install; it is now `components`.

### Patch Changes

- Updated dependencies [69e58ff]
  - @mj-biz-apps/secure-messaging-core@1.1.0
  - @mj-biz-apps/secure-messaging-entities@1.1.0
