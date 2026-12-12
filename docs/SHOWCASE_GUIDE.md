# MJ Secure Messaging — International Cheese Federation (More Cheese) Showcase Guide

This public walkthrough demonstrates **MJ Secure Messaging** (`mj-secure-messaging`) end to end using the fictional **International Cheese Federation (ICF)** — securing confidential conversations, blind-judging jury key exchanges, appellation ethics audits, and passwordless document collection with external artisan creameries.

Every screen, thread, and live test is 100% repeatable using `pnpm run seed:showcase` and `pnpm run test:integration:live`.

---

## 1. Cast & Confidential Channels (ICF)

| Persona | Email | Confidential Role |
|---|---|---|
| **Claire Dubois** (`CD`) | `claire.dubois@morecheese.org` | Managing Director, ICF — auto-login staff presenter (`Owner` / `Developer`) |
| **Camille Moreau** | `camille.moreau@morecheese.org` | Chief Blind-Judging Juror, *Maison Moreau Affineurs* — sealed lot key verification & NDA exchange |
| **Marco Bellini** | `marco.bellini@morecheese.org` | Appellation Ethics Chair — confidential PDO Comté export audit (promoted from standard Email) |
| **Lucia Rossi** | `member.icf@morecheese.org` | Head Cheesemaker, *Caseificio Valle d'Oro* — raw-milk microbiology & Pavilion B freight manifest |
| **Pieter van Dijk** | `pieter.vandijk@morecheese.org` | GI Compliance Director, *Noord-Holland Kaasgilde* — EU Protected Geographical Indication filing |
| **Haruto Yamamoto** | `haruto.yamamoto@morecheese.org` | Master Sensory Panelist, *Hokkaido Meadow Dairy* — embargoed Tokachi sensory calibration |
| **Devon Mercer** | `outsider.icf@morecheese.org` | External Observer — zero-role account verifying strict GraphQL refusal on confidential threads |

---

## 2. Core User Journeys

### Journey A — Executive 3-Pane Secure Inbox (`/app/secure-messages`)
Staff open **Secure Messages** to view unread confidential threads, filter by category (`Inbox`, `Starred`, `Sent`, `Archived`, `Trash`) or per-contact **Workspaces**, inspect verified message badges, and reply directly inside the encrypted channel.

![Secure Messaging Executive Inbox](./images/readme/01-secure-messaging-inbox.png)

### Journey B — Promoted Appellation Ethics Audit Thread & Attachments
Sensitive conversations started over standard email can be promoted into **MJ Secure Messaging** (`Promote Thread` action, preserving `SourceChannel = 'Email'`) so compliance rulings and casein-mark evidence stay inside the authenticated portal.

![Appellation Ethics Confidential Thread](./images/readme/02-appellation-ethics-thread.png)

### Journey C — Structured File Requests (`FileRequest`)
Staff dispatch structured document checklists with explicit instructions and due dates directly inside any active thread — tracking `Pending`, `Overdue`, and `Fulfilled` evidence packets without exposing attachments over insecure email.

![File Request Workflow](./images/readme/03-file-request-panel.png)

### Journey D — Contact-Scoped Workspaces & Blind-Judging Jury Channel
Selecting a contact workspace (*Camille Moreau*) isolates every active and archived thread for that external partner — surfacing verified key fingerprints (`SHA256:9F4A-C21B-7E83-4D01-ICF27`), countersigned Jury NDAs, and single-use `PortalMagicLink` audit state.

![Contact Workspace — Blind-Judging Jury](./images/readme/04-contact-workspace-jury.png)

### Journey E — Sent Audit Trail & Read Receipts
Switching to **Sent** displays outbound staff communications with delivery status, read receipts (`Sent`, `Read`, `Replied`), and star flags for governance auditability.

![Sent and Read Receipts Audit](./images/readme/05-sent-read-receipts-audit.png)

### Journey F — Compose Confidential Thread & Passwordless Magic Link
Clicking **Compose** starts a new confidential `SecureThread` (`Start Secure Thread`), binds an active `PortalSession`, and issues a single-use `PortalMagicLink` deep-linking the external contact straight into the thread.

![Compose Secure Thread](./images/readme/06-compose-secure-thread.png)

---

## 3. Chief of Staff AI Copilot & Prompts

MJ Secure Messaging installs the **`Secure Messaging`** Chief of Staff skill (`metadata/chief-of-staff-skills/`), wired with **`Get Records`**, **`Get Record`**, **`Start Secure Thread`**, **`Send Secure Message`**, **`Promote Thread`**, and **`Issue Portal Magic Link`**.

### Sample Executive Prompts
1. **Unread & Overdue Compliance Sweep:**
   > *"Using the Secure Messaging skill, summarize our unread confidential ICF threads (Blind-Judging Jury, Appellation Ethics, and GI filings) and flag any pending or overdue file requests."*
2. **Thread Promotion Check:**
   > *"Which confidential ICF threads were promoted from standard email and still have pending file requests?"*
3. **Portal Session Health:**
   > *"List active Portal Sessions for ICF external contacts and verify which magic links have already been redeemed."*

![Chief of Staff AI Copilot — Secure Messaging](./images/readme/07-chief-of-staff-secure-messaging.png)

---

## 4. Security Architecture & Live Integration Matrix

```mermaid
sequenceDiagram
    participant Staff as ICF Staff (MJExplorer)
    participant API as MJAPI + SecureMessagingMiddleware
    participant DB as __mj_BizAppsSecureMessaging
    participant Ext as External Juror (Portal Widget)
    Staff->>API: Start Secure Thread + Issue Portal Magic Link
    API->>DB: Persist SecureThread + SHA-256 TokenHash (PortalMagicLink)
    Ext->>API: Redeem single-use Magic Link
    API->>DB: Mark MagicLink Used + Issue HttpOnly PortalSession Cookie
    Ext->>API: Upload NDA PDF & Reply (plain-text sanitized)
    API->>DB: Store MessageFile + SecureMessage (Direction=Inbound)
```

### Live Integration Suite (`pnpm run test:integration:live`)

| Check | Pillar | Verified Behavior |
|---|---|---|
| `L1` | Thread Lifecycle | Creates `Active` `SecureThread` and verifies GraphQL readback |
| `L2` | Messages & Read Receipts | Creates encrypted `Outbound` `SecureMessage` and updates `Status = Read`, `IsStarred = true` |
| `L3` | File Requests & Magic Links | Creates `Pending` `FileRequest` + SHA-256 hashed `PortalMagicLink`, fulfills request, closes thread, and tears down cleanly |
| `P1` | Wire Permissions (Owner) | Claire Dubois reads all seeded ICF Jury & Appellation Ethics threads |
| `P2` | Wire Permissions (Outsider) | Zero-role outsider (`outsider.icf@morecheese.org`) is denied both `Secure Threads` and `Secure Messages` |
| `P3` | Multi-Persona JWT | UI-role member (`member.icf@morecheese.org`) authenticates cleanly against MJAPI |
| `A1` | Live-LLM Chief of Staff | Chief of Staff cites real unread ICF threads and overdue file requests with zero unintended mutations |
