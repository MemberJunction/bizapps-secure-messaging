# `@mj-biz-apps/secure-messaging-ng`

Angular client package for **MJ Secure Messaging**, providing the MJ Explorer staff surfaces (Executive Inbox, Client Workspace, Action Panel, PDF Field Placer, and In-Place Artifact Preview Host), the shared conversation UI used by `<mj-secure-messaging>`, and the OpenApp client bootstrap (`LoadSecureMessagingClient`).

## Key Components

| Component / Export | Selector | Purpose |
| --- | --- | --- |
| `SecureMessagingResource` | `mj-secure-messaging-resource` | Registered `BaseResourceComponent` entry point wrapped in `<mj-page-layout>` chrome; coordinates Inbox and Client Workspace views with query-param round-tripping and `NotifyLoadComplete()`. |
| `SecureMessagingExecutiveComponent` | `mj-secure-messaging-executive` | Staff triage inbox, thread conversation viewer, compose modal, and attachment bar built on MJ UI Primitives (`mj-surface`, `mj-stat-tile`, `mj-card`, `mj-row`, `mj-badge`, `mj-icon`) with Markdown-stripped list/thread previews. |
| `SecureMessagingClientWorkspaceComponent` | `mj-secure-messaging-client-workspace` | Contact 360 workspace unifying threads, file requests, signature requests, documents, portal session controls, and audit trail using frameless `mj-surface` regions, `mj-stat-tile` KPIs, `mj-card` panels, and `mj-row` lists. User mode preference persists via `UserInfoEngine.Instance`. |
| `SecureMessagingArtifactPreviewComponent` | `mj-secure-messaging-artifact-preview` | Standalone, theme-native slide-over/modal preview host wrapping `<mj-artifact-viewer-panel>` from `@memberjunction/ng-artifacts`. |
| `SecureMessagingActionPanelComponent` | `mj-secure-messaging-action-panel` | Shared staff action panel for requesting files and sending documents for e-signature wrapped in a frameless `mj-surface` and elevated `mj-card` with `mj-row`, `mj-badge`, and `mj-icon`. |
| `ConversationComponent` | `sm-conversation` | Shared thread conversation surface consuming `SECURE_MESSAGING_DATA_SOURCE`. |
| `SecureMessagingUnreadThreadsWidgetComponent` | `mj-secure-messaging-unread-threads-widget` | Compiled `BaseDashboardPart` widget (`SecureMessagingUnreadThreadsWidget`) surfacing unread thread counts and Markdown-stripped message previews. |
| `SecureMessagingActionQueueWidgetComponent` | `mj-secure-messaging-action-queue-widget` | Compiled `BaseDashboardPart` widget (`SecureMessagingActionQueueWidget`) surfacing pending file requests and e-signature requests with urgency badges. |
| `LoadSecureMessagingWidgets()` | — | Tree-shaking retention helper anchoring both compiled `BaseDashboardPart` widgets in `MJGlobal.Instance.ClassFactory`. |
| `LoadSecureMessagingClient()` | — | OpenApp `startupExport` anchoring `SecureMessagingApplication`, `SecureMessagingResource`, `CLASS_REGISTRATIONS`, compiled dashboard widgets, and all 6 generated `BaseFormComponent` subclasses in `MJGlobal.Instance.ClassFactory`. |

## In-Place Artifact Preview Host (`<mj-secure-messaging-artifact-preview>`)

`SecureMessagingArtifactPreviewComponent` embeds `<mj-artifact-viewer-panel>` from `@memberjunction/ng-artifacts` inside a theme-native right-hand slide-over drawer (with an expand/restore modal toggle) so staff and recipients can inspect attached **MJ Doc** deliverables directly inside a message thread without navigating away or losing scroll position.

### Attachment Routing: `MessageFile.ArtifactID` vs. Non-Artifact Fallback

- **Populated `MessageFile.ArtifactID`**: Clicking an attachment row in `SecureMessagingExecutiveComponent` (or a document row in `SecureMessagingClientWorkspaceComponent`) opens `<mj-secure-messaging-artifact-preview>` in place without leaving the thread. In `ConversationComponent`, clicking an attachment with a populated `artifactId` emits `(artifactPreviewRequested)` when observed by a host.
- **Null or empty `MessageFile.ArtifactID`**: Clicking the attachment falls back cleanly to the existing pre-authenticated file download flow (`downloadAttachment` / `downloadDoc` / `download`).
- **Explicit download action**: Staff can still click the dedicated download icon on any attachment row (or the Download fallback button inside the preview drawer header / unavailable state) to download the raw file bytes directly.

