---
"@mj-biz-apps/secure-messaging-entities": minor
---

Add three Layer 2 built-in Data Explorer views (`metadata/user-views/.builtin-views.json`) with paired `UI`-role `MJ: Resource Permissions` (`metadata/resource-permissions/.builtin-views-permissions.json`) and domain documentation (`docs/BUILT_IN_VIEWS.md`):

- **Secure Threads — Inbox & Activity Console** (`Grid` Master-Detail expanding active threads into `Secure Messages`, `File Requests`, `Message Files`, and `Portal Magic Links`)
- **File Requests — Fulfillment Board** (`Kanban` grouped by `Status` ordered by `DueAt` with audit Grid fallback)
- **Secure Messages — Activity Timeline** (`Timeline` feed segmented by day and colored by `Direction` with inline `Message Files` Master-Detail Grid)
