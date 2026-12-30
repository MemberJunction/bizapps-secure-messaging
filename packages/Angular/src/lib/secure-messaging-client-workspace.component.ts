import {
  Component,
  OnInit,
  Inject,
  Optional,
  Input,
  Output,
  EventEmitter,
  ChangeDetectorRef,
  ElementRef,
  QueryList,
  ViewChildren,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { CompositeKey, IMetadataProvider, Metadata, RunView, RunViewParams } from '@memberjunction/core';
import { UserInfoEngine } from '@memberjunction/core-entities';
import { GraphQLDataProvider, GraphQLFileStorageClient, GraphQLActionClient } from '@memberjunction/graphql-dataprovider';
import { ActionResult, ActionParam } from '@memberjunction/actions-base';
import {
  mjBizAppsSecureMessagingPortalSessionEntity,
  mjBizAppsSecureMessagingFileRequestEntity,
  SecureMessagingEngineBase,
} from '@mj-biz-apps/secure-messaging-entities';
import { OpenThreadRequest, WorkspaceActionRequest } from './secure-messaging.contracts';

/* ─────────────────────────── Interfaces ─────────────────────────── */

interface PersonSummaryRow {
  ID: string;
  DisplayName: string | null;
  FirstName: string | null;
  LastName: string | null;
  Email: string | null;
  Title: string | null;
  Phone: string | null;
}

interface PortalSessionRow {
  ID: string;
  Status: SessionInfo['status'];
  TokenHash: string | null;
  ExpiresAt: string | null;
  LastAccessedAt: string | null;
}

interface SecureThreadIdRow {
  ID: string;
}

interface WorkspaceMessageRow {
  ID: string;
  ThreadID: string;
  Subject: string | null;
  Status: string | null;
  ReceivedAt: string | null;
}

interface WorkspaceFileRequestRow {
  ID: string;
  Title: string | null;
  Status: string | null;
  DueAt: string | null;
  __mj_CreatedAt: string | null;
}

interface WorkspaceSignatureRequestRow {
  ID: string;
  Name: string | null;
  Status: string | null;
  ExternalEnvelopeID: string | null;
  __mj_CreatedAt: string | null;
}

interface WorkspaceMessageFileRow {
  ID: string;
  Filename: string | null;
  ContentType: string | null;
  Size: number | null;
  ArtifactID: string | null;
  FileID: string | null;
  __mj_CreatedAt: string | null;
}

interface WorkspaceAuditRow {
  ID: string;
  Type: string | null;
  ChangesDescription: string | null;
  Entity: string | null;
  User: string | null;
  ChangedAt: string | null;
}

interface WorkspaceFileLookupRow {
  ID: string;
  Name: string;
  ProviderID: string;
  ProviderKey: string | null;
}

interface ThreadRow {
  threadId: string;
  title: string;
  sub: string;
  time: string;
  badge?: { cls: string; label: string };
}

interface RequestRow {
  id: string;
  title: string;
  sub: string;
  time: string;
  kind: 'file' | 'signature';
  status: string;
  badge: { cls: string; label: string };
}

interface DocRow {
  id: string;
  filename: string;
  contentType: string;
  size: number;
  sub: string;
  artifactId: string | null;
  fileId: string | null;
  iconClass: string;
}

interface SessionInfo {
  id: string | null;
  status: 'Active' | 'Expired' | 'Revoked' | 'None';
  tokenMasked: string;
  expiresLabel: string;
  lastAccessLabel: string;
}

interface AuditEvent {
  kind: 'ok' | 'info' | 'ai' | 'warn' | 'sign';
  icon: string;
  title: string;
  desc: string;
  time: string;
}

type WorkspaceMode = 'basic' | 'advanced';
type WorkspaceTab = 'overview' | 'threads' | 'requests' | 'docs' | 'audit';

/* The advanced-only tabs — hidden in the basic (default) view. */
const ADVANCED_TABS: WorkspaceTab[] = ['overview', 'requests', 'docs', 'audit'];
const ADV_PREF_KEY = 'sm.workspace.advanced';

/**
 * Client Workspace (client-360) — a staff-side surface unifying one contact's threads,
 * requests, signatures, documents, session state, and audit trail.
 *
 * Progressive disclosure: the **basic** view (default) is intentionally minimal — the
 * client header, the three actions, and the conversation list. **Advanced mode** (a
 * per-user-sticky toggle) reveals the stats, Overview, Requests & Signatures, Documents,
 * Session & Security, Compliance, and the Audit Trail. The preference is persisted per
 * user via `UserInfoEngine.Instance`.
 *
 * Sibling to {@link SecureMessagingExecutiveComponent}; the inbox can navigate into this
 * per-contact. Data is read live from the owned `MJ_BizApps_SecureMessaging:` entities,
 * the core `MJ: Signature Requests`, and `MJ: Record Changes` for the audit timeline.
 */
@Component({
  standalone: false,
  selector: 'mj-secure-messaging-client-workspace',
  template: `
<div class="ws" [attr.data-mode]="mode">
  <div class="ws-inner">
  <mj-surface class="ws-page-surface" Level="bare" [Frameless]="true" Padding="none">

    <!-- CLIENT HEADER -->
    <mj-surface class="ws-hero-surface" Level="bare" [Frameless]="true" Padding="none">
      <mj-card class="client-head" Level="elevated" Elevation="sm" Padding="lg" Gap="none">
        <div class="client-head-row">
          <button class="ch-back" type="button" (click)="back()" title="Back to inbox" aria-label="Back to inbox">
            <i class="fa-solid fa-arrow-left" aria-hidden="true"></i>
          </button>
          <div class="avatar">{{ initials }}</div>
          <div class="ch-id">
            <div class="ch-name">{{ contactName || 'Contact' }}</div>
            <div class="ch-meta">
              @if (contactTitle) { <span><i class="fa-solid fa-briefcase" aria-hidden="true"></i> {{ contactTitle }}</span> }
              @if (contactEmail) { <span><i class="fa-solid fa-envelope" aria-hidden="true"></i> {{ contactEmail }}</span> }
              @if (contactPhone) { <span><i class="fa-solid fa-phone" aria-hidden="true"></i> {{ contactPhone }}</span> }
            </div>
          </div>
          <div class="ch-actions">
            <div class="adv-toggle" (click)="toggleMode()" title="Show session, compliance & audit detail">
              <span class="sw"></span> Advanced
            </div>
            <mj-badge class="ch-session" [Tone]="sessionBadgeTone" Variant="subtle" Size="sm" Pill [Dot]="session.status === 'Active'">
              {{ sessionPillLabel }}
            </mj-badge>
            <button class="btn btn-primary btn-sm" type="button" (click)="act('message')"><i class="fa-solid fa-pen-to-square" aria-hidden="true"></i> Message</button>
            <button class="btn btn-secondary btn-sm" type="button" (click)="act('request')"><i class="fa-solid fa-folder-plus" aria-hidden="true"></i> Request files</button>
            <button class="btn btn-secondary btn-sm" type="button" (click)="act('signature')"><i class="fa-solid fa-file-signature" aria-hidden="true"></i> Send for signature</button>
          </div>
        </div>
      </mj-card>
    </mj-surface>

    <!-- Shared action panel (Request files / Send for signature) -->
    @if (actionPanel && activeThreadId) {
      <mj-secure-messaging-action-panel
        [mode]="actionPanel"
        [threadId]="activeThreadId"
        [contactEmail]="contactEmail"
        [contactName]="contactName"
        [Provider]="Provider"
        (done)="onActionDone()"
        (cancel)="closeActionPanel()">
      </mj-secure-messaging-action-panel>
    }

    <!-- STATS (advanced only) -->
    <mj-surface class="ws-kpi-surface adv" Level="bare" [Frameless]="true" Padding="none" aria-label="Workspace statistics">
      <div class="stats">
        <mj-stat-tile class="stat accent" Label="Open threads" [Value]="stats.openThreads" IconName="activity" IconTone="info" Size="sm" Level="elevated" Elevation="sm" />
        <mj-stat-tile class="stat warn" Label="Pending requests" [Value]="stats.pendingRequests" IconName="alert-triangle" [IconTone]="stats.pendingRequests > 0 ? 'warning' : 'neutral'" [Tone]="stats.pendingRequests > 0 ? 'warning' : 'neutral'" Size="sm" Level="elevated" Elevation="sm" />
        <mj-stat-tile class="stat violet" Label="Awaiting signature" [Value]="stats.awaitingSignature" IconName="chart-line" IconTone="info" Size="sm" Level="elevated" Elevation="sm" />
        <mj-stat-tile class="stat" Label="Files shared" [Value]="stats.filesShared" IconName="check" IconTone="success" Size="sm" Level="elevated" Elevation="sm" />
        <mj-stat-tile class="stat" Label="Last access" [Value]="session.lastAccessLabel" IconName="info" IconTone="neutral" Size="sm" Level="elevated" Elevation="sm" />
      </div>
    </mj-surface>

    <!-- TABS (Overview/Requests/Documents/Audit are advanced; basic shows only Conversations) -->
    <div class="ws-tabs">
      <div class="ws-tab adv" [class.active]="tab === 'overview'" (click)="setTab('overview')"><i class="fa-solid fa-layer-group" aria-hidden="true"></i> Overview</div>
      <div class="ws-tab" [class.active]="tab === 'threads'" (click)="setTab('threads')"><i class="fa-solid fa-comments" aria-hidden="true"></i> Conversations <mj-badge Tone="neutral" Variant="subtle" Size="xs" Pill>{{ threads.length }}</mj-badge></div>
      <div class="ws-tab adv" [class.active]="tab === 'requests'" (click)="setTab('requests')"><i class="fa-solid fa-list-check" aria-hidden="true"></i> Requests &amp; Signatures <mj-badge Tone="neutral" Variant="subtle" Size="xs" Pill>{{ requests.length }}</mj-badge></div>
      <div class="ws-tab adv" [class.active]="tab === 'docs'" (click)="setTab('docs')"><i class="fa-solid fa-folder" aria-hidden="true"></i> Documents <mj-badge Tone="neutral" Variant="subtle" Size="xs" Pill>{{ docs.length }}</mj-badge></div>
      <div class="ws-tab adv" [class.active]="tab === 'audit'" (click)="setTab('audit')"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i> Audit Trail</div>
    </div>

    <!-- OVERVIEW (advanced) -->
    <div class="pane" [class.active]="tab === 'overview'">
      <div class="grid">
        <div>
          <mj-card class="panel" Level="elevated" Elevation="sm" Padding="none" Gap="none">
            <div class="panel-head"><i class="fa-solid fa-comments accent-i" aria-hidden="true"></i><h3>Recent conversations</h3><button class="btn btn-ghost btn-sm" type="button" (click)="setTab('threads')">View all</button></div>
            <div class="panel-body">
              @for (t of threads.slice(0, 4); track t.threadId) {
                <mj-row class="row" Density="md" [Interactive]="true" (AfterSelect)="openThread(t)">
                  <span mjRowLeading class="ic ic-msg" aria-hidden="true"><i class="fa-solid fa-message"></i></span>
                  <span mjRowContent class="row-main"><div class="row-title">{{ t.title }}</div><div class="row-sub">{{ t.sub }}</div></span>
                  <span mjRowTrailing class="row-right">@if (t.badge) { <mj-badge [Tone]="badgeTone(t.badge.cls)" Variant="subtle" Size="xs" Pill>{{ t.badge.label }}</mj-badge> }<span class="row-time">{{ t.time }}</span></span>
                </mj-row>
              }
              @if (threads.length === 0 && !loading) { <div class="empty">No conversations yet.</div> }
            </div>
          </mj-card>
          <mj-card class="panel" Level="elevated" Elevation="sm" Padding="none" Gap="none">
            <div class="panel-head"><i class="fa-solid fa-list-check warn-i" aria-hidden="true"></i><h3>Open requests &amp; signatures</h3><button class="btn btn-ghost btn-sm" type="button" (click)="setTab('requests')">View all</button></div>
            <div class="panel-body">
              @for (r of openRequests().slice(0, 4); track r.id) {
                <mj-row class="row" Density="md" [Interactive]="false">
                  <span mjRowLeading class="ic" [ngClass]="r.kind === 'signature' ? 'ic-sign' : 'ic-file'" aria-hidden="true"><i class="fa-solid" [ngClass]="r.kind === 'signature' ? 'fa-file-signature' : 'fa-folder-plus'"></i></span>
                  <span mjRowContent class="row-main"><div class="row-title">{{ r.title }}</div><div class="row-sub">{{ r.sub }}</div></span>
                  <span mjRowTrailing class="row-right"><mj-badge [Tone]="badgeTone(r.badge.cls)" Variant="subtle" Size="xs" Pill>{{ r.badge.label }}</mj-badge><span class="row-time">{{ r.time }}</span></span>
                </mj-row>
              }
              @if (openRequests().length === 0 && !loading) { <div class="empty">Nothing outstanding.</div> }
            </div>
          </mj-card>
        </div>
        <div class="adv">
          <mj-card class="panel" Level="elevated" Elevation="sm" Padding="none" Gap="none">
            <div class="panel-head"><i class="fa-solid fa-key accent-i" aria-hidden="true"></i><h3>Session &amp; security</h3></div>
            <div class="sec-item"><span class="k">Status</span><span class="v" [ngClass]="sessionTextClass"><i class="fa-solid" [ngClass]="sessionIcon" aria-hidden="true"></i> {{ session.status }}</span></div>
            <div class="sec-item"><span class="k">Token</span><span class="v"><span class="sec-key">{{ session.tokenMasked }}</span></span></div>
            <div class="sec-item"><span class="k">Auth method</span><span class="v">Magic link (passwordless)</span></div>
            <div class="sec-item"><span class="k">Expires</span><span class="v">{{ session.expiresLabel }}</span></div>
            <div class="sec-item"><span class="k">Last access</span><span class="v">{{ session.lastAccessLabel }}</span></div>
            <div class="sec-actions">
              <button class="btn btn-secondary btn-sm" type="button" [disabled]="!session.id || sessionBusy" (click)="sendNewLink()"><i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i> Send new link</button>
              <button class="btn btn-sm btn-danger" type="button" [disabled]="!session.id || session.status === 'Revoked' || sessionBusy" (click)="revoke()"><i class="fa-solid fa-ban" aria-hidden="true"></i> Revoke</button>
            </div>
            @if (newLink) {
              <div class="sec-link-row">
                <input class="sec-link" type="text" [value]="newLink" readonly (focus)="selectInputText($event)">
                <button class="btn btn-secondary btn-sm" type="button" (click)="copyNewLink()"><i class="fa-solid fa-copy" aria-hidden="true"></i> Copy</button>
              </div>
              <p class="sec-link-hint">Send this single-use link to the contact. It re-activates their secure session.</p>
            }
          </mj-card>
          <mj-card class="panel" Level="elevated" Elevation="sm" Padding="none" Gap="none">
            <div class="panel-head"><i class="fa-solid fa-certificate ok-i" aria-hidden="true"></i><h3>Compliance</h3></div>
            <div class="compliance">
              <mj-badge Tone="success" Variant="subtle" Size="sm" Pill Icon="check">AES-256 at rest</mj-badge>
              <mj-badge Tone="success" Variant="subtle" Size="sm" Pill Icon="check">SOC 2 Type II</mj-badge>
              <mj-badge Tone="success" Variant="subtle" Size="sm" Pill Icon="check">HIPAA</mj-badge>
              <mj-badge Tone="success" Variant="subtle" Size="sm" Pill Icon="check">GDPR</mj-badge>
              <mj-badge Tone="success" Variant="subtle" Size="sm" Pill Icon="check">Full audit</mj-badge>
            </div>
          </mj-card>
        </div>
      </div>
    </div>

    <!-- CONVERSATIONS (basic + advanced) -->
    <div class="pane" [class.active]="tab === 'threads'">
      <mj-card class="panel" Level="elevated" Elevation="sm" Padding="none" Gap="none">
        <div class="panel-head"><i class="fa-solid fa-comments accent-i" aria-hidden="true"></i><h3>All conversations</h3><button class="btn btn-primary btn-sm" type="button" (click)="act('message')"><i class="fa-solid fa-plus" aria-hidden="true"></i> New</button></div>
        <div class="panel-body">
          @for (t of threads; track t.threadId) {
            <mj-row class="row" Density="md" [Interactive]="true" (AfterSelect)="openThread(t)">
              <span mjRowLeading class="ic ic-msg" aria-hidden="true"><i class="fa-solid fa-message"></i></span>
              <span mjRowContent class="row-main"><div class="row-title">{{ t.title }}</div><div class="row-sub">{{ t.sub }}</div></span>
              <span mjRowTrailing class="row-right">@if (t.badge) { <mj-badge [Tone]="badgeTone(t.badge.cls)" Variant="subtle" Size="xs" Pill>{{ t.badge.label }}</mj-badge> }<span class="row-time">{{ t.time }}</span><i class="fa-solid fa-chevron-right chev" aria-hidden="true"></i></span>
            </mj-row>
          }
          @if (threads.length === 0 && !loading) { <div class="empty">No conversations yet.</div> }
          @if (loading) { <div class="empty">Loading…</div> }
        </div>
      </mj-card>
    </div>

    <!-- REQUESTS & SIGNATURES (advanced) -->
    <div class="pane" [class.active]="tab === 'requests'">
      <mj-card class="panel" Level="elevated" Elevation="sm" Padding="none" Gap="none">
        <div class="panel-head"><i class="fa-solid fa-list-check warn-i" aria-hidden="true"></i><h3>Requests &amp; signatures</h3></div>
        <div class="panel-body">
          @for (r of requests; track r.id) {
            <mj-row class="row" Density="md" [Interactive]="false">
              <span mjRowLeading class="ic" [ngClass]="r.kind === 'signature' ? 'ic-sign' : 'ic-file'" aria-hidden="true"><i class="fa-solid" [ngClass]="r.kind === 'signature' ? 'fa-file-signature' : 'fa-folder-plus'"></i></span>
              <span mjRowContent class="row-main"><div class="row-title">{{ r.title }}</div><div class="row-sub">{{ r.sub }}</div></span>
              <span mjRowTrailing class="row-right">
                <mj-badge [Tone]="badgeTone(r.badge.cls)" Variant="subtle" Size="xs" Pill>{{ r.badge.label }}</mj-badge>
                <span class="row-time">{{ r.time }}</span>
                @if (r.kind === 'file' && r.status === 'Pending') {
                  <button class="btn btn-sm btn-danger" type="button" [disabled]="cancellingId === r.id" (click)="cancelRequest(r)" title="Cancel this request">
                    <i class="fa-solid" [ngClass]="cancellingId === r.id ? 'fa-spinner fa-spin' : 'fa-ban'" aria-hidden="true"></i>
                  </button>
                }
              </span>
            </mj-row>
          }
          @if (requests.length === 0 && !loading) { <div class="empty">No requests or signatures.</div> }
        </div>
      </mj-card>
    </div>

    <!-- DOCUMENTS (advanced) -->
    <div class="pane" [class.active]="tab === 'docs'">
      <mj-card class="panel" Level="elevated" Elevation="sm" Padding="none" Gap="none">
        <div class="panel-head"><i class="fa-solid fa-folder accent-i" aria-hidden="true"></i><h3>All documents</h3></div>
        <div class="panel-body">
          @for (d of docs; track d.id) {
            <mj-row
              #docRow
              class="row"
              Density="md"
              [Interactive]="true"
              [attr.data-doc-id]="d.id"
              (AfterSelect)="openDoc(d, resolveDocRowElement(d.id))">
              <span mjRowLeading class="ic" [ngClass]="d.iconClass" aria-hidden="true"><i class="fa-solid" [ngClass]="docIcon(d)"></i></span>
              <span mjRowContent class="row-main">
                <div class="row-title">
                  {{ d.filename }}
                  @if (d.artifactId) {
                    <mj-badge Tone="info" Variant="subtle" Size="xs" Pill>MJ Doc</mj-badge>
                  }
                </div>
                <div class="row-sub">{{ d.sub }}</div>
              </span>
              <span mjRowTrailing class="row-right">
                @if (d.artifactId) {
                  <i class="fa-solid fa-eye chev" title="Preview in place" aria-hidden="true"></i>
                } @else {
                  <i class="fa-solid fa-download chev" title="Download" aria-hidden="true"></i>
                }
              </span>
            </mj-row>
          }
          @if (docs.length === 0 && !loading) { <div class="empty">No documents shared yet.</div> }
        </div>
      </mj-card>
    </div>

    <!-- AUDIT TRAIL (advanced) -->
    <div class="pane" [class.active]="tab === 'audit'">
      <mj-card class="panel" Level="elevated" Elevation="sm" Padding="none" Gap="none">
        <div class="panel-head"><i class="fa-solid fa-shield-halved ok-i" aria-hidden="true"></i><h3>Complete chain of custody</h3></div>
        <div class="audit-note"><mj-icon Name="info" Size="sm" Tone="info" [Decorative]="true" /><span>Every delivery, access, message, and document action is timestamped via MJ Record Changes — immutable and exportable for regulators.</span></div>
        <div class="timeline">
          @for (a of audit; track $index) {
            <div class="tl-item">
              <div class="tl-dot" [ngClass]="a.kind"><i class="fa-solid" [ngClass]="a.icon" aria-hidden="true"></i></div>
              <div class="tl-title">{{ a.title }}</div>
              <div class="tl-desc">{{ a.desc }}</div>
              <div class="tl-time">{{ a.time }}</div>
            </div>
          }
          @if (audit.length === 0 && !loading) { <div class="empty">No recorded activity yet.</div> }
        </div>
      </mj-card>
    </div>

  </mj-surface>
  </div>

  <mj-secure-messaging-artifact-preview
    [ArtifactId]="previewDoc?.artifactId ?? null"
    [Filename]="previewDoc?.filename ?? ''"
    [ContentType]="previewDoc?.contentType ?? ''"
    [FileSize]="previewDoc?.size ?? 0"
    [CanDownload]="!!previewDoc?.fileId"
    [TriggerElement]="previewTriggerElement"
    [Provider]="Provider"
    (DownloadRequested)="onPreviewDownloadRequested()"
    (Closed)="closeDocPreview()">
  </mj-secure-messaging-artifact-preview>

  <div class="toast" [class.show]="toastShown"><mj-icon Name="check" Size="sm" Tone="success" [Decorative]="true" /><span>{{ toastMsg }}</span></div>
</div>
`,
  styles: [`
:host { display:block; height:100%; font-family:Inter,-apple-system,system-ui,sans-serif; color:var(--mj-text-primary); }
.ws { height:100%; overflow-y:auto; padding:22px 26px 40px; box-sizing:border-box; background:var(--mj-bg-page); }
.ws-inner { max-width:1240px; margin:0 auto; }
.ws-page-surface, .ws-hero-surface, .ws-kpi-surface { display:block; }

.avatar { width:64px; height:64px; border-radius:50%; background:var(--mj-status-warning); color:var(--mj-text-inverse); display:flex; align-items:center; justify-content:center; font-size:22px; font-weight:700; flex-shrink:0; }
.client-head { --mj-card-radius:16px; }
.client-head-row { display:flex; align-items:center; gap:20px; flex-wrap:wrap; }
.ch-back { flex-shrink:0; width:36px; height:36px; border-radius:50%; border:1px solid var(--mj-border-default); background:var(--mj-bg-surface); color:var(--mj-text-secondary); cursor:pointer; display:flex; align-items:center; justify-content:center; font-size:15px; }
.ch-back:hover { background:var(--mj-bg-surface-hover); color:var(--mj-text-primary); }
.ch-id { min-width:0; }
.ch-name { font-size:22px; font-weight:800; letter-spacing:-.01em; overflow-wrap:anywhere; }
.ch-meta { display:flex; align-items:center; gap:16px; margin-top:6px; font-size:13px; color:var(--mj-text-muted); flex-wrap:wrap; }
.ch-meta span { display:inline-flex; align-items:center; gap:6px; min-width:0; overflow-wrap:anywhere; }
.ch-actions { margin-left:auto; display:flex; gap:8px; flex-wrap:wrap; justify-content:flex-end; align-items:center; }

/* Advanced toggle */
.adv-toggle { display:inline-flex; align-items:center; gap:8px; font-size:12px; font-weight:600; color:var(--mj-text-muted); cursor:pointer; user-select:none; padding:6px 11px; border:1px solid var(--mj-border-default); border-radius:999px; background:var(--mj-bg-surface); transition:all .15s; }
.adv-toggle:hover { color:var(--mj-text-primary); border-color:var(--mj-border-strong); }
.adv-toggle .sw { position:relative; width:30px; height:17px; border-radius:999px; background:var(--mj-border-strong); transition:background .15s; flex-shrink:0; }
.adv-toggle .sw::after { content:''; position:absolute; top:2px; left:2px; width:13px; height:13px; border-radius:50%; background:var(--mj-bg-surface); box-shadow:var(--mj-shadow-sm); transition:transform .15s; }
.ws[data-mode="advanced"] .adv-toggle { color:var(--mj-brand-primary); border-color:var(--mj-brand-primary); background:color-mix(in srgb, var(--mj-brand-primary) 12%, var(--mj-bg-surface)); }
.ws[data-mode="advanced"] .adv-toggle .sw { background:var(--mj-brand-primary); }
.ws[data-mode="advanced"] .adv-toggle .sw::after { transform:translateX(13px); }

/* Hide advanced-only surfaces in basic mode */
.ws:not([data-mode="advanced"]) .adv { display:none !important; }
.ws:not([data-mode="advanced"]) .grid { grid-template-columns:1fr; }

/* Stats */
.stats { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:14px; margin-top:16px; }
.stat { min-width:0; }
.stat.accent { --mj-metric-text:var(--mj-brand-primary); }
.stat.warn { --mj-metric-text:var(--mj-status-warning-text); }
.stat.violet { --mj-metric-text:var(--mj-brand-tertiary, var(--mj-brand-primary)); }

/* Tabs */
.ws-tabs { display:flex; gap:2px; margin-top:22px; border-bottom:1px solid var(--mj-border-default); overflow-x:auto; max-width:100%; -webkit-overflow-scrolling:touch; scrollbar-width:thin; scroll-snap-type:inline proximity; }
.ws-tab { flex:none; white-space:nowrap; scroll-snap-align:start; padding:11px 18px; font-size:13.5px; font-weight:600; color:var(--mj-text-muted); cursor:pointer; border-bottom:2px solid transparent; display:flex; align-items:center; gap:8px; }
.ws-tab:hover { color:var(--mj-text-primary); }
.ws-tab.active { color:var(--mj-brand-primary); border-bottom-color:var(--mj-brand-primary); }

.grid { display:grid; grid-template-columns:minmax(0,1.7fr) minmax(0,1fr); gap:20px; margin-top:20px; align-items:start; }
.grid > * { min-width:0; }
.pane { display:none; } .pane.active { display:block; }
.panel { margin-bottom:20px; overflow:hidden; }
.panel-head { display:flex; align-items:center; gap:10px; padding:14px 18px; border-bottom:1px solid var(--mj-border-default); }
.panel-head h3 { margin:0; font-size:14px; font-weight:700; }
.panel-head .btn { margin-left:auto; }
.accent-i { color:var(--mj-brand-primary); } .warn-i { color:var(--mj-status-warning-text); } .ok-i { color:var(--mj-status-success); }
.panel-body { padding:6px 0; }
.empty { padding:18px; font-size:13px; color:var(--mj-text-disabled); text-align:center; }

.row {
  --mj-row-padding-block:13px;
  --mj-row-padding-inline:18px;
  --mj-row-gap:14px;
  --mj-row-radius:0px;
  border-bottom:1px solid var(--mj-border-subtle);
}
.row:last-child { border-bottom:none; }
.row .ic { width:36px; height:36px; border-radius:8px; display:flex; align-items:center; justify-content:center; font-size:14px; flex-shrink:0; }
.ic-msg { background:var(--mj-status-info-bg); color:var(--mj-status-info-text); } .ic-file { background:var(--mj-status-info-bg); color:var(--mj-brand-primary); } .ic-sign { background:var(--mj-status-warning-bg); color:var(--mj-status-warning-text); }
.ic-pdf { background:var(--mj-status-error-bg); color:var(--mj-status-error-text); } .ic-xls { background:var(--mj-status-success-bg); color:var(--mj-status-success-text); } .ic-img { background:color-mix(in srgb, var(--mj-brand-tertiary) 12%, var(--mj-bg-surface)); color:var(--mj-brand-tertiary); } .ic-word { background:var(--mj-status-info-bg); color:var(--mj-status-info-text); } .ic-generic { background:var(--mj-bg-surface-sunken); color:var(--mj-text-muted); }
.row-main { min-width:0; flex:1; }
.row-title { font-size:13.5px; font-weight:600; display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.row-sub { font-size:12px; color:var(--mj-text-muted); margin-top:2px; }
.row-right { margin-left:auto; display:flex; align-items:center; gap:12px; flex-shrink:0; }
.row-time { font-size:11px; color:var(--mj-text-disabled); }
.chev { color:var(--mj-text-disabled); font-size:11px; }

/* Session & security */
.sec-item { display:flex; align-items:center; flex-wrap:wrap; gap:6px 12px; padding:12px 18px; border-bottom:1px solid var(--mj-border-subtle); font-size:13px; }
.sec-item:last-of-type { border-bottom:none; }
.sec-item .k { color:var(--mj-text-muted); }
.sec-item .v { margin-left:auto; font-weight:600; color:var(--mj-text-primary); display:flex; align-items:center; gap:6px; min-width:0; overflow-wrap:anywhere; }
.sec-item .v.ok { color:var(--mj-status-success-text); } .sec-item .v.bad { color:var(--mj-status-error-text); } .sec-item .v.warn { color:var(--mj-status-warning-text); }
.sec-key { font-family:ui-monospace,Consolas,monospace; font-size:11px; background:var(--mj-bg-surface-sunken); padding:2px 7px; border-radius:4px; color:var(--mj-text-secondary); }
.sec-actions { display:flex; flex-wrap:wrap; gap:8px; padding:14px 18px; }
.btn-danger { background:var(--mj-status-error-bg); color:var(--mj-status-error-text); border:1px solid var(--mj-status-error-border); }
.sec-link-row { display:flex; gap:8px; padding:0 18px 6px; }
.sec-link { flex:1; min-width:0; font-family:monospace; font-size:12px; padding:7px 10px; border:1px solid var(--mj-border-default); border-radius:6px; background:var(--mj-bg-surface-sunken); color:var(--mj-text-primary); }
.sec-link-hint { margin:0; padding:0 18px 14px; font-size:11px; color:var(--mj-text-muted); }

.compliance { display:flex; flex-wrap:wrap; gap:8px; padding:14px 18px; }

/* Audit timeline */
.audit-note { display:flex; align-items:center; gap:8px; padding:12px 18px; font-size:12px; color:var(--mj-text-muted); border-bottom:1px solid var(--mj-border-subtle); }
.timeline { position:relative; padding:14px 18px 14px 44px; }
.timeline::before { content:''; position:absolute; left:27px; top:18px; bottom:18px; width:2px; background:var(--mj-border-default); }
.tl-item { position:relative; padding-bottom:20px; }
.tl-item:last-child { padding-bottom:0; }
.tl-dot { position:absolute; left:-26px; top:0; width:20px; height:20px; border-radius:50%; background:var(--mj-bg-surface); border:2px solid var(--mj-border-strong); display:flex; align-items:center; justify-content:center; font-size:9px; color:var(--mj-text-muted); }
.tl-dot.ok{border-color:var(--mj-status-success);color:var(--mj-status-success)} .tl-dot.info{border-color:var(--mj-status-info);color:var(--mj-status-info)} .tl-dot.ai{border-color:var(--mj-brand-primary);color:var(--mj-brand-primary)} .tl-dot.warn{border-color:var(--mj-status-warning);color:var(--mj-status-warning)} .tl-dot.sign{border-color:var(--mj-brand-tertiary);color:var(--mj-brand-tertiary)}
.tl-title { font-size:13px; font-weight:600; }
.tl-desc { font-size:12px; color:var(--mj-text-muted); margin-top:2px; }
.tl-time { font-size:11px; color:var(--mj-text-disabled); margin-top:3px; }

/* Buttons */
.btn { display:inline-flex; align-items:center; gap:6px; font-family:inherit; font-weight:600; border-radius:8px; cursor:pointer; border:1px solid transparent; transition:all .15s; }
.btn-sm { font-size:12.5px; padding:7px 12px; }
.btn-primary { background:var(--mj-brand-primary); color:var(--mj-brand-on-primary); } .btn-primary:hover { background:var(--mj-brand-primary-hover); }
.btn-secondary { background:var(--mj-bg-surface); color:var(--mj-text-primary); border-color:var(--mj-border-default); } .btn-secondary:hover { border-color:var(--mj-border-strong); }
.btn-ghost { background:transparent; color:var(--mj-brand-primary); }
.btn:disabled { opacity:.5; cursor:not-allowed; }

.toast { position:fixed; bottom:22px; left:22px; max-width:calc(100vw - 32px); box-sizing:border-box; background:var(--mj-text-primary); color:var(--mj-text-inverse); padding:11px 16px; border-radius:10px; font-size:13px; display:flex; align-items:center; gap:9px; opacity:0; transform:translateY(8px); pointer-events:none; transition:all .2s; z-index:50; }
.toast.show { opacity:1; transform:translateY(0); }

@media (max-width:1080px){ .stats{ grid-template-columns:repeat(2,minmax(0,1fr)); } .grid{ grid-template-columns:minmax(0,1fr); } }
@media (max-width:640px){
  .ws { padding:12px 12px 32px; }
  .client-head { --mj-card-padding:var(--mj-space-4); }
  .client-head-row { gap:12px; }
  .avatar { width:48px; height:48px; font-size:18px; }
  .ch-id { flex:1 1 180px; }
  .ch-name { font-size:18px; }
  .ch-meta { gap:6px 12px; font-size:12px; }
  .ch-actions { margin-left:0; width:100%; justify-content:flex-start; }
  .stats { grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; }
  .ws-tabs { margin-top:16px; }
  .ws-tab { padding:10px 12px; font-size:13px; }
  .panel-head { padding:12px 14px; flex-wrap:wrap; }
  .row { --mj-row-padding-block:10px; --mj-row-padding-inline:12px; --mj-row-gap:10px; flex-wrap:wrap; align-items:flex-start; }
  .row-main { flex:1 1 180px; }
  .row-right { margin-left:46px; gap:8px; flex-wrap:wrap; }
  .sec-item { padding:10px 14px; }
  .sec-actions { padding:12px 14px; }
  .sec-link-row { padding:0 14px 6px; }
  .sec-link-hint { padding:0 14px 12px; }
  .compliance { padding:12px 14px; }
  .audit-note { padding:10px 14px; }
  .timeline { padding:12px 14px 12px 38px; }
  .timeline::before { left:21px; }
  .toast { left:16px; right:16px; bottom:16px; }
}
`]
})
export class SecureMessagingClientWorkspaceComponent implements OnInit {
  /** The contact (MJ_BizApps_Common: People.ID) this workspace is scoped to. */
  @Input() contactId = '';
  private _contactName = '';
  /** Avatar initials, precomputed in the contactName setter so the template binds a stable
   * value (avoids NG0100 when contactName resolves async from '' → a real name). */
  initials = '?';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  @Input()
  set contactName(value: string) {
    this._contactName = value || '';
    this.initials = this.computeInitials(this._contactName);
  }
  get contactName(): string { return this._contactName; }
  @Input() contactEmail = '';
  @Input() contactTitle = '';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  @Input() contactPhone = '';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  /** Embeddability knobs (defaults preserve standalone behavior). */
  @Input() initialMode: 'basic' | 'advanced' | null = null;   // overrides the persisted preference; case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  @Input() suppressToasts = false;                            // host owns user feedback; case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  @Input() persistModePreference = true;                      // disable persisted UserInfoEngine preference when embedded multiple times; case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  /** Optional metadata provider override for multi-provider Angular hosts. */
  @Input() Provider: IMetadataProvider | null = null;

  /** Base URL where the contact-facing widget is hosted; magic links are built as `${this}/?ml=<token>`. */
  @Input() PortalBaseUrl = '';

  /** Active metadata provider (explicit `@Input() Provider` or default global provider). */
  public get ProviderToUse(): IMetadataProvider {
    return this.Provider ?? Metadata.Provider;
  }

  /** The most recently issued magic link (surfaced for staff to copy/send). Empty when none. */
  newLink = '';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  /** Host-coordination events (consumed by SecureMessagingResource in standalone, or an external host). */
  @Output() openThreadRequested = new EventEmitter<OpenThreadRequest>();  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  @Output() actionRequested = new EventEmitter<WorkspaceActionRequest>();  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  @Output() actionCompleted = new EventEmitter<WorkspaceActionRequest>();  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  @Output() modeChanged = new EventEmitter<'basic' | 'advanced'>();  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  @Output() closeRequested = new EventEmitter<void>();  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  mode: WorkspaceMode = 'basic';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  tab: WorkspaceTab = 'threads';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  loading = true;  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  threads: ThreadRow[] = [];  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  requests: RequestRow[] = [];  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  /** ID of the file request currently being cancelled (drives the button spinner). */
  cancellingId: string | null = null;  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  docs: DocRow[] = [];  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  audit: AuditEvent[] = [];  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  session: SessionInfo = { id: null, status: 'None', tokenMasked: '—', expiresLabel: '—', lastAccessLabel: '—' };  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  sessionBusy = false;  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  /** Open mode for the shared action panel (Request files / Send for signature); null = closed. */
  actionPanel: 'request' | 'signature' | null = null;  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  /** Active MJ Doc being previewed in-place from the Documents tab. */
  previewDoc: DocRow | null = null;  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  previewTriggerElement: HTMLElement | null = null;  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  stats = { openThreads: 0, pendingRequests: 0, awaitingSignature: 0, filesShared: 0 };  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  toastMsg = '';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  toastShown = false;  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  private toastTimer: ReturnType<typeof setTimeout> | undefined;

  /** Thread IDs belonging to this contact's portal sessions. */
  private threadIds: string[] = [];
  /** Portal session IDs belonging to this contact (captured in Wave 1 to avoid redundant audit queries). */
  private sessionIds: string[] = [];

  @ViewChildren('docRow', { read: ElementRef })
  private docRowRefs?: QueryList<ElementRef<HTMLElement>>;

  constructor(
    @Inject(ChangeDetectorRef) private cdr: ChangeDetectorRef,
    @Optional() @Inject(DOCUMENT) private doc: Document | null = null,
  ) {}

  async ngOnInit(): Promise<void> {
    // initialMode (host override) wins over the persisted preference.
    const advanced = this.initialMode != null ? this.initialMode === 'advanced' : this.readSavedAdvanced();
    this.applyMode(advanced);
    await this.loadAll();
    // loadAll() is async (outside the initial CD pass) — re-render so the populated
    // contact header, threads, requests, and session render without a user interaction.
    this.cdr.detectChanges();
  }

  /* ───────── Advanced mode (per-user sticky) ───────── */

  /** Per-contact key so multiple embedded instances don't fight over one global preference. */
  private get modePrefKey(): string {
    return this.contactId ? `${ADV_PREF_KEY}.${this.contactId}` : ADV_PREF_KEY;
  }
  private readSavedAdvanced(): boolean {
    if (!this.persistModePreference) return false;
    try {
      return UserInfoEngine.Instance.GetSetting(this.modePrefKey) === '1';
    } catch {
      return false;
    }
  }
  private applyMode(advanced: boolean): void {
    this.mode = advanced ? 'advanced' : 'basic';
    if (!advanced && ADVANCED_TABS.includes(this.tab)) {
      this.tab = 'threads';
    } else if (advanced && this.tab === 'threads') {
      // Entering advanced lands on the richer Overview by default.
      this.tab = 'overview';
    }
  }
  toggleMode(): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    const advanced = this.mode !== 'advanced';
    if (this.persistModePreference) {
      try {
        void UserInfoEngine.Instance.SetSetting(this.modePrefKey, advanced ? '1' : '0', this.ProviderToUse?.CurrentUser);
      } catch {
        /* ignore when UserInfoEngine is not initialized */
      }
    }
    this.applyMode(advanced);
    this.modeChanged.emit(advanced ? 'advanced' : 'basic');
    this.toast(advanced ? 'Advanced mode on — session, compliance & audit shown' : 'Back to the basic view');
  }
  setTab(t: WorkspaceTab): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    if (this.mode !== 'advanced' && ADVANCED_TABS.includes(t)) return; // guard hidden tabs
    this.tab = t;
    this.cdr.markForCheck();
  }

  /** Return to the Executive Inbox (the host/coordinator clears the contact context). */
  back(): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    this.closeRequested.emit();
  }

  /* ───────── Data loading ───────── */

  private async loadAll(): Promise<void> {
    this.loading = true;
    try {
      // Wave 1: batch contact profile + portal sessions + contact threads in ONE RunViews round-trip.
      await this.loadContactAndSessions();
      // Wave 2: batch all dependent reads (messages, file requests, documents, signature requests,
      // and session audit trail) in ONE RunViews round-trip using the IDs gathered in Wave 1.
      await this.loadWorkspaceDetailsBatch();
      this.computeStats();
    } catch (e) {
      console.error('Client workspace load failed', e);
      this.toast('Some workspace data could not be loaded.');
    } finally {
      this.loading = false;
    }
  }

  /** The thread the shared action panel targets — the contact's newest thread (v2: sessions are
   *  per-contact, so the action panel is scoped to a thread, not the session). */
  get activeThreadId(): string | null {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    return this.threadIds[0] ?? null;
  }

  /**
   * Wave 1: loads the contact's Person profile, Portal Sessions, and Secure Threads in a single
   * batched `rv.RunViews([...])` call with explicit `Fields` projections.
   */
  private async loadContactAndSessions(): Promise<void> {
    if (!this.contactId) return;
    const escapedContactId = this.esc(this.contactId);
    const rv = RunView.FromMetadataProvider(this.ProviderToUse);
    const [personRes, sessRes, threadRes] = await rv.RunViews([
      {
        EntityName: 'MJ_BizApps_Common: People',
        ExtraFilter: `ID = '${escapedContactId}'`,
        Fields: ['ID', 'DisplayName', 'FirstName', 'LastName', 'Email', 'Title', 'Phone'],
        MaxRows: 1,
        ResultType: 'simple',
      },
      {
        EntityName: 'MJ_BizApps_SecureMessaging: Portal Sessions',
        ExtraFilter: `ContactID = '${escapedContactId}'`,
        Fields: ['ID', 'Status', 'TokenHash', 'ExpiresAt', 'LastAccessedAt'],
        OrderBy: 'LastAccessedAt DESC',
        ResultType: 'simple',
      },
      {
        EntityName: 'MJ_BizApps_SecureMessaging: Secure Threads',
        ExtraFilter: `ContactID = '${escapedContactId}' AND IsDeleted = 0`,
        Fields: ['ID'],
        OrderBy: 'LastMessageAt DESC',
        ResultType: 'simple',
      },
    ]);

    if (personRes?.Success && personRes.Results?.length) {
      const person = (personRes.Results as PersonSummaryRow[])[0];
      this.contactName = this.contactName || person.DisplayName || [person.FirstName, person.LastName].filter(Boolean).join(' ').trim();
      this.contactEmail = this.contactEmail || (person.Email ?? '');
      this.contactTitle = this.contactTitle || (person.Title ?? '');
      this.contactPhone = this.contactPhone || (person.Phone ?? '');
    }

    if (threadRes?.Success && threadRes.Results) {
      const trows = threadRes.Results as SecureThreadIdRow[];
      this.threadIds = [...new Set(trows.map(r => String(r.ID)).filter(Boolean))];
    } else {
      this.threadIds = [];
    }

    if (sessRes?.Success && sessRes.Results) {
      const srows = sessRes.Results as PortalSessionRow[];
      this.sessionIds = [...new Set(srows.map(r => String(r.ID)).filter(Boolean))];
      const newest = srows[0];
      if (newest) {
        const status = newest.Status || 'None';
        this.session = {
          id: String(newest.ID),
          status,
          tokenMasked: this.maskToken(newest.TokenHash),
          expiresLabel: this.relativeFuture(newest.ExpiresAt) + ' (sliding)',
          lastAccessLabel: this.relativePast(newest.LastAccessedAt),
        };
      }
    } else {
      this.sessionIds = [];
    }
  }

  /**
   * Wave 2: collapses messages, file requests, documents, signature requests, and session audit
   * history into ONE batched `rv.RunViews([...])` call with explicit `Fields` projections.
   */
  private async loadWorkspaceDetailsBatch(): Promise<void> {
    const views: RunViewParams[] = [];
    let messagesIdx = -1;
    let fileReqIdx = -1;
    let docsIdx = -1;
    let sigReqIdx = -1;
    let auditIdx = -1;

    if (this.threadIds.length > 0) {
      const inThreads = this.inList(this.threadIds);

      messagesIdx = views.length;
      views.push({
        EntityName: 'MJ_BizApps_SecureMessaging: Secure Messages',
        ExtraFilter: `ThreadID IN (${inThreads})`,
        Fields: ['ID', 'ThreadID', 'Subject', 'Status', 'ReceivedAt'],
        OrderBy: 'ReceivedAt DESC',
        ResultType: 'simple',
      });

      fileReqIdx = views.length;
      views.push({
        EntityName: 'MJ_BizApps_SecureMessaging: File Requests',
        ExtraFilter: `ThreadID IN (${inThreads})`,
        Fields: ['ID', 'Title', 'Status', 'DueAt', '__mj_CreatedAt'],
        OrderBy: '__mj_CreatedAt DESC',
        ResultType: 'simple',
      });

      docsIdx = views.length;
      views.push({
        EntityName: 'MJ_BizApps_SecureMessaging: Message Files',
        ExtraFilter: `ThreadID IN (${inThreads})`,
        Fields: ['ID', 'Filename', 'ContentType', 'Size', 'ArtifactID', 'FileID', '__mj_CreatedAt'],
        OrderBy: '__mj_CreatedAt DESC',
        ResultType: 'simple',
      });

      const threadsEntityId = this.entityIdOf('MJ_BizApps_SecureMessaging: Secure Threads');
      if (threadsEntityId) {
        sigReqIdx = views.length;
        views.push({
          EntityName: 'MJ: Signature Requests',
          ExtraFilter: `EntityID = '${this.esc(threadsEntityId)}' AND RecordID IN (${inThreads})`,
          Fields: ['ID', 'Name', 'Status', 'ExternalEnvelopeID', '__mj_CreatedAt'],
          OrderBy: '__mj_CreatedAt DESC',
          ResultType: 'simple',
        });
      }
    }

    const sessionEntityId = this.entityIdOf('MJ_BizApps_SecureMessaging: Portal Sessions');
    if (sessionEntityId && this.sessionIds.length > 0) {
      auditIdx = views.length;
      views.push({
        EntityName: 'MJ: Record Changes',
        ExtraFilter: `EntityID = '${this.esc(sessionEntityId)}' AND RecordID IN (${this.inList(this.sessionIds)})`,
        Fields: ['ID', 'Type', 'ChangesDescription', 'Entity', 'User', 'ChangedAt'],
        OrderBy: 'ChangedAt DESC',
        MaxRows: 50,
        ResultType: 'simple',
      });
    }

    if (views.length === 0) return;

    const rv = RunView.FromMetadataProvider(this.ProviderToUse);
    const results = await rv.RunViews(views);

    if (messagesIdx >= 0 && results[messagesIdx]?.Success) {
      this.applyThreadMessages(results[messagesIdx].Results as WorkspaceMessageRow[]);
    }

    const fileRows: RequestRow[] = fileReqIdx >= 0 && results[fileReqIdx]?.Success
      ? this.mapFileRequestRows(results[fileReqIdx].Results as WorkspaceFileRequestRow[])
      : [];
    const sigRows: RequestRow[] = sigReqIdx >= 0 && results[sigReqIdx]?.Success
      ? this.mapSignatureRequestRows(results[sigReqIdx].Results as WorkspaceSignatureRequestRow[])
      : [];
    if (fileReqIdx >= 0 || sigReqIdx >= 0) {
      this.requests = [...fileRows, ...sigRows];
    }

    if (docsIdx >= 0 && results[docsIdx]?.Success) {
      this.applyDocumentRows(results[docsIdx].Results as WorkspaceMessageFileRow[]);
    }

    if (auditIdx >= 0 && results[auditIdx]?.Success) {
      this.applyAuditRows(results[auditIdx].Results as WorkspaceAuditRow[]);
    }
  }

  private applyThreadMessages(rows: WorkspaceMessageRow[]): void {
    const byThread = new Map<string, WorkspaceMessageRow[]>();
    for (const m of rows) {
      const tid = String(m.ThreadID);
      (byThread.get(tid) ?? byThread.set(tid, []).get(tid)!).push(m);
    }
    this.threads = [...byThread.entries()].map(([tid, msgs]) => {
      const latest = msgs[0];
      const count = msgs.length;
      const status = String(latest.Status || 'New');
      return {
        threadId: tid,
        title: this.stripMarkdown(latest.Subject || 'Conversation'),
        sub: `${count} message${count === 1 ? '' : 's'} · ${status.toLowerCase()}`,
        time: this.shortDate(latest.ReceivedAt),
        badge: this.threadBadge(status),
      };
    });
  }

  private mapFileRequestRows(rows: WorkspaceFileRequestRow[]): RequestRow[] {
    return rows.map(r => ({
      id: String(r.ID),
      title: this.stripMarkdown(String(r.Title || 'File request')),
      sub: 'File request' + (r.DueAt ? ` · due ${this.shortDate(r.DueAt)}` : ''),
      time: this.shortDate(r.__mj_CreatedAt),
      kind: 'file' as const,
      status: String(r.Status || 'Pending'),
      badge: this.fileRequestBadge(String(r.Status || 'Pending')),
    }));
  }

  private mapSignatureRequestRows(rows: WorkspaceSignatureRequestRow[]): RequestRow[] {
    return rows.map(r => ({
      id: String(r.ID),
      title: this.stripMarkdown(String(r.Name || 'Signature request')),
      sub: 'Signature' + (r.ExternalEnvelopeID ? ' · envelope sent' : ''),
      time: this.shortDate(r.__mj_CreatedAt),
      kind: 'signature' as const,
      status: String(r.Status || 'Draft'),
      badge: this.signatureBadge(String(r.Status || 'Draft')),
    }));
  }

  private applyDocumentRows(rows: WorkspaceMessageFileRow[]): void {
    this.docs = rows.map(r => {
      const filename = String(r.Filename || 'document');
      const contentType = String(r.ContentType || '');
      const size = r.Size ? Number(r.Size) : 0;
      return {
        id: String(r.ID),
        filename,
        contentType,
        size,
        sub: `${this.formatSize(size)} · ${this.shortDate(r.__mj_CreatedAt)}`,
        artifactId: r.ArtifactID ? String(r.ArtifactID) : null,
        fileId: r.FileID ? String(r.FileID) : null,
        iconClass: this.docIconClass(filename, contentType),
      };
    });
  }

  private applyAuditRows(rows: WorkspaceAuditRow[]): void {
    this.audit = rows.map(r => {
      const type = String(r.Type || 'Update');
      return {
        kind: type === 'Create' ? 'ok' : type === 'Delete' ? 'warn' : 'info',
        icon: type === 'Create' ? 'fa-circle-plus' : type === 'Delete' ? 'fa-trash' : 'fa-pen',
        title: r.ChangesDescription || `${type} · session`,
        desc: `${r.Entity || 'Portal Session'} · by ${r.User || 'system'}`,
        time: this.fullDateTime(r.ChangedAt),
      };
    });
  }

  private async loadRequestsAndSignatures(): Promise<void> {
    if (this.threadIds.length === 0) return;
    const inThreads = this.inList(this.threadIds);
    const entityId = this.entityIdOf('MJ_BizApps_SecureMessaging: Secure Threads');

    const views: RunViewParams[] = [
      {
        EntityName: 'MJ_BizApps_SecureMessaging: File Requests',
        ExtraFilter: `ThreadID IN (${inThreads})`,
        Fields: ['ID', 'Title', 'Status', 'DueAt', '__mj_CreatedAt'],
        OrderBy: '__mj_CreatedAt DESC',
        ResultType: 'simple',
      },
    ];
    if (entityId) {
      views.push({
        EntityName: 'MJ: Signature Requests',
        ExtraFilter: `EntityID = '${this.esc(entityId)}' AND RecordID IN (${inThreads})`,
        Fields: ['ID', 'Name', 'Status', 'ExternalEnvelopeID', '__mj_CreatedAt'],
        OrderBy: '__mj_CreatedAt DESC',
        ResultType: 'simple',
      });
    }

    const rv = RunView.FromMetadataProvider(this.ProviderToUse);
    const [fRes, sRes] = await rv.RunViews(views);

    const fileRows: RequestRow[] = fRes?.Success
      ? this.mapFileRequestRows(fRes.Results as WorkspaceFileRequestRow[])
      : [];
    const sigRows: RequestRow[] = sRes?.Success
      ? this.mapSignatureRequestRows(sRes.Results as WorkspaceSignatureRequestRow[])
      : [];

    this.requests = [...fileRows, ...sigRows];
  }

  /**
   * Staff close-out of a Pending file request (PRD §7). Sets Status = Cancelled via the entity
   * layer — the request then drops out of the contact's action strip and collapses to history.
   */
  async cancelRequest(r: RequestRow): Promise<void> {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    if (r.kind !== 'file' || r.status !== 'Pending' || this.cancellingId) return;
    if (!confirm(`Cancel the request "${r.title}"? The contact will no longer be asked for it.`)) return;
    this.cancellingId = r.id;
    this.cdr.detectChanges();
    try {
      const fr = await this.ProviderToUse.GetEntityObject<mjBizAppsSecureMessagingFileRequestEntity>('MJ_BizApps_SecureMessaging: File Requests');
      const loaded = await fr.InnerLoad(CompositeKey.FromID(r.id));
      if (!loaded) {
        this.toast('Could not load the request to cancel.');
        return;
      }
      fr.Status = 'Cancelled';
      if (await fr.Save()) {
        await this.loadRequestsAndSignatures();
        this.computeStats();
        this.toast('Request cancelled.');
      } else {
        this.toast(fr.LatestResult?.CompleteMessage || 'Could not cancel the request.');
      }
    } catch (e) {
      console.error('cancelRequest failed', e);
      this.toast('Could not cancel the request.');
    } finally {
      this.cancellingId = null;
      this.cdr.detectChanges();
    }
  }

  /** Build the audit timeline from MJ: Record Changes across this contact's portal sessions. */
  private async loadAudit(): Promise<void> {
    const sessionEntityId = this.entityIdOf('MJ_BizApps_SecureMessaging: Portal Sessions');
    if (!sessionEntityId || this.sessionIds.length === 0) return;

    const rv = RunView.FromMetadataProvider(this.ProviderToUse);
    const res = await rv.RunView<WorkspaceAuditRow>({
      EntityName: 'MJ: Record Changes',
      ExtraFilter: `EntityID = '${this.esc(sessionEntityId)}' AND RecordID IN (${this.inList(this.sessionIds)})`,
      Fields: ['ID', 'Type', 'ChangesDescription', 'Entity', 'User', 'ChangedAt'],
      OrderBy: 'ChangedAt DESC',
      MaxRows: 50,
      ResultType: 'simple',
    });
    if (!res.Success) return;
    this.applyAuditRows(res.Results);
  }

  private computeStats(): void {
    this.stats = {
      openThreads: this.threads.length,
      pendingRequests: this.requests.filter(r => r.kind === 'file' && r.badge.cls === 'badge-pending').length,
      awaitingSignature: this.requests.filter(r => r.kind === 'signature' && r.badge.cls === 'badge-sent').length,
      filesShared: this.docs.length,
    };
  }

  /* ───────── Session actions ───────── */

  async sendNewLink(): Promise<void> {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    if (!this.session.id) return;
    this.sessionBusy = true;
    try {
      // Issue a fresh single-use magic link via the server-side 'Issue Portal Magic Link'
      // Action. Token generation + hashing happen server-side (PortalAuthService); the staff
      // client never mints or stores a raw token. The Action returns the raw token as an
      // output param for out-of-band delivery to the contact.
      const actionId = await this.resolveActionId('Issue Portal Magic Link');
      if (!actionId) { this.toast('The magic-link action is not registered'); return; }

      const client = new GraphQLActionClient(this.ProviderToUse as GraphQLDataProvider);
      const result = await client.RunAction(actionId, [
        { Name: 'SessionID', Value: this.session.id, Type: 'Input' },
      ]);

      if (result?.Success) {
        // Output params come back on result.Result (numeric-keyed), NOT result.Params.
        const token = this.extractOutputParams(result).find(p => p.Name === 'MagicLinkToken')?.Value as string | undefined;
        this.newLink = token ? `${this.portalBaseUrl()}/?ml=${encodeURIComponent(token)}` : '';
        this.toast(this.newLink ? 'New magic link issued — copy it to the contact' : 'Magic link issued');
        await this.loadAudit();
      } else {
        this.toast(result?.Message || 'Could not issue a magic link');
      }
    } catch (e) {
      console.error('sendNewLink failed', e);
      this.toast('Could not issue a magic link');
    } finally {
      this.sessionBusy = false;
      this.cdr.detectChanges();
    }
  }

  /** Resolve an Action's ID by name via SecureMessagingEngineBase's cached action lookup. */
  private async resolveActionId(name: string): Promise<string | null> {
    return SecureMessagingEngineBase.Instance.ResolveActionId(name, undefined, this.ProviderToUse);
  }

  async revoke(): Promise<void> {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    if (!this.session.id || this.session.status === 'Revoked') return;
    if (!confirm('Revoke this contact’s secure session? They will need a new magic link to return.')) return;
    this.sessionBusy = true;
    try {
      const s = await this.ProviderToUse.GetEntityObject<mjBizAppsSecureMessagingPortalSessionEntity>('MJ_BizApps_SecureMessaging: Portal Sessions');
      const loaded = await s.Load(this.session.id);
      if (!loaded) { this.toast('Session not found'); return; }
      s.Status = 'Revoked';
      if (await s.Save()) {
        this.session = { ...this.session, status: 'Revoked' };
        this.toast('Session revoked — token invalidated');
        await this.loadAudit();
      } else {
        this.toast(s.LatestResult?.CompleteMessage || 'Could not revoke the session');
      }
    } catch (e) {
      console.error('revoke failed', e);
      this.toast('Could not revoke the session');
    } finally {
      this.sessionBusy = false;
      this.cdr.detectChanges();
    }
  }

  /** Copy the most recently issued magic link to the clipboard. */
  copyNewLink(): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    if (this.newLink && navigator.clipboard) {
      void navigator.clipboard.writeText(this.newLink);
      this.toast('Magic link copied');
    }
  }

  /**
   * Base URL of the contact-facing WIDGET (a separate app, served at its own origin root — NOT a
   * sub-path of the staff app). Magic links are built as `${base}/?ml=<token>`. Resolution order:
   *   1. PortalBaseUrl @Input (host wires it explicitly), else
   *   2. window.__SECURE_MESSAGING_PORTAL_URL__ global (host config, no code change), else
   *   3. dev default — the widget dev server on :4400.
   * Trailing slashes are trimmed so the link never doubles `//`.
   */
  selectInputText(event: FocusEvent): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      target.select();
    }
  }

  private portalBaseUrl(): string {
    const base = this.PortalBaseUrl || window.__SECURE_MESSAGING_PORTAL_URL__ || 'http://localhost:4400';
    return base.replace(/\/+$/, '');
  }

  /**
   * Action output params are returned on result.Result as a numeric-keyed object (not result.Params).
   * Normalize to ActionParam[]. (Same helper as the executive component.)
   */
  private extractOutputParams(result: ActionResult): ActionParam[] {
    const raw: unknown = result.Result;
    if (Array.isArray(raw)) return raw as ActionParam[];
    if (raw && typeof raw === 'object') {
      const keys = Object.keys(raw as object);
      if (keys.length > 0 && keys.every(k => /^\d+$/.test(k))) {
        const obj = raw as Record<string, ActionParam>;
        return keys.sort((a, b) => +a - +b).map(k => obj[k]);
      }
    }
    return [];
  }

  /* ───────── Documents ───────── */

  /** Resolves the native `<mj-row>` element for a document row to support keyboard focus restoration. */
  resolveDocRowElement(docId: string): HTMLElement | null {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    const match = this.docRowRefs?.find(
      (ref) => ref.nativeElement.getAttribute('data-doc-id') === docId,
    );
    if (match) {
      return match.nativeElement;
    }
    const active = this.doc?.activeElement;
    if (active instanceof HTMLElement && active !== this.doc?.body) {
      return active;
    }
    return null;
  }

  openDoc(d: DocRow, trigger?: Event | HTMLElement | null): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    const artifactId = d.artifactId?.trim() || null;
    if (artifactId) {
      let triggerEl: HTMLElement | null = null;
      if (trigger instanceof HTMLElement) {
        triggerEl = trigger;
      } else if (trigger?.currentTarget instanceof HTMLElement) {
        triggerEl = trigger.currentTarget;
      } else {
        triggerEl = this.resolveDocRowElement(d.id);
      }
      this.previewTriggerElement = triggerEl;
      this.previewDoc = { ...d, artifactId };
      this.cdr.detectChanges();
      return;
    }
    void this.downloadDoc(d);
  }

  closeDocPreview(): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    if (!this.previewDoc) return;
    const trigger = this.previewTriggerElement;
    this.previewDoc = null;
    this.previewTriggerElement = null;
    this.cdr.detectChanges();
    const active = this.doc?.activeElement;
    if (trigger && trigger.isConnected && typeof trigger.focus === 'function' && active !== trigger) {
      trigger.focus();
    }
  }

  onPreviewDownloadRequested(): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    if (this.previewDoc) {
      void this.downloadDoc(this.previewDoc);
    }
  }

  async downloadDoc(d: DocRow): Promise<void> {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    if (!d.fileId) { this.toast('No stored file for this document'); return; }
    try {
      const rv = RunView.FromMetadataProvider(this.ProviderToUse);
      const [fileRes] = await Promise.all([
        rv.RunView<WorkspaceFileLookupRow>({
          EntityName: 'MJ: Files',
          ExtraFilter: `ID = '${this.esc(d.fileId)}'`,
          Fields: ['ID', 'Name', 'ProviderID', 'ProviderKey'],
          MaxRows: 1,
          ResultType: 'simple',
        }),
        SecureMessagingEngineBase.Instance.Config(false, undefined, this.ProviderToUse),
      ]);
      const file = fileRes.Success ? fileRes.Results?.[0] : undefined;
      if (!file) { this.toast('File record not found'); return; }
      const providerKey = file.ProviderKey || file.Name;

      // Resolve storage account from SecureMessagingEngineBase cache (CacheLocal: false).
      const account = SecureMessagingEngineBase.Instance.FindStorageAccountByProviderId(file.ProviderID);
      if (!account) { this.toast('No storage account configured'); return; }

      const client = new GraphQLFileStorageClient(this.ProviderToUse as GraphQLDataProvider);
      const url = await client.CreatePreAuthDownloadUrl(String(account.ID), providerKey);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (e) {
      console.error('downloadDoc failed', e);
      this.toast('Could not generate a download link');
    }
  }

  openThread(t: ThreadRow): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    // Hand the thread to the host (coordinator or external) to open in a conversation view.
    if (this.openThreadRequested.observed) {
      this.openThreadRequested.emit({ threadId: t.threadId, contactId: this.contactId, title: t.title });
    } else {
      this.toast(`Opening: ${t.title}`);
    }
  }

  act(kind: 'message' | 'request' | 'signature'): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    // Notify the host of the intent (lets it observe/override; harmless if unobserved).
    this.actionRequested.emit({ kind, contactId: this.contactId, threadId: this.activeThreadId });

    if (kind === 'message') {
      // Compose is a separate surface (Phase 2) — not part of the request/signature panel.
      this.toast('Opening compose…');
      return;
    }
    if (!this.activeThreadId) {
      this.toast('No active conversation thread to act on.');
      return;
    }
    this.actionPanel = kind; // 'request' | 'signature' — opens the shared action panel
  }

  /** Called when the shared action panel completes; refresh requests so the new row shows. */
  onActionDone(): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    const kind = this.actionPanel; // 'request' | 'signature'
    this.actionPanel = null;
    // Reload the affected data, then recompute stats + re-render so the Requests &
    // Signatures tab and the stat cards reflect the new record without a navigation.
    void (async () => {
      await this.loadRequestsAndSignatures();
      this.computeStats();
      this.cdr.detectChanges();
    })();
    if (kind) this.actionCompleted.emit({ kind, contactId: this.contactId, threadId: this.activeThreadId });
    this.toast('Done.');
  }

  closeActionPanel(): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    this.actionPanel = null;
  }

  /* ───────── Presentation helpers ───────── */

  get sessionPillClass(): string {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    return this.session.status === 'Revoked' ? 'revoked' : this.session.status === 'Expired' ? 'expired' : '';
  }
  get sessionBadgeTone(): string {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    switch (this.session.status) {
      case 'Active': return 'success';
      case 'Revoked': return 'error';
      case 'Expired': return 'warning';
      default: return 'neutral';
    }
  }
  get sessionPillLabel(): string {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    switch (this.session.status) {
      case 'Active': return 'Secure session active';
      case 'Revoked': return 'Session revoked';
      case 'Expired': return 'Session expired';
      default: return 'No active session';
    }
  }
  get sessionIcon(): string {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    return this.session.status === 'Active' ? 'fa-circle-check' : this.session.status === 'Revoked' ? 'fa-ban' : 'fa-clock';
  }
  get sessionTextClass(): string {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    return this.session.status === 'Active' ? 'ok' : this.session.status === 'Revoked' ? 'bad' : 'warn';
  }

  badgeTone(cls: string): string {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    switch (cls) {
      case 'badge-done':
      case 'badge-replied':
        return 'success';
      case 'badge-review':
      case 'badge-pending':
      case 'badge-sent':
        return 'warning';
      case 'badge-delivered':
        return 'info';
      default:
        return 'neutral';
    }
  }

  private stripMarkdown(raw: string): string {
    return (raw || '')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/^\s{0,3}#{1,6}\s+/gm, '')
      .replace(/^\s{0,3}>\s?/gm, '')
      .replace(/(\*\*|__)(.*?)\1/g, '$2')
      .replace(/(\*|_)(.*?)\1/g, '$2')
      .replace(/\s+/g, ' ')
      .trim();
  }

  openRequests(): RequestRow[] {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    return this.requests.filter(r => r.badge.cls !== 'badge-done' && r.badge.cls !== 'badge-cancelled');
  }

  docIcon(d: DocRow): string {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    if (d.iconClass === 'ic-pdf') return 'fa-file-pdf';
    if (d.iconClass === 'ic-xls') return 'fa-file-excel';
    if (d.iconClass === 'ic-img') return 'fa-file-image';
    if (d.iconClass === 'ic-word') return 'fa-file-word';
    return 'fa-file';
  }

  private threadBadge(status: string): ThreadRow['badge'] {
    switch (status) {
      case 'Replied': case 'Sent': return { cls: 'badge-replied', label: 'Replied' };
      case 'Read': return { cls: 'badge-delivered', label: 'Delivered' };
      case 'New': return { cls: 'badge-review', label: 'Needs Review' };
      default: return { cls: 'badge-delivered', label: status };
    }
  }
  private fileRequestBadge(status: string): RequestRow['badge'] {
    switch (status) {
      case 'Fulfilled': return { cls: 'badge-done', label: 'Fulfilled' };
      case 'Cancelled': return { cls: 'badge-cancelled', label: 'Cancelled' };
      case 'Expired': return { cls: 'badge-cancelled', label: 'Expired' };
      default: return { cls: 'badge-pending', label: 'Pending' };
    }
  }
  private signatureBadge(status: string): RequestRow['badge'] {
    switch (status) {
      case 'Signed': case 'Completed': return { cls: 'badge-done', label: 'Signed' };
      case 'Declined': return { cls: 'badge-cancelled', label: 'Declined' };
      case 'Voided': return { cls: 'badge-cancelled', label: 'Cancelled' };
      case 'Draft': return { cls: 'badge-pending', label: 'Draft' };
      default: return { cls: 'badge-sent', label: 'Awaiting sig' };
    }
  }

  private docIconClass(filename: string, contentType: string): string {
    const ext = (filename.split('.').pop() || '').toLowerCase();
    if (ext === 'pdf' || contentType.includes('pdf')) return 'ic-pdf';
    if (['xls', 'xlsx', 'csv'].includes(ext) || contentType.includes('sheet')) return 'ic-xls';
    if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext) || contentType.startsWith('image/')) return 'ic-img';
    if (['doc', 'docx'].includes(ext) || contentType.includes('word')) return 'ic-word';
    return 'ic-generic';
  }

  private computeInitials(name: string): string {
    const parts = (name || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
  }

  private maskToken(hash: string | null): string {
    if (!hash) return 'sm_•••••••';
    return 'sm_••••••' + hash.slice(-4);
  }

  private esc(s: string): string { return (s || '').replace(/'/g, "''"); }
  private inList(ids: string[]): string { return ids.map(id => `'${this.esc(id)}'`).join(', ') || "''"; }

  /** Resolve the MJ Entity ID for an entity name via the active metadata provider. */
  private entityIdOf(name: string): string {
    const e = this.ProviderToUse.Entities.find(x => x.Name === name);
    return e ? e.ID : '';
  }

  /* ───────── Date formatting ───────── */

  private shortDate(iso: string | null): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }
  private fullDateTime(iso: string | null): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  }
  private relativeFuture(iso: string | null): string {
    if (!iso) return '—';
    const ms = new Date(iso).getTime() - Date.now();
    if (isNaN(ms)) return '—';
    if (ms <= 0) return 'expired';
    const days = Math.round(ms / 86400000);
    if (days >= 1) return `in ${days} day${days === 1 ? '' : 's'}`;
    const hrs = Math.round(ms / 3600000);
    return `in ${hrs} hour${hrs === 1 ? '' : 's'}`;
  }
  private relativePast(iso: string | null): string {
    if (!iso) return '—';
    const ms = Date.now() - new Date(iso).getTime();
    if (isNaN(ms)) return '—';
    const mins = Math.round(ms / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins} min ago`;
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return this.shortDate(iso);
  }
  private formatSize(bytes: number): string {
    if (!bytes) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / 1048576).toFixed(1)} MB`;
  }

  private toast(msg: string): void {
    if (this.suppressToasts) return; // host owns user feedback when embedded
    this.toastMsg = msg;
    this.toastShown = true;
    this.cdr.detectChanges();
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => { this.toastShown = false; this.cdr.detectChanges(); }, 2600);
  }
}
