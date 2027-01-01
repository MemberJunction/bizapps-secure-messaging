# MemberJunction BizApps — Secure Messaging

**A confidential client portal — encrypted threads, document checklists, passwordless magic-link access, and e-signature workflows — built natively on MemberJunction.** Replace insecure email attachments with subject-lined secure workspaces, single-use SHA-256 magic links, plain-text XSS-safe messaging, structured file requests, and a grounded **Chief of Staff AI Copilot**.

> **Explore the complete functional & architectural walkthrough:** **[`docs/SHOWCASE_GUIDE.md`](docs/SHOWCASE_GUIDE.md)**

![Secure Messaging Executive Inbox — Encrypted ICF Threads and Workspaces](docs/images/readme/01-secure-messaging-inbox.png)

---

## Why MJ Secure Messaging?

| Capability | Powered By | What You Get Out of the Box |
|---|---|---|
| **3-Pane Executive Staff Inbox** | `SecureMessagingResource` (`@mj-biz-apps/secure-messaging-ng`) | Clean left-rail categories (`Inbox`, `Starred`, `Sent`, `Archived`, `Trash`), per-contact **Workspaces**, instant search/sort, read receipts, and plain-text XSS-safe message rendering |
| **Passwordless External Portal** | `PortalSession` & `PortalMagicLink` + `PortalAuthService` | Single-use SHA-256 hashed magic links deep-link external contacts directly into a `SecureThread` and exchange for revocable `PortalSessions` — zero passwords to reset |
| **Structured File Requests & Artifacts** | `FileRequest` + `MessageFile` + `ArtifactFileStore` | Request specific compliance packets with due dates, track `Pending` / `Overdue` / `Fulfilled` status, and attach files safely via MemberJunction File Storage & Artifacts |
| **Insecure-to-Secure Promotion** | `PromoteThreadAction` (`Promote Thread`) | Escalate any standard Email or SMS conversation into an authenticated confidential `SecureThread` while preserving `SourceChannel` provenance |
| **Drop-In Embeddable Widget** | `@mj-biz-apps/secure-messaging-element` | Custom Web Component (`<mj-secure-messaging>`) for embedding the external contact portal in any customer-facing site |
| **Chief of Staff AI Copilot** | `Secure Messaging` Chief of Staff Skill | Query unread confidential threads and overdue file requests via `Get Records` / `Get Record`, or trigger audited `Start Secure Thread`, `Send Secure Message`, `Promote Thread`, and `Issue Portal Magic Link` actions |

---

## Visual Tour

> All 7 screenshots below are captured deterministically at `1440x900` HiDPI from the public-safe **International Cheese Federation (More Cheese)** showcase dataset (`pnpm run seed:showcase` + `pnpm run screenshots:refresh`). See **[`docs/SHOWCASE_GUIDE.md`](docs/SHOWCASE_GUIDE.md)** for the full walkthrough.

### 1. Executive 3-Pane Secure Inbox
Manage every confidential external conversation from a unified MemberJunction Explorer workspace with live unread badges, per-contact workspaces, and encrypted thread previews.

![Secure Messaging Executive Inbox](docs/images/readme/01-secure-messaging-inbox.png)

### 2. Appellation Ethics Confidential Thread & Audit Attachments
Review escalated conversations promoted from email alongside encrypted PDF audit rulings and verified participant metadata.

![Appellation Ethics Thread](docs/images/readme/02-appellation-ethics-thread.png)

### 3. Structured File Requests (`FileRequest`)
Dispatch targeted document checklists with clear instructions and due dates directly from any thread header.

![File Request Workflow](docs/images/readme/03-file-request-panel.png)

### 4. Contact-Scoped Workspace (*World Cheese Championship Blind-Judging Jury*)
Filter instantly to a single external juror or partner (*Camille Moreau*) to audit key fingerprint verifications (`SHA256:9F4A-C21B-7E83-4D01-ICF27`), NDAs, and archived medal ledgers.

![Contact Workspace — Blind-Judging Jury](docs/images/readme/04-contact-workspace-jury.png)

### 5. Sent Audit Trail & Read Receipts
Inspect outbound directives, delivery/read status (`Sent`, `Read`, `Replied`), and starred governance messages.

![Sent and Read Receipts Audit](docs/images/readme/05-sent-read-receipts-audit.png)

### 6. Compose Confidential Thread & Portal Dispatch
Launch new secure conversations bound to `MJ_BizApps_Common: People` contacts with automatic `PortalSession` provisioning.

![Compose Secure Thread](docs/images/readme/06-compose-secure-thread.png)

### 7. Chief of Staff AI Copilot (`/app/chat`)
Ask natural-language questions about unread confidential threads and overdue file requests — answered directly from live entities under the caller's exact permissions.

![Chief of Staff AI Copilot](docs/images/readme/07-chief-of-staff-secure-messaging.png)

---

## Architecture

