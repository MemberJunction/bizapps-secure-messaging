---
name: refresh-readme-screenshots
description: Deterministically re-seed the International Cheese Federation (More Cheese) confidential portal world, capture 7 HiDPI marketing screenshots for README.md and docs/SHOWCASE_GUIDE.md, optimize them under 500 KB, and run the 7-point visual QA checklist.
---

# Refresh README Screenshots (`bizapps-secure-messaging`)

Use this skill whenever the 3-pane Secure Messages inbox, File Request action panel, Compose modal, contact workspaces, or Chief of Staff secure messaging briefings change in `MemberJunction/bizapps-secure-messaging`.

See [`docs/README_SCREENSHOTS_PLAYBOOK.md`](../../../docs/README_SCREENSHOTS_PLAYBOOK.md) for the complete pipeline and visual QA rubric.

---

## Step-by-Step Procedure

### Step 1 — Seed the More Cheese (ICF) Confidential Portal World

```bash
pnpm run seed:showcase
```

Idempotently seeds 6 ICF external jury/ethics/creamery contacts (`claire.dubois@morecheese.org` presenter + `camille.moreau@morecheese.org`, `marco.bellini@morecheese.org`, `member.icf@morecheese.org`, `pieter.vandijk@morecheese.org`, `haruto.yamamoto@morecheese.org`, `outsider.icf@morecheese.org`), active `PortalSessions`, single-use `PortalMagicLinks`, 6 confidential `SecureThreads` (*World Cheese Championship 2027 Blind-Judging Jury*, *Appellation Ethics Committee PDO Audit*, etc.), `SecureMessages`, `MessageFiles`, and `FileRequests`.

### Step 2 — Run Live Integration Verification

```bash
pnpm run test:integration:live
```

Verifies live CRUD (`SecureThread`, `SecureMessage`, `FileRequest`, `PortalMagicLink`), multi-persona GraphQL wire permissions, and live-LLM Chief of Staff execution (0 mutations).

### Step 3 — Capture & Optimize All 7 HiDPI Screenshots

```bash
pnpm run screenshots:refresh -- \
  --url http://localhost:4209 \
  --out docs/images/readme
```

| File | Surface |
|---|---|
| `01-secure-messaging-inbox.png` | Executive 3-Pane Secure Messages Inbox (`Claire Dubois`, Workspaces, Thread List & Detail) |
| `02-appellation-ethics-thread.png` | Appellation Ethics Confidential Thread (Audit Ruling & Encrypted Attachments) |
| `03-file-request-panel.png` | Request Files Action Panel (Structured Document Checklists with Due Dates) |
| `04-contact-workspace-jury.png` | Contact Workspace Filter (*Camille Moreau* — Blind-Judging Jury Channel) |
| `05-sent-read-receipts-audit.png` | Sent & Read Receipts Audit Trail (Outbound Key Fingerprint Verification) |
| `06-compose-secure-thread.png` | Compose New Secure Thread Dialog (Passwordless Portal Dispatch) |
| `07-chief-of-staff-secure-messaging.png` | Chief of Staff AI Copilot (`/app/chat` Unread Threads & Overdue File Requests) |

### Step 4 — Mandatory Visual QA Inspection (NEVER Skip!)

Inspect every PNG in `docs/images/readme/01..07.png` against all 7 visual QA gates (0 console errors, 0 raw UUIDs/placeholders, 0 clipping, public-safe ICF data, accurate badges/receipts, grounded AI response, `< 500 KB`).