### Inputs & Outputs

| Binding | Type | Default | Description |
| --- | --- | --- | --- |
| `[ArtifactId]` / `[artifactId]` | `string \| null` | `null` | Populated `MessageFile.ArtifactID` to preview; `null`/empty keeps the host closed with zero queries executed. |
| `[Filename]` / `[filename]` | `string` | `''` | Attachment filename shown in the drawer header. |
| `[ContentType]` / `[contentType]` | `string` | `''` | Attachment MIME type shown in the subtitle. |
| `[FileSize]` / `[fileSize]` | `number` | `0` | Attachment byte size formatted in the subtitle. |
| `[CanDownload]` / `[canDownload]` | `boolean` | `false` | Enables the download fallback button in the header and unavailable state. |
| `[VersionNumber]` | `number \| undefined` | `undefined` | Optional specific artifact version number forwarded to `<mj-artifact-viewer-panel>`. |
| `[EnvironmentId]` | `string` | `''` | Optional MJ environment ID forwarded to `<mj-artifact-viewer-panel>`. |
| `[Provider]` | `IMetadataProvider \| null` | `null` | Explicit metadata provider override (`ProviderToUse` falls back to `Metadata.Provider`). |
| `[TriggerElement]` | `HTMLElement \| null` | `null` | Triggering attachment element to restore keyboard focus to upon dismissal. |
| `[SkipAvailabilityCheck]` | `boolean` | `false` | Skips the lightweight `MJ: Artifact Versions` (`ResultType: 'simple'`) availability pre-check when `true`. |
| `(Closed)` / `(closed)` | `EventEmitter<void>` | — | Emitted when dismissed via Escape, backdrop click, close button, or inner viewer `(Closed)`. |
| `(DownloadRequested)` / `(downloadRequested)` | `EventEmitter<void>` | — | Emitted when the user triggers the download fallback from inside the preview host. |

### Accessibility, Lazy Mounting & Stale-Load Safety

- **Zero eager queries**: `<mj-artifact-viewer-panel>` is conditionally mounted via `@if` only while an active `ArtifactId` is open and verified accessible, preventing N+1 queries on threads with many attachments.
- **Stale-load cancellation**: Rapidly switching between attachments or dismissing mid-fetch invalidates older in-flight `MJ: Artifact Versions` checks via a monotonic load token.
- **Theme-native unavailable state**: If an attachment's `ArtifactID` has no accessible version (deleted or RLS-restricted), the host renders a clean theme-native empty/error panel with zero console errors and an optional download fallback.
- **Keyboard accessibility**: Implements `role="dialog"`, `aria-modal="true"`, Escape-to-close dismissal (`document:keydown`), backdrop/close-button dismissal, and keyboard focus restoration to the triggering attachment element on close.

## Pluggable Dashboard Widgets (`BaseDashboardPart`)

`@mj-biz-apps/secure-messaging-ng` exports two standalone compiled Angular dashboard widgets registered with `@RegisterClass(BaseDashboardPart, ...)` from `src/public-api.ts` and retained via `LoadSecureMessagingWidgets()` / `LoadSecureMessagingClient()`.

### Widget Catalog

| ClassFactory Key | Component | Surfaces | Icon | Default Span | Settings (`WidgetHostProps`) |
| --- | --- | --- | --- | --- | --- |
| `SecureMessagingUnreadThreadsWidget` | `SecureMessagingUnreadThreadsWidgetComponent` | `home`, `dashboard`, `desktop-widget` | `fa-solid fa-envelope-open-text` | `6 x 2` (`md`) | `maxThreads` (`1..25`, default `5`), `showOnlyUnread` (default `true`) |
| `SecureMessagingActionQueueWidget` | `SecureMessagingActionQueueWidgetComponent` | `home`, `dashboard`, `mobile`, `tray` | `fa-solid fa-shield-halved` | `6 x 2` (`md`) | `maxItems` (`1..25`, default `6`), `filterKind` (`all` \| `file-request` \| `signature-request`) |

### Architecture & Compliance Guarantees