```mermaid
flowchart TB
    subgraph StaffUI["Staff Explorer (@mj-biz-apps/secure-messaging-ng)"]
        INBOX["Executive 3-Pane Inbox & Workspaces"]
        ACTP["Request Files & E-Signature Action Panels"]
        COMP["Compose & Thread Promotion Flows"]
    end

    subgraph PortalUI["External Portal (@mj-biz-apps/secure-messaging-element)"]
        WIDGET["Embeddable Contact Portal Web Component"]
    end

    subgraph Server["Domain & API (@mj-biz-apps/secure-messaging-core · server · actions)"]
        AUTH["PortalAuthService (Magic Links & Session Tokens)"]
        STORES["OwnedMessageStore, ChannelMessageStore & ArtifactFileStore"]
        REST["Express Portal REST Routes (/api/secure-messaging/*)"]
        ACT["StartSecureThread, SendSecureMessage, PromoteThread, IssuePortalMagicLink"]
        COS["Chief of Staff Skill: Secure Messaging (Get Records & Domain Actions)"]
    end

    subgraph Data["Schema (__mj_BizAppsSecureMessaging) & Dependencies"]
        TBL["SecureThread · SecureMessage · MessageFile · FileRequest · PortalSession · PortalMagicLink"]
        COM["BizApps Common (People) & MJ File Storage / eSignature"]
    end

    StaffUI --> Server
    PortalUI --> REST
    REST --> AUTH
    REST --> STORES
    ACT --> STORES
    Server --> Data
```

### Package Map

```text
MemberJunction/bizapps-secure-messaging (@mj-biz-apps/secure-messaging-*)
├── packages/
│   ├── Entities/          → @mj-biz-apps/secure-messaging-entities          (CodeGen entities & SecureMessagingEngineBase)
│   ├── Core/              → @mj-biz-apps/secure-messaging-core              (PortalAuthService, MessageStore & ArtifactFileStore)
│   ├── Actions/           → @mj-biz-apps/secure-messaging-actions           (StartSecureThread, SendSecureMessage, PromoteThread, IssuePortalMagicLink)
│   ├── Server/            → @mj-biz-apps/secure-messaging-server            (Express middleware, portal REST routes, notifier, bootstrap)
│   ├── Angular/           → @mj-biz-apps/secure-messaging-ng                (Executive 3-pane UI, action panels, artifact preview)
│   ├── Element/           → @mj-biz-apps/secure-messaging-element           (Embeddable external contact Web Component)
│   └── IntegrationTests/  → @mj-biz-apps/secure-messaging-integration-tests (Dual-DBMS integration suite)
├── migrations/            → SQL Server migrations (__mj_BizAppsSecureMessaging)
├── migrations-pg/         → PostgreSQL migrations (__mj_BizAppsSecureMessaging)
├── metadata/              → mj-sync metadata (Application, Actions, Chief of Staff skill)
├── scripts/               → More Cheese ICF showcase seeder & Playwright README screenshot capture
└── test-harnesses/        → Integration runner & live full-stack CRUD/Permissions/LLM suite
```

---

## Quick Start & Testing

```bash
# 1. Build all packages
pnpm run build:packages

# 2. Run unit tests across all packages
pnpm run test

# 3. Seed the More Cheese (International Cheese Federation) confidential portal dataset
pnpm run seed:showcase

# 4. Run live CRUD + multi-persona GraphQL + Chief of Staff LLM integration tests
pnpm run test:integration:live

# 5. Refresh all 7 HiDPI README screenshots (1440x900 @2x, < 500 KB, 0 console errors)
pnpm run screenshots:refresh -- --url http://localhost:4209 --out docs/images/readme
```

### Documentation & Reusable Skills

- **[`docs/NOTIFICATIONS.md`](docs/NOTIFICATIONS.md)** — Unified Inbox notifications, Zero Plaintext Leakage security invariant, `CommunicationEngine` boundary, and `ActionCompletedAt` hooks.
- **[`docs/BUILT_IN_VIEWS.md`](docs/BUILT_IN_VIEWS.md)** — Built-in Data Explorer views catalog, workflows, deep links, and admin governance.
- **[`docs/SHOWCASE_GUIDE.md`](docs/SHOWCASE_GUIDE.md)** — Complete International Cheese Federation (More Cheese) functional & architectural walkthrough.
- **[`.claude/skills/refresh-readme-screenshots/SKILL.md`](.claude/skills/refresh-readme-screenshots/SKILL.md)** (mirrored in [`.agents/skills/refresh-readme-screenshots/SKILL.md`](.agents/skills/refresh-readme-screenshots/SKILL.md)) — Reusable screenshot refresh skill.
- **[`docs/README_SCREENSHOTS_PLAYBOOK.md`](docs/README_SCREENSHOTS_PLAYBOOK.md)** — Pipeline architecture & 7-point visual QA rubric.

---

## License

MIT — see [LICENSE](./LICENSE) for details.
