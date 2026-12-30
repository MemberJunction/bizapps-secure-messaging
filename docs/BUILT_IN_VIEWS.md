# MJ Secure Messaging — Built-In Views Guide

> **Three out-of-the-box Data Explorer views for operating confidential client threads, tracking document fulfillment checklists, and auditing inbound/outbound portal message traffic.**

These views follow MemberJunction's 3-layer Built-In Views Architecture (Layer 2 — BizApp Open App). They are 100% tenant-agnostic, owned by the platform `System` user, pre-approved, and shared read-only with the `UI` role while strictly enforcing every viewer's Entity Permissions, Row-Level Security (RLS), and Field-Level Security (FLS).

> **Platform Architecture & Governance:** See MemberJunction's **[`guides/BUILT_IN_VIEWS_GUIDE.md`](https://github.com/MemberJunction/MJ/blob/next/guides/BUILT_IN_VIEWS_GUIDE.md)** for the full 3-layer architecture, ownership model, security guarantees, and authoring standard.

---

## Built-In Views Catalog

Declarative metadata lives in [`metadata/user-views/.builtin-views.json`](../metadata/user-views/.builtin-views.json) with paired `UI`-role permissions in [`metadata/resource-permissions/.builtin-views-permissions.json`](../metadata/resource-permissions/.builtin-views-permissions.json).

| # | Entity | View Name | Modality | Interactive Features Enabled | Business Workflow | Stable View ID |
|---|---|---|---|---|---|---|
| 1 | `MJ_BizApps_SecureMessaging: Secure Threads` | **Secure Threads — Inbox & Activity Console** | `Grid` | Active non-deleted filter (`IsDeleted = false`), sticky thread count, status badges (`Active`, `Archived`, `Closed`), Tabbed Master-Detail expanding into `Thread Summary`, `Secure Messages`, `File Requests`, `Attached Files`, and `Portal Magic Links` | Triage confidential threads, verify channel provenance, and inspect every message, document request, attachment, and issued magic link in one expandable console | `74572ED9-DE00-4EFF-A4DE-D39AED2AB4F0` |
| 2 | `MJ_BizApps_SecureMessaging: File Requests` | **File Requests — Fulfillment Board** | `Kanban` | Status-grouped Kanban (`Pending` → `Fulfilled` → `Expired` → `Cancelled`) ordered by `DueAt`, drag-to-update cards, plus status-badged audit `GridState` | Track outstanding document checklists against due dates, spot expired requests immediately, and manage fulfillment progression visually | `4D8F65FE-500D-45E9-A2D4-609159DCB60F` |
| 3 | `MJ_BizApps_SecureMessaging: Secure Messages` | **Secure Messages — Activity Timeline** | `Timeline` | Vertical chronological `Timeline` feed (`ReceivedAt`, color-coded by `Direction`, segmented by day) + delivery-status audit `GridState` with inline `Message Files` Master-Detail expansion | Audit inbound and outbound confidential communications chronologically, monitor `New` / `Failed` / `Replied` delivery states, and inspect message attachments | `80B50243-679F-4C69-B13B-6ADA5CC841B7` |

---

## Stable Deep Links

Use these deterministic URLs to link directly to any MJ Secure Messaging built-in view from dashboards, notifications, or internal runbooks:

- **Secure Threads — Inbox & Activity Console:**
  `/app/data-explorer/Data?entity=MJ_BizApps_SecureMessaging%3A%20Secure%20Threads&viewId=74572ED9-DE00-4EFF-A4DE-D39AED2AB4F0`
- **File Requests — Fulfillment Board:**
  `/app/data-explorer/Data?entity=MJ_BizApps_SecureMessaging%3A%20File%20Requests&viewId=4D8F65FE-500D-45E9-A2D4-609159DCB60F`
- **Secure Messages — Activity Timeline:**
  `/app/data-explorer/Data?entity=MJ_BizApps_SecureMessaging%3A%20Secure%20Messages&viewId=80B50243-679F-4C69-B13B-6ADA5CC841B7`

---

## Operational Workflows

### 1. Confidential Thread Triage
Open **Secure Threads — Inbox & Activity Console** to review active and archived client conversations sorted by most recent message (`LastMessageAt`). Expand any thread to inspect its chronological `Secure Messages`, outstanding `File Requests`, uploaded `Message Files`, and issued `Portal Magic Links` without switching screens.

### 2. Document Collection & Deadline Tracking
Use **File Requests — Fulfillment Board** to track client document requests across `Pending`, `Fulfilled`, `Expired`, and `Cancelled` stages ordered by `DueAt`. Switch to Grid mode at any time to filter, export, or audit fulfillment timestamps (`FulfilledAt`).

### 3. Communication Audit Trail
Open **Secure Messages — Activity Timeline** for a day-segmented feed color-coded by `Inbound` vs. `Outbound` traffic. Switch to Grid mode to filter by `Failed` or unread `New` messages, check `IsSecure` and `IsStarred` flags, and expand inline `Attachments`.

---

## Administrator Controls: Hide, Restrict, or Customize

Every built-in view ships with `IsDefault = false` (preserving each entity's default grid) and grants read-only `View` permission to the `UI` role. Entity Permissions, RLS filters, and FLS rules always apply to both the primary view and every Master-Detail tab.

Administrators (`User.Type = 'Owner'`) can manage built-in views directly in MJ Explorer:

1. **Turn Off Globally (Hide):** Open the view in **Data Explorer → Configure View → Properties** and set **`IsShared = false`**. The view disappears immediately for non-owner users without deleting its record or breaking future upgrades.
2. **Restrict to Specific Roles:** Open **Configure View → Sharing** (`MJ: Resource Permissions`), remove the `UI` role grant, and assign `View` access only to designated staff or compliance roles.
3. **Customize Safely (`Save As`):** Click **Save As** on any built-in view to create a team-owned copy with custom filters, columns, or Master-Detail panels that will never be overwritten by future release metadata syncs. Optionally unshare (`IsShared = false`) the original built-in view if you prefer only your customized version to appear.