- **Discovery Metadata**: Both widgets expose `static readonly WidgetDiscoveryMetadata` (`kind: 'compiled-angular'`, `sourceApp: 'Secure Messaging'`, `classRegistrationKey` equal to the registered `BaseDashboardPart` key, `supportedSurfaces`, `Properties`, and `SettingsSchema`).
- **UI Primitives & Tokens**: Both templates compose `@memberjunction/ui-primitives-core/angular` primitives (`<mj-card>`, `<mj-stat-tile>`, `<mj-metric>`, `<mj-badge>`, `<mj-row>`, `<mj-icon>`) exclusively beneath a frameless `<mj-surface Level="bare" [Frameless]="true" Padding="none">` root, using semantic `--mj-*` CSS tokens with zero decorative borders or raw color literals.
- **Batched Multi-Provider Data Loading**: Both widgets query via `RunView.FromMetadataProvider(this.ProviderToUse).RunViews([...])` with `ResultType: 'simple'`, explicit `Fields` projections, `CanRead` entity permission checks, and `UserInfoEngine.Instance` / `WidgetHostProps.onSaveUserSettings` preference persistence (zero `localStorage`).

## MJ UI Primitives Adoption (`@memberjunction/ui-primitives-core`)

`packages/Angular/package.json` declares `@memberjunction/ui-primitives-core` (`^6.3.0-edge.1`) and `@memberjunction/ng-dashboard-viewer` (`^6.3.0-edge.1`) in `peerDependencies` and `devDependencies` alongside caret-pinned `@angular/*` packages (`^21.2.22` / `^21.2.14`). `SecureMessagingModule` imports the standalone Angular primitives from `@memberjunction/ui-primitives-core/angular`:

- **Frameless Page & Hero/KPI Wrappers (`mj-surface`)**: Outer containers in `SecureMessagingExecutiveComponent` (`.sm-exec-surface`, `.exec-kpi-surface`), `SecureMessagingClientWorkspaceComponent` (`.ws-page-surface`, `.ws-hero-surface`, `.ws-kpi-surface`), and `SecureMessagingActionPanelComponent` (`.action-panel-surface`) use `<mj-surface Level="bare" [Frameless]="true" Padding="none">` so no unintended outer borders, fills, or layout shifts are introduced.
- **Cards & KPIs (`mj-card`, `mj-stat-tile`)**: Content panels, workspace contact header, attachment bar, compose dialog, and action panel card use `<mj-card>` (`mjCardHeader`, `mjCardBody`, `mjCardFooter`); interactive executive triage KPIs (`Unread`, `Review`, `Files`) and 5 workspace KPIs use `<mj-stat-tile>`.
- **Semantic Lists & Badges (`mj-row`, `mj-badge`)**: Navigation items, thread rows, workspace thread/request/document/signature/audit rows, and picked-document rows use `<mj-row>` with `mjRowLeading`, `mjRowContent`, and `mjRowTrailing` slots (`[Interactive]="false"` when a row embeds interactive action buttons to maintain WCAG 4.1.2 compliance) paired with `<mj-badge>` status pills.
- **Iconography & Plain-Text Previews (`mj-icon`, FA6 Free Solid)**: Status and notice glyphs use `<mj-icon>` built-in SVGs (`check`, `info`, `alert-triangle`) and Font Awesome 6 Free Solid (`fa-solid`) classes only — zero FA Pro or non-solid classes. `stripMarkdown`, `stripMarkdownPreservingLines`, and `stripMarkdownPreview` strip raw Markdown headings, bold/italic markers, code ticks, and links from triage cards, subject previews, and workspace summaries.

## Design Tokens (`--mj-*`)

All Angular component styles in `packages/Angular/src/lib/` use semantic MemberJunction CSS custom properties exclusively (`--mj-bg-surface`, `--mj-bg-surface-card`, `--mj-bg-surface-sunken`, `--mj-bg-overlay`, `--mj-text-primary`, `--mj-text-secondary`, `--mj-text-muted`, `--mj-border-default`, `--mj-border-subtle`, `--mj-brand-primary`, `--mj-brand-on-primary`, `--mj-status-*`, `--mj-shadow-*`, `--mj-focus-ring`) so both light and dark themes render cleanly with zero hardcoded `#hex`, `rgb()`, `rgba()`, or `hsl()` color literals.

## Build & Test

```bash
# Build @mj-biz-apps/secure-messaging-ng (with ngc)
pnpm --filter @mj-biz-apps/secure-messaging-ng build

# Run Vitest unit & design-token/OpenApp parity tests
pnpm --filter @mj-biz-apps/secure-messaging-ng test
```
