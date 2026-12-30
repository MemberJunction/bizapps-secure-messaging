import { Component, OnInit, OnChanges, SimpleChanges, Inject, Input, Output, EventEmitter, Optional, ChangeDetectorRef } from '@angular/core';
import { IMetadataProvider, Metadata, RunView } from '@memberjunction/core';
import { MJUserEntity } from '@memberjunction/core-entities';
import { MJAuthBase } from '@memberjunction/ng-auth-services';
import { GraphQLDataProvider, GraphQLFileStorageClient, GraphQLActionClient } from '@memberjunction/graphql-dataprovider';
import { ActionResult, ActionParam } from '@memberjunction/actions-base';
import {
  CachedSecureMessageRow,
  mjBizAppsSecureMessagingSecureMessageEntity,
  mjBizAppsSecureMessagingSecureThreadEntity,
  SecureMessagingEngineBase,
} from '@mj-biz-apps/secure-messaging-entities';
import { ContactSelection } from './secure-messaging.contracts';

/* ─── Interfaces ─── */

interface SecureMessageNavItem {
  id: string;
  label: string;
  icon: string;
  count?: number;
}

interface StatusBadge {
  type: 'new' | 'escalated' | 'delivered' | 'system' | 'replied';
  label: string;
}

export interface MessageAttachment {  // case-violation-ok-legacy-back-compat: Legacy exported type contract (>14d) — renaming breaks consumers
  id: string;
  artifactId?: string | null;
  fileId?: string | null;
  filename: string;
  contentType: string;
  size: number;
}

declare global {
  interface Window {
    __SECURE_MESSAGING_PORTAL_URL__?: string;
  }
}

interface ThreadStatusRow {
  ID: string;
  Status: mjBizAppsSecureMessagingSecureThreadEntity['Status'];
  IsDeleted: boolean;
}

interface FileRequestThreadRow {
  ThreadID: string;
}

interface FileRecordRow {
  ID: string;
  Name: string;
  ProviderID: string;
  ProviderKey: string | null;
}

interface MessageFileLookupRow {
  ID: string;
  FileID: string | null;
}

interface PersonNameRow {
  ID: string;
  DisplayName: string | null;
  FirstName: string | null;
  LastName: string | null;
  Email: string | null;
}

const PERSON_IN_CLAUSE_CHUNK_SIZE = 200;

const SECURE_MESSAGE_LIST_FIELDS: string[] = [
  'ID',
  'ThreadID',
  'PortalSessionID',
  'PersonID',
  'Direction',
  'Sender',
  'Recipient',
  'Subject',
  'Content',
  'IsSecure',
  'Status',
  'ReceivedAt',
  'IsStarred',
  'IsImported',
  'SourceChannel',
];

interface SecureMessageItem {
  id: string;
  senderName: string;
  senderEmail: string;
  personId?: string;
  subject: string;
  preview: string;
  /** Contact-authored message content, rendered as PLAIN TEXT (never as HTML — stored-XSS risk). */
  bodyText: string;
  receivedAt: Date;
  isRead: boolean;
  isStarred: boolean;
  isSecure: boolean;
  statusBadge?: StatusBadge;
  attachmentCount: number;
  attachments: MessageAttachment[];
  threadId?: string;
  replyCount?: number;
  /** 'Inbound' (from contact) or 'Outbound' (reply to contact). Drives the Sent/Inbox nav split. */
  direction: 'Inbound' | 'Outbound';
}

/** A per-person workspace grouping derived from the loaded messages. */
interface WorkspaceNavItem {
  /** Stable key: PersonID when present, otherwise the sender email. */
  key: string;
  label: string;
  count: number;
}

@Component({
  standalone: false,
  selector: 'mj-secure-messaging-executive',
  template: `
<mj-surface class="sm-exec-surface" Level="bare" [Frameless]="true" Padding="none">
<div class="sm-layout" [class.sidebar-collapsed]="isSidebarCollapsed">

  <!-- LEFT SIDEBAR -->
  <aside class="sm-sidebar">
    <div class="sidebar-header">
      <div class="sidebar-brand">
        <i class="fa-solid fa-shield-halved" aria-hidden="true"></i>
        <span class="brand-text">Secure Messages</span>
      </div>
      <button class="sidebar-toggle" type="button" (click)="toggleSidebar()" title="Toggle sidebar" aria-label="Toggle sidebar">
        <i class="fa-solid" [class.fa-chevron-left]="!isSidebarCollapsed" [class.fa-chevron-right]="isSidebarCollapsed" aria-hidden="true"></i>
      </button>
    </div>

    <div class="sidebar-profile">
      @if (avatarUrl) {
        <img class="profile-avatar profile-avatar-img" [src]="avatarUrl" [alt]="userName" />
      } @else if (avatarIconClass) {
        <div class="profile-avatar"><i [class]="avatarIconClass" aria-hidden="true"></i></div>
      } @else {
        <div class="profile-avatar">{{ userInitials }}</div>
      }
      <div class="profile-info">
        <div class="profile-name">{{ userName }}</div>
        <div class="profile-email">{{ userEmail }}</div>
      </div>
    </div>

    <button class="compose-btn" type="button" (click)="onCompose()">
      <i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>
      <span>Compose</span>
    </button>

    <div class="sidebar-section">
      <div class="sidebar-section-label">Messages</div>
      <nav class="sidebar-nav">
        @for (item of primaryNavItems; track item.id) {
          <mj-row class="sidebar-item" Density="sm" [Interactive]="true" [Selected]="activeNav === item.id" (AfterSelect)="selectNav(item.id)">
            <span mjRowLeading class="sidebar-item-icon" aria-hidden="true"><i [class]="item.icon"></i></span>
            <span mjRowContent class="sidebar-item-label">{{ item.label }}</span>
            @if (item.count) {
              <span mjRowTrailing class="sidebar-item-badge-wrap">
                <mj-badge class="sidebar-count-badge" Tone="info" Variant="solid" Size="xs" Pill>{{ item.count }}</mj-badge>
              </span>
            }
          </mj-row>
        }
      </nav>
    </div>

    <div class="sidebar-section">
      <div class="sidebar-section-label">Categories</div>
      <nav class="sidebar-nav">
        @for (item of categoryNavItems; track item.id) {
          <mj-row class="sidebar-item" Density="sm" [Interactive]="true" [Selected]="activeNav === item.id" (AfterSelect)="selectNav(item.id)">
            <span mjRowLeading class="sidebar-item-icon" aria-hidden="true"><i [class]="item.icon"></i></span>
            <span mjRowContent class="sidebar-item-label">{{ item.label }}</span>
            @if (item.count) {
              <span mjRowTrailing class="sidebar-item-badge-wrap">
                <mj-badge class="sidebar-count-badge" Tone="info" Variant="solid" Size="xs" Pill>{{ item.count }}</mj-badge>
              </span>
            }
          </mj-row>
        }
      </nav>
    </div>

    @if (workspaceNavItems.length > 0) {
      <div class="sidebar-section">
        <div class="sidebar-section-label">Workspaces</div>
        <nav class="sidebar-nav">
          <mj-row class="sidebar-item" Density="sm" [Interactive]="true" [Selected]="activeWorkspace === null" (AfterSelect)="selectWorkspace(null)">
            <span mjRowLeading class="sidebar-item-icon" aria-hidden="true"><i class="fa-solid fa-users"></i></span>
            <span mjRowContent class="sidebar-item-label">All contacts</span>
          </mj-row>
          @for (ws of workspaceNavItems; track ws.key) {
            <mj-row class="sidebar-item" Density="sm" [Interactive]="true" [Selected]="activeWorkspace === ws.key" (AfterSelect)="selectWorkspace(ws.key)">
              <span mjRowLeading class="sidebar-item-icon" aria-hidden="true"><i class="fa-solid fa-user"></i></span>
              <span mjRowContent class="sidebar-item-label">{{ ws.label }}</span>
              <span mjRowTrailing class="sidebar-item-badge-wrap">
                <mj-badge class="sidebar-count-badge" Tone="neutral" Variant="subtle" Size="xs" Pill>{{ ws.count }}</mj-badge>
              </span>
            </mj-row>
          }
        </nav>
      </div>
    }

    <div class="sidebar-spacer"></div>

    <div class="sidebar-footer">
      <i class="fa-solid fa-lock" aria-hidden="true"></i>
      <span>End-to-end encrypted</span>
    </div>
  </aside>

  <!-- MIDDLE: MESSAGE LIST -->
  <div class="sm-message-list">
    <div class="list-header">
      <mj-surface class="exec-kpi-surface" Level="bare" [Frameless]="true" Padding="none" aria-label="Inbox summary metrics">
        <div class="exec-kpi-grid">
          <mj-stat-tile
            class="exec-kpi-tile"
            Label="Unread"
            [Value]="unreadCount"
            IconName="activity"
            IconTone="info"
            Size="xs"
            Level="elevated"
            Elevation="sm"
            [Interactive]="true"
            [Selected]="activeNav === 'inbox'"
            (AfterActivate)="selectNav('inbox')" />
          <mj-stat-tile
            class="exec-kpi-tile"
            Label="Review"
            [Value]="escalatedCount"
            IconName="alert-triangle"
            [IconTone]="escalatedCount > 0 ? 'warning' : 'neutral'"
            [Tone]="escalatedCount > 0 ? 'warning' : 'neutral'"
            Size="xs"
            Level="elevated"
            Elevation="sm"
            [Interactive]="true"
            [Selected]="activeNav === 'escalated'"
            (AfterActivate)="selectNav('escalated')" />
          <mj-stat-tile
            class="exec-kpi-tile"
            Label="Files"
            [Value]="documentCount"
            IconName="check"
            IconTone="success"
            Size="xs"
            Level="elevated"
            Elevation="sm"
            [Interactive]="true"
            [Selected]="activeNav === 'documents'"
            (AfterActivate)="selectNav('documents')" />
        </div>
      </mj-surface>
      <div class="search-box">
        <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
        <input
          type="text"
          placeholder="Search messages..."
          [(ngModel)]="searchQuery"
          (input)="onSearch()"
        >
        @if (searchQuery) {
          <button class="search-clear" type="button" (click)="clearSearch()" aria-label="Clear search">
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
        }
      </div>
      <div class="list-sort">
        <span>Sort:</span>
        <button class="sort-option" type="button" [class.active]="sortMode === 'date'" (click)="toggleSort('date')">Date</button>
        <span class="sort-sep">&middot;</span>
        <button class="sort-option" type="button" [class.active]="sortMode === 'sender'" (click)="toggleSort('sender')">Sender</button>
        <span class="sort-sep">&middot;</span>
        <button class="sort-option" type="button" [class.active]="sortMode === 'status'" (click)="toggleSort('status')">Status</button>
      </div>
    </div>

    <div class="list-body">
      @for (msg of filteredMessages; track msg.id) {
        <mj-row
          class="msg-item"
          [class.unread]="!msg.isRead"
          Density="md"
          [Interactive]="true"
          [Selected]="selectedMessage?.id === msg.id"
          (AfterSelect)="selectMessage(msg)"
        >
          <span mjRowContent class="msg-row-body">
            <div class="msg-row-top">
              <div class="msg-sender">{{ msg.senderName }}</div>
              <div class="msg-time">{{ formatTime(msg.receivedAt) }}</div>
            </div>
            <div class="msg-preview">{{ msg.preview }}</div>
            <div class="msg-meta">
              @if (msg.statusBadge) {
                <mj-badge [Tone]="statusBadgeTone(msg.statusBadge.type)" Variant="subtle" Size="xs" Pill>
                  {{ msg.statusBadge.label }}
                </mj-badge>
              }
              @if (msg.replyCount) {
                <span class="msg-indicator"><i class="fa-solid fa-comment" aria-hidden="true"></i> {{ msg.replyCount }}</span>
              }
              @if (msg.attachmentCount > 0) {
                <span class="msg-indicator"><i class="fa-solid fa-paperclip" aria-hidden="true"></i></span>
              }
            </div>
          </span>
          <span mjRowTrailing class="msg-indicators">
            <i
              class="msg-star fa-solid fa-star"
              [class.starred]="msg.isStarred"
              (click)="toggleStar(msg, $event)"
              aria-hidden="true"
            ></i>
          </span>
        </mj-row>
      }

      @if (filteredMessages.length === 0 && !isLoading) {
        <div class="empty-state">
          <mj-icon Name="info" Size="lg" Tone="neutral" [Decorative]="true" />
          <p>No messages found</p>
        </div>
      }
    </div>
  </div>

  <!-- RIGHT: DETAIL PANEL -->
  <div class="sm-detail-panel">
    @if (selectedMessage) {
      <div class="detail-header">
        <div class="detail-header-top">
          <div class="detail-avatar">{{ selectedInitials }}</div>
          <div class="detail-header-info">
            <div class="detail-subject">{{ selectedMessage.senderName }}</div>
            <div class="detail-from">
              &lt;{{ selectedMessage.senderEmail }}&gt;
              @if (selectedMessage.statusBadge) {
                <mj-badge [Tone]="statusBadgeTone(selectedMessage.statusBadge.type)" Variant="subtle" Size="xs" Pill>
                  {{ selectedMessage.statusBadge.label }}
                </mj-badge>
              }
            </div>
            <div class="detail-date">{{ formatDetailDate(selectedMessage.receivedAt) }}</div>
          </div>
          <div class="detail-actions">
            <button class="detail-action-btn" type="button" title="Request files" aria-label="Request files" (click)="openRequestFiles()">
              <i class="fa-solid fa-folder-plus" aria-hidden="true"></i>
            </button>
            <button class="detail-action-btn" type="button" title="Send for signature" aria-label="Send for signature" (click)="openSendForSignature()">
              <i class="fa-solid fa-file-signature" aria-hidden="true"></i>
            </button>
            <button class="detail-action-btn" type="button" [title]="isSelectedArchived ? 'Unarchive' : 'Archive'" [attr.aria-label]="isSelectedArchived ? 'Unarchive' : 'Archive'" (click)="onArchive()">
              <i class="fa-solid" [class.fa-box-archive]="!isSelectedArchived" [class.fa-box-open]="isSelectedArchived" aria-hidden="true"></i>
            </button>
            <button class="detail-action-btn" type="button" [title]="isSelectedDeleted ? 'Restore' : 'Delete'" [attr.aria-label]="isSelectedDeleted ? 'Restore' : 'Delete'" (click)="onDelete()">
              <i class="fa-solid" [class.fa-trash]="!isSelectedDeleted" [class.fa-trash-arrow-up]="isSelectedDeleted" aria-hidden="true"></i>
            </button>
            <button class="detail-action-btn" type="button" title="Star" aria-label="Star" (click)="toggleStar(selectedMessage, $event)">
              <i class="fa-solid fa-star" [class.starred]="selectedMessage.isStarred" aria-hidden="true"></i>
            </button>
          </div>
        </div>
      </div>

      @if (selectedMessage.isSecure) {
        <div class="security-bar">
          <mj-icon Name="check" Size="sm" Tone="success" [Decorative]="true" />
          <span>This message is end-to-end encrypted</span>
        </div>
      }

      @if (actionPanel && selectedMessage.threadId) {
        <mj-secure-messaging-action-panel
          [mode]="actionPanel"
          [threadId]="selectedMessage.threadId"
          [contactEmail]="selectedMessage.senderEmail"
          [Provider]="Provider"
          (done)="closeActionPanel()"
          (cancel)="closeActionPanel()">
        </mj-secure-messaging-action-panel>
      }

      <div class="detail-body">
        <!-- Full conversation thread, oldest-first. Outbound (staff) align right; inbound (contact) left. -->
        @for (m of threadMessages; track m.id) {
          <div class="thread-msg" [class.thread-msg--out]="m.direction === 'Outbound'">
            <div class="thread-msg__meta">
              <span class="thread-msg__sender">{{ m.direction === 'Outbound' ? (m.senderName || 'You') : m.senderName }}</span>
              <span class="thread-msg__time">{{ formatDetailDate(m.receivedAt) }}</span>
            </div>
            <div class="thread-msg__bubble">{{ m.bodyText }}</div>
          </div>
        }

        @if (selectedMessage.attachments.length > 0) {
          <mj-card class="attachments-section" Level="elevated" Elevation="sm" Padding="none" Gap="none">
            <div mjCardHeader class="attachments-header">
              <i class="fa-solid fa-paperclip" aria-hidden="true"></i>
              <span>{{ selectedMessage.attachments.length }} attachment{{ selectedMessage.attachments.length > 1 ? 's' : '' }}</span>
            </div>
            <div mjCardBody class="attachments-list">
            @for (att of selectedMessage.attachments; track att.id) {
              <mj-row
                class="attachment-item"
                [class.attachment-item--artifact]="!!att.artifactId"
                Density="md"
                [Interactive]="false"
                role="button"
                tabindex="0"
                [title]="att.artifactId ? 'Preview MJ Doc: ' + att.filename : 'Download ' + att.filename"
                (click)="openAttachment(att, $event)"
                (keydown.enter)="openAttachment(att, $event)"
                (keydown.space)="$event.preventDefault(); openAttachment(att, $event)"
              >
                <span mjRowLeading class="attachment-leading" aria-hidden="true">
                  <i [class]="getFileIcon(att.contentType)"></i>
                </span>
                <span mjRowContent class="attachment-info">
                  <div class="attachment-name-row">
                    <span class="attachment-name">{{ att.filename }}</span>
                    @if (att.artifactId) {
                      <mj-badge Tone="info" Variant="subtle" Size="xs" Pill>MJ Doc</mj-badge>
                    }
                  </div>
                  <div class="attachment-size">
                    {{ formatFileSize(att.size) }}
                    @if (att.artifactId) {
                      <span> &middot; Click to preview</span>
                    }
                  </div>
                </span>
                <span mjRowTrailing class="attachment-actions">
                  @if (att.artifactId) {
                    <button
                      type="button"
                      class="attachment-action"
                      title="Preview in place"
                      aria-label="Preview in place"
                      (click)="$event.stopPropagation(); openAttachment(att, $event)"
                    >
                      <i class="fa-solid fa-eye" aria-hidden="true"></i>
                    </button>
                  }
                  <button
                    type="button"
                    class="attachment-download"
                    title="Download"
                    aria-label="Download attachment"
                    (click)="$event.stopPropagation(); downloadAttachment(att)"
                  >
                    <i class="fa-solid fa-download" aria-hidden="true"></i>
                  </button>
                </span>
              </mj-row>
            }
            </div>
          </mj-card>
        }
      </div>

      <div class="reply-bar">
        <button class="reply-attach" type="button" title="Attach file" aria-label="Attach file">
          <i class="fa-solid fa-paperclip" aria-hidden="true"></i>
        </button>
        <div class="reply-input-wrap">
          <input
            class="reply-input"
            type="text"
            placeholder="Write a reply..."
            [(ngModel)]="replyText"
            (keyup.enter)="onSendReply()"
          >
        </div>
        <button class="reply-send" type="button" (click)="onSendReply()" [disabled]="!replyText.trim() || sendingReply">
          <i class="fa-solid fa-paper-plane" aria-hidden="true"></i>
          Send
        </button>
      </div>
    } @else {
      <div class="no-selection">
        <i class="fa-solid fa-envelope-open-text" aria-hidden="true"></i>
        <h3>Select a message to view</h3>
        <p>Choose from the message list on the left</p>
      </div>
    }
  </div>

  <!-- COMPOSE: start a new secure thread -->
  @if (composeOpen) {
    <div class="compose-overlay" (click)="closeCompose()">
      <mj-card class="compose-modal" Level="overlay" Elevation="lg" Padding="none" Gap="none" (click)="$event.stopPropagation()">
        <div mjCardHeader class="compose-modal__head">
          <h3>New secure conversation</h3>
          <button class="compose-modal__close" type="button" (click)="closeCompose()" aria-label="Close"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
        </div>

        @if (!composeLink) {
          <div mjCardBody class="compose-modal__body">
            <label class="compose-field">
              <span>Contact email</span>
              <input type="email" [(ngModel)]="composeEmail" placeholder="contact@example.com" [disabled]="composeBusy">
            </label>
            <label class="compose-field">
              <span>Contact name <em>(optional)</em></span>
              <input type="text" [(ngModel)]="composeName" placeholder="Jane Doe" [disabled]="composeBusy">
            </label>
            <label class="compose-field">
              <span>Message</span>
              <textarea rows="4" [(ngModel)]="composeMessage" placeholder="Write the first message…" [disabled]="composeBusy"></textarea>
            </label>
            @if (composeError) { <div class="compose-error">{{ composeError }}</div> }
          </div>
          <div mjCardFooter class="compose-modal__foot">
            <button class="compose-submit" type="button" (click)="submitCompose()" [disabled]="!composeEmail.trim() || !composeMessage.trim() || composeBusy">
              {{ composeBusy ? 'Starting…' : 'Start secure conversation' }}
            </button>
            <button class="compose-cancel" type="button" (click)="closeCompose()">Cancel</button>
          </div>
        } @else {
          <div mjCardBody class="compose-modal__body">
            <div class="compose-success"><mj-icon Name="check" Size="sm" Tone="success" [Decorative]="true" /><span>Secure conversation started.</span></div>
            <p class="compose-hint">Send this secure link to the contact so they can access the conversation:</p>
            <div class="compose-link-row">
              <input class="compose-link" type="text" [value]="composeLink" readonly>
              <button class="compose-copy" type="button" (click)="copyComposeLink()"><i class="fa-solid fa-copy" aria-hidden="true"></i> Copy</button>
            </div>
          </div>
          <div mjCardFooter class="compose-modal__foot">
            <button class="compose-submit" type="button" (click)="closeCompose()">Done</button>
          </div>
        }
      </mj-card>
    </div>
  }

  <!-- IN-PLACE MJ DOC ARTIFACT PREVIEW HOST -->
  <mj-secure-messaging-artifact-preview
    [ArtifactId]="previewAttachment?.artifactId ?? null"
    [Filename]="previewAttachment?.filename ?? ''"
    [ContentType]="previewAttachment?.contentType ?? ''"
    [FileSize]="previewAttachment?.size ?? 0"
    [CanDownload]="!!(previewAttachment?.fileId || previewAttachment?.id)"
    [TriggerElement]="previewTriggerElement"
    [Provider]="Provider"
    (DownloadRequested)="onPreviewDownloadRequested()"
    (Closed)="closeAttachmentPreview()">
  </mj-secure-messaging-artifact-preview>

</div>
</mj-surface>
  `,
  styles: [`
/* ============================================================ */
/* SECURE MESSAGING — EXECUTIVE VIEW                            */
/* Uses semantic --mj-* design tokens                           */
/* ============================================================ */

:host {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  -webkit-font-smoothing: antialiased;
}

.sm-exec-surface {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  height: 100%;
}

/* ─── THREE-COLUMN LAYOUT ─── */

.sm-layout {
  display: flex;
  flex: 1;
  min-height: 0;
  height: 100%;
  overflow: hidden;
  background: var(--mj-bg-surface-sunken);
}

/* ─── LEFT SIDEBAR ─── */

.sm-sidebar {
  width: 240px;
  min-width: 240px;
  background: var(--mj-bg-surface-card);
  color: var(--mj-text-primary);
  display: flex;
  flex-direction: column;
  border-right: 1px solid var(--mj-border-default);
  transition: width 0.2s ease, min-width 0.2s ease;
}

.sidebar-collapsed .sm-sidebar {
  width: 64px;
  min-width: 64px;
}

.sidebar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  border-bottom: 1px solid var(--mj-border-subtle);
}

.sidebar-brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.sidebar-brand i {
  font-size: 16px;
  color: var(--mj-brand-primary);
}

.brand-text {
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
}

.sidebar-collapsed .brand-text {
  display: none;
}

.sidebar-toggle {
  width: 28px;
  height: 28px;
  border: none;
  background: var(--mj-bg-surface-sunken);
  color: var(--mj-text-muted);
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  transition: all 0.15s;
  flex-shrink: 0;
}

.sidebar-toggle:hover {
  background: var(--mj-bg-surface-hover);
  color: var(--mj-text-primary);
}

/* Profile */

.sidebar-profile {
  padding: 16px;
  display: flex;
  align-items: center;
  gap: 12px;
  border-bottom: 1px solid var(--mj-border-subtle);
}

.sidebar-collapsed .sidebar-profile {
  justify-content: center;
}

.profile-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--mj-brand-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 700;
  flex-shrink: 0;
  color: var(--mj-brand-on-primary);
}

.profile-avatar-img {
  background: none;
  object-fit: cover;
}

.profile-info {
  min-width: 0;
}

.sidebar-collapsed .profile-info {
  display: none;
}

.profile-name {
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.profile-email {
  font-size: 11px;
  color: var(--mj-text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Compose button */

.compose-btn {
  margin: 16px;
  padding: 11px 0;
  background: var(--mj-brand-primary);
  border: none;
  border-radius: 10px;
  color: var(--mj-brand-on-primary);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all 0.2s;
}

.compose-btn:hover {
  filter: brightness(1.1);
  transform: translateY(-1px);
}

.sidebar-collapsed .compose-btn span {
  display: none;
}

.sidebar-collapsed .compose-btn {
  padding: 11px;
}

/* Sidebar navigation */

.sidebar-section {
  padding: 16px 0 4px;
}

.sidebar-section-label {
  padding: 0 16px 8px;
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  color: var(--mj-text-muted);
}

.sidebar-collapsed .sidebar-section-label {
  display: none;
}

.sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.sidebar-item {
  --mj-row-min-height: 36px;
  --mj-row-padding-block: 6px;
  --mj-row-padding-inline: 16px;
  --mj-row-gap: 12px;
  --mj-row-radius: 0px;
  color: var(--mj-text-secondary);
  font-size: 13px;
  font-weight: 500;
  position: relative;
}

.sidebar-item.is-selected {
  background: color-mix(in srgb, var(--mj-brand-primary) 15%, transparent);
  color: var(--mj-brand-primary);
  border-color: transparent;
}

.sidebar-item.is-selected .sidebar-item-icon i {
  color: var(--mj-brand-primary);
}

.sidebar-item-icon i {
  width: 18px;
  text-align: center;
  font-size: 14px;
  color: var(--mj-text-muted);
  flex-shrink: 0;
}

.sidebar-item-label {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sidebar-collapsed .sidebar-item {
  justify-content: center;
  --mj-row-padding-inline: 12px;
}

.sidebar-collapsed .sidebar-item-label {
  display: none;
}

.sidebar-collapsed .sidebar-item-badge-wrap {
  position: absolute;
  top: 4px;
  right: 6px;
}

/* Sidebar footer */

.sidebar-spacer {
  flex: 1;
}

.sidebar-footer {
  padding: 16px;
  border-top: 1px solid var(--mj-border-subtle);
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--mj-text-muted);
  font-size: 11px;
}

.sidebar-footer i {
  font-size: 12px;
  color: var(--mj-status-success);
}

.sidebar-collapsed .sidebar-footer span {
  display: none;
}

.sidebar-collapsed .sidebar-footer {
  justify-content: center;
}

/* ─── MIDDLE: MESSAGE LIST ─── */

.sm-message-list {
  width: 380px;
  min-width: 380px;
  background: var(--mat-sys-surface-container-lowest, var(--mj-bg-surface));
  border-right: 1px solid var(--mat-sys-outline-variant, var(--mj-border-default));
  display: flex;
  flex-direction: column;
}

.list-header {
  padding: 14px 16px;
  border-bottom: 1px solid var(--mj-border-default);
  flex-shrink: 0;
}

.exec-kpi-surface {
  display: block;
  margin-bottom: 10px;
}

.exec-kpi-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.exec-kpi-tile {
  --mj-stat-tile-padding: 8px 10px;
  --mj-stat-tile-gap: 2px;
  --mj-stat-tile-min-height: auto;
  --mj-metric-value-size: var(--mj-text-lg);
}

.search-box {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 14px;
  background: var(--mat-sys-surface-container, var(--mj-bg-surface-sunken));
  border-radius: 10px;
  border: 1px solid transparent;
  transition: all 0.2s;
}

.search-box:focus-within {
  background: var(--mat-sys-surface-container-lowest, var(--mj-bg-surface));
  border-color: var(--mat-sys-primary, var(--mj-brand-primary));
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--mj-brand-primary) 15%, transparent);
}

.search-box i {
  color: var(--mat-sys-on-surface-variant, var(--mj-text-disabled));
  font-size: 14px;
}

.search-box input {
  flex: 1;
  border: none;
  background: transparent;
  outline: none;
  font-size: 13px;
  color: var(--mat-sys-on-surface, var(--mj-text-primary));
  font-family: inherit;
}

.search-box input::placeholder {
  color: var(--mat-sys-on-surface-variant, var(--mj-text-disabled));
}

.search-clear {
  width: 20px;
  height: 20px;
  border: none;
  background: transparent;
  color: var(--mat-sys-on-surface-variant, var(--mj-text-disabled));
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  font-size: 11px;
  transition: all 0.15s;
}

.search-clear:hover {
  background: var(--mat-sys-surface-container-high, var(--mj-bg-surface-hover));
  color: var(--mat-sys-on-surface, var(--mj-text-primary));
}

.list-sort {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 10px 0 0;
  font-size: 12px;
  color: var(--mat-sys-on-surface-variant, var(--mj-text-disabled));
}

.list-sort > span {
  margin-right: 4px;
  font-weight: 500;
}

.sort-option {
  padding: 3px 8px;
  border: none;
  background: transparent;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.15s;
  color: var(--mat-sys-on-surface-variant, var(--mj-text-muted));
  font-family: inherit;
  font-size: 12px;
}

.sort-option:hover {
  color: var(--mat-sys-on-surface, var(--mj-text-primary));
}

.sort-option.active {
  color: var(--mat-sys-primary, var(--mj-brand-primary));
  font-weight: 600;
}

.sort-sep {
  color: var(--mat-sys-outline-variant, var(--mj-border-default));
}

/* Message list body */

.list-body {
  flex: 1;
  overflow-y: auto;
}

.list-body::-webkit-scrollbar {
  width: 4px;
}

.list-body::-webkit-scrollbar-thumb {
  background: var(--mat-sys-outline, var(--mj-border-strong));
  border-radius: 4px;
}

/* Message item */

.msg-item {
  --mj-row-padding-block: 12px;
  --mj-row-padding-inline: 16px;
  --mj-row-gap: 8px;
  --mj-row-radius: 0px;
  align-items: flex-start;
  border-bottom: 1px solid var(--mj-border-subtle);
  position: relative;
}

.msg-item.is-selected {
  background: color-mix(in srgb, var(--mj-brand-primary) 10%, var(--mj-bg-surface));
  border-color: transparent;
  border-bottom-color: var(--mj-border-subtle);
  border-left: 3px solid var(--mj-brand-primary);
  --mj-row-padding-inline: 13px;
}

.msg-item.unread .msg-sender {
  font-weight: 700;
  color: var(--mj-text-primary);
}

.msg-item.unread::before {
  content: '';
  position: absolute;
  left: 12px;
  top: 17px;
  width: 8px;
  height: 8px;
  background: var(--mj-brand-primary);
  border-radius: 50%;
}

.msg-item.unread {
  padding-left: 28px;
}

.msg-item.is-selected.unread {
  padding-left: 25px;
}

.msg-row-body {
  min-width: 0;
  flex: 1;
}

.msg-row-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 3px;
}

.msg-sender {
  font-size: 13px;
  font-weight: 600;
  color: var(--mj-text-primary);
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.msg-time {
  font-size: 11px;
  color: var(--mj-text-disabled);
  flex-shrink: 0;
}

.msg-subject {
  font-size: 13px;
  font-weight: 500;
  color: var(--mj-text-primary);
  margin-bottom: 3px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.msg-preview {
  font-size: 12px;
  color: var(--mj-text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-bottom: 8px;
}

.msg-meta {
  display: flex;
  align-items: center;
  gap: 8px;
}

.msg-indicators {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
  padding-top: 2px;
}

.msg-indicator {
  display: flex;
  align-items: center;
  gap: 3px;
  font-size: 11px;
  color: var(--mj-text-disabled);
}

.msg-indicator i {
  font-size: 11px;
}

.msg-star {
  color: var(--mj-border-strong);
  font-size: 13px;
  cursor: pointer;
  transition: color 0.15s;
}

.msg-star:hover {
  color: var(--mj-status-warning);
}

.msg-star.starred {
  color: var(--mj-status-warning);
}

/* Empty state */

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  color: var(--mat-sys-on-surface-variant, var(--mj-text-disabled));
}

.empty-state i {
  font-size: 2.5rem;
  margin-bottom: 16px;
  opacity: 0.4;
}

.empty-state p {
  margin: 0;
  font-size: 13px;
}

/* ─── RIGHT: DETAIL PANEL ─── */

.sm-detail-panel {
  flex: 1;
  background: var(--mat-sys-surface-container-low, var(--mj-bg-surface-card));
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.detail-header {
  padding: 20px 28px;
  background: var(--mat-sys-surface-container-lowest, var(--mj-bg-surface));
  border-bottom: 1px solid var(--mat-sys-outline-variant, var(--mj-border-default));
  flex-shrink: 0;
}

.detail-header-top {
  display: flex;
  align-items: flex-start;
  gap: 16px;
}

.detail-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: var(--mj-status-warning);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--mj-status-on-warning);
  font-size: 16px;
  font-weight: 700;
  flex-shrink: 0;
}

.detail-header-info {
  flex: 1;
  min-width: 0;
}

.detail-subject {
  font-size: 18px;
  font-weight: 700;
  color: var(--mat-sys-on-surface, var(--mj-text-primary));
  margin-bottom: 4px;
  line-height: 1.3;
}

.detail-from {
  font-size: 13px;
  color: var(--mat-sys-on-surface-variant, var(--mj-text-muted));
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  overflow-wrap: anywhere;
}

.detail-from strong {
  color: var(--mat-sys-on-surface, var(--mj-text-primary));
  font-weight: 600;
}

.detail-from .status-badge {
  font-size: 9px;
  padding: 1px 6px;
}

.detail-date {
  font-size: 12px;
  color: var(--mat-sys-on-surface-variant, var(--mj-text-disabled));
  margin-top: 2px;
}

.detail-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.detail-action-btn {
  width: 36px;
  height: 36px;
  border: none;
  background: transparent;
  color: var(--mat-sys-on-surface-variant, var(--mj-text-disabled));
  border-radius: var(--mat-sys-corner-small, 8px);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  transition: all 0.15s;
}

.detail-action-btn:hover {
  background: var(--mat-sys-surface-container, var(--mj-bg-surface-hover));
  color: var(--mat-sys-on-surface, var(--mj-text-secondary));
}

.detail-action-btn .fa-star.starred {
  color: var(--mj-status-warning);
}

/* Security bar */

.security-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 28px;
  background: var(--mj-status-success-bg);
  border-bottom: 1px solid var(--mj-status-success-border);
  font-size: 12px;
  font-weight: 500;
  color: var(--mj-status-success-text);
}

mj-secure-messaging-action-panel {
  display: block;
  margin: 12px 28px 0;
}

/* Detail body */

.detail-body {
  flex: 1;
  overflow-y: auto;
  padding: 28px;
}

.detail-body::-webkit-scrollbar {
  width: 4px;
}

.detail-body::-webkit-scrollbar-thumb {
  background: var(--mat-sys-outline, var(--mj-border-strong));
  border-radius: 4px;
}

/* Conversation thread bubbles in the detail pane */
.thread-msg {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  margin-bottom: 16px;
  max-width: 78%;
}
.thread-msg--out {
  align-items: flex-end;
  margin-left: auto;
}
.thread-msg__meta {
  display: flex;
  gap: 8px;
  align-items: baseline;
  margin-bottom: 4px;
  padding: 0 4px;
}
.thread-msg__sender {
  font-size: 12px;
  font-weight: 700;
  color: var(--mj-text-secondary);
}
.thread-msg__time {
  font-size: 11px;
  color: var(--mj-text-muted);
}
.thread-msg__bubble {
  background: var(--mj-bg-surface-card);
  border: 1px solid var(--mj-border-default);
  border-radius: 12px;
  padding: 12px 16px;
  font-size: 14px;
  line-height: 1.5;
  color: var(--mj-text-primary);
  white-space: pre-wrap; /* content is interpolated as plain text — preserve line breaks */
  max-width: 100%;
  overflow-wrap: anywhere;
  word-break: break-word;
}
.thread-msg--out .thread-msg__bubble {
  background: color-mix(in srgb, var(--mj-brand-primary) 12%, var(--mj-bg-surface));
  border-color: color-mix(in srgb, var(--mj-brand-primary) 25%, transparent);
}

.message-content {
  background: var(--mat-sys-surface-container-lowest, var(--mj-bg-surface));
  border-radius: var(--mat-sys-corner-medium, 12px);
  padding: 28px;
  box-shadow: var(--mj-shadow-sm);
  border: 1px solid var(--mat-sys-outline-variant, var(--mj-border-default));
  font-size: 14px;
  line-height: 1.7;
  color: var(--mat-sys-on-surface, var(--mj-text-primary));
  max-width: 720px;
}

:host ::ng-deep .message-content p {
  margin-bottom: 16px;
}

:host ::ng-deep .message-content p:last-child {
  margin-bottom: 0;
}

:host ::ng-deep .message-content ol {
  margin: 12px 0 16px 20px;
}

:host ::ng-deep .message-content ol li {
  margin-bottom: 6px;
}

:host ::ng-deep .message-content .signature {
  margin-top: 20px;
  color: var(--mat-sys-on-surface-variant, var(--mj-text-muted));
}

:host ::ng-deep .message-content .signature em {
  color: var(--mat-sys-on-surface-variant, var(--mj-text-disabled));
  font-style: italic;
}

/* Attachments */

.attachments-section {
  margin-top: 20px;
  max-width: 720px;
  overflow: hidden;
}

.attachments-header {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 8px;
  padding: 12px 16px;
  font-size: 12px;
  font-weight: 600;
  color: var(--mj-text-muted);
  border-bottom: 1px solid var(--mj-border-subtle);
}

.attachments-list {
  display: flex;
  flex-direction: column;
}

.attachment-item {
  --mj-row-padding-block: 10px;
  --mj-row-padding-inline: 16px;
  --mj-row-gap: 12px;
  --mj-row-radius: 0px;
  border-bottom: 1px solid var(--mj-border-subtle);
  cursor: pointer;
  transition: background 0.15s;
}

.attachment-item:last-child {
  border-bottom: none;
}

.attachment-item:hover {
  background: var(--mj-bg-surface-hover);
}

.attachment-item:focus-visible {
  outline: none;
  box-shadow: var(--mj-focus-ring);
}

.attachment-leading i {
  font-size: 20px;
  color: var(--mj-brand-primary);
  width: 24px;
  text-align: center;
}

.attachment-info {
  flex: 1;
  min-width: 0;
}

.attachment-name-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.attachment-name {
  font-size: 13px;
  font-weight: 500;
  color: var(--mj-text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.attachment-size {
  font-size: 11px;
  color: var(--mj-text-muted);
}

.attachment-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.attachment-action,
.attachment-download {
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  color: var(--mj-text-muted);
  border-radius: var(--mj-radius-md, 8px);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  transition: all 0.15s;
}

.attachment-action:hover,
.attachment-download:hover {
  background: var(--mj-bg-surface-hover);
  color: var(--mj-brand-primary);
}

/* Reply bar */

.reply-bar {
  padding: 16px 28px;
  background: var(--mat-sys-surface-container-lowest, var(--mj-bg-surface));
  border-top: 1px solid var(--mat-sys-outline-variant, var(--mj-border-default));
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}

.reply-attach {
  width: 36px;
  height: 36px;
  border: none;
  background: transparent;
  color: var(--mat-sys-on-surface-variant, var(--mj-text-disabled));
  border-radius: var(--mat-sys-corner-small, 8px);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  transition: all 0.15s;
}

.reply-attach:hover {
  background: var(--mat-sys-surface-container, var(--mj-bg-surface-hover));
  color: var(--mat-sys-on-surface, var(--mj-text-secondary));
}

.reply-input-wrap {
  flex: 1;
  min-width: 0;
  padding: 10px 16px;
  background: var(--mat-sys-surface-container, var(--mj-bg-surface-sunken));
  border-radius: 10px;
  border: 1px solid transparent;
  transition: all 0.2s;
}

.reply-input-wrap:focus-within {
  background: var(--mat-sys-surface-container-lowest, var(--mj-bg-surface));
  border-color: var(--mat-sys-primary, var(--mj-brand-primary));
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--mj-brand-primary) 15%, transparent);
}

.reply-input {
  width: 100%;
  border: none;
  background: transparent;
  outline: none;
  font-size: 13px;
  color: var(--mat-sys-on-surface, var(--mj-text-primary));
  font-family: inherit;
}

.reply-input::placeholder {
  color: var(--mat-sys-on-surface-variant, var(--mj-text-disabled));
}

.reply-send {
  padding: 10px 20px;
  background: var(--mat-sys-primary, var(--mj-brand-primary));
  border: none;
  border-radius: 10px;
  color: var(--mat-sys-on-primary, var(--mj-brand-on-primary));
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s;
  flex-shrink: 0;
}

.reply-send:hover:not(:disabled) {
  filter: brightness(1.1);
  transform: translateY(-1px);
}

.reply-send:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.reply-send i {
  font-size: 12px;
}

/* Compose modal */
.compose-overlay {
  position: fixed; inset: 0; z-index: 1000;
  background: var(--mj-bg-overlay);
  display: flex; align-items: center; justify-content: center;
}
.compose-modal {
  width: 480px; max-width: calc(100vw - 32px);
  --mj-card-radius: 14px;
  overflow: hidden;
}
.compose-modal__head {
  display: flex; align-items: center; justify-content: space-between;
  padding: 16px 20px; border-bottom: 1px solid var(--mj-border-default);
}
.compose-modal__head h3 { margin: 0; font-size: 16px; color: var(--mj-text-primary); }
.compose-modal__close {
  border: none; background: none; cursor: pointer; font-size: 16px;
  color: var(--mj-text-muted);
}
.compose-modal__close:hover { color: var(--mj-text-primary); }
.compose-modal__body { padding: 20px; display: flex; flex-direction: column; gap: 14px; }
.compose-field { display: flex; flex-direction: column; gap: 6px; }
.compose-field span { font-size: 12px; font-weight: 600; color: var(--mj-text-secondary); }
.compose-field em { font-weight: 400; color: var(--mj-text-muted); font-style: normal; }
.compose-field input, .compose-field textarea {
  border: 1px solid var(--mj-border-default); border-radius: 8px; padding: 10px 12px;
  font-size: 14px; color: var(--mj-text-primary); background: var(--mj-bg-surface);
  font-family: inherit; resize: vertical;
}
.compose-field input:focus, .compose-field textarea:focus {
  outline: none; border-color: var(--mj-brand-primary);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--mj-brand-primary) 15%, transparent);
}
.compose-error { color: var(--mj-status-error-text); font-size: 13px; }
.compose-modal__foot {
  display: flex; gap: 10px; flex-wrap: wrap; padding: 16px 20px;
  border-top: 1px solid var(--mj-border-default);
}
.compose-submit {
  background: var(--mj-brand-primary); color: var(--mj-brand-on-primary);
  border: none; border-radius: 8px; padding: 10px 18px; font-size: 14px;
  font-weight: 600; cursor: pointer;
}
.compose-submit:hover:not(:disabled) { background: var(--mj-brand-primary-hover); }
.compose-submit:disabled { opacity: 0.5; cursor: not-allowed; }
.compose-cancel {
  background: none; border: 1px solid var(--mj-border-default); border-radius: 8px;
  padding: 10px 18px; font-size: 14px; color: var(--mj-text-secondary); cursor: pointer;
}
.compose-cancel:hover { background: var(--mj-bg-surface-hover); }
.compose-success {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--mj-status-success-text);
  font-weight: 600;
}
.compose-hint { font-size: 13px; color: var(--mj-text-secondary); margin: 0; }
.compose-link-row { display: flex; gap: 8px; }
.compose-link {
  flex: 1; min-width: 0; border: 1px solid var(--mj-border-default); border-radius: 8px;
  padding: 10px 12px; font-size: 13px; color: var(--mj-text-primary);
  background: var(--mj-bg-surface-sunken);
}
.compose-copy {
  background: var(--mj-bg-surface-card); border: 1px solid var(--mj-border-default);
  border-radius: 8px; padding: 10px 14px; font-size: 13px; cursor: pointer;
  color: var(--mj-text-primary); white-space: nowrap;
}
.compose-copy:hover { background: var(--mj-bg-surface-hover); }

/* No-selection state */

.no-selection {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--mat-sys-on-surface-variant, var(--mj-text-disabled));
}

.no-selection i {
  font-size: 3rem;
  margin-bottom: 16px;
  opacity: 0.3;
}

.no-selection h3 {
  font-size: 16px;
  font-weight: 600;
  color: var(--mat-sys-on-surface, var(--mj-text-primary));
  margin: 0 0 4px;
}

.no-selection p {
  font-size: 13px;
  margin: 0;
}

/* ─── RESPONSIVE ─── */

@media (max-width: 1100px) {
  .sm-message-list {
    width: 320px;
    min-width: 320px;
  }
}

@media (max-width: 1024px) {
  .sm-sidebar {
    width: 64px;
    min-width: 64px;
  }

  .sidebar-profile,
  .sidebar-section-label,
  .sidebar-item-label,
  .sidebar-footer span,
  .compose-btn span,
  .brand-text {
    display: none;
  }

  .sidebar-item {
    justify-content: center;
    --mj-row-padding-inline: 12px;
  }

  .sidebar-item-badge-wrap {
    position: absolute;
    top: 4px;
    right: 6px;
  }

  .compose-btn {
    padding: 11px;
  }

  .sidebar-footer {
    justify-content: center;
  }

  .sidebar-toggle {
    display: none;
  }
}

@media (max-width: 768px) {
  .sm-message-list {
    display: none;
  }

  .sm-sidebar {
    width: 52px;
    min-width: 52px;
  }

  .sidebar-header {
    padding: 12px 10px;
    justify-content: center;
  }

  .compose-btn {
    margin: 10px 8px;
    padding: 10px;
  }

  .sidebar-item {
    --mj-row-padding-inline: 8px;
  }

  .sidebar-footer {
    padding: 12px 8px;
  }

  .detail-header {
    padding: 12px 14px;
  }

  .detail-header-top {
    flex-wrap: wrap;
    gap: 10px;
  }

  .detail-avatar {
    width: 38px;
    height: 38px;
    font-size: 14px;
  }

  .detail-header-info {
    flex: 1 1 160px;
    min-width: 0;
  }

  .detail-subject {
    font-size: 16px;
  }

  .detail-actions {
    flex-basis: 100%;
    justify-content: flex-start;
    flex-wrap: wrap;
    padding-top: 6px;
    border-top: 1px solid var(--mj-border-subtle);
  }

  .security-bar {
    padding: 8px 14px;
  }

  mj-secure-messaging-action-panel {
    margin: 10px 14px 0;
  }

  .detail-body {
    padding: 14px;
  }

  .thread-msg {
    max-width: 92%;
  }

  .thread-msg__meta {
    flex-wrap: wrap;
    gap: 4px 8px;
  }

  .thread-msg__bubble {
    padding: 10px 12px;
  }

  .message-content {
    padding: 16px;
  }

  .attachment-item {
    --mj-row-padding-inline: 12px;
    --mj-row-gap: 8px;
  }

  .reply-bar {
    padding: 10px 12px;
    gap: 8px;
  }

  .reply-input-wrap {
    padding: 8px 12px;
  }

  .reply-send {
    padding: 9px 14px;
  }

  .compose-modal__head,
  .compose-modal__body,
  .compose-modal__foot {
    padding: 14px 16px;
  }
}
  `]
})
export class SecureMessagingExecutiveComponent implements OnInit, OnChanges {
  @Input() navigationConfig: Record<string, unknown> | null = null;  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  /** When set, the inbox loads + selects this thread (used to focus a thread opened from the workspace). */
  @Input() focusThreadId: string | null = null;  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  /** Optional metadata provider override for multi-provider Angular hosts. */
  @Input() Provider: IMetadataProvider | null = null;

  /** Base URL where the contact-facing widget is hosted; magic links are built as `${this}/?ml=<token>`. */
  @Input() PortalBaseUrl = '';

  /** Active metadata provider (explicit `@Input() Provider` or default global provider). */
  public get ProviderToUse(): IMetadataProvider {
    return this.Provider ?? Metadata.Provider;
  }

  /** Emitted when a contact is chosen to open their 360 workspace (consumed by the coordinator/host). */
  @Output() contactSelected = new EventEmitter<ContactSelection>();  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  /* ─── Sidebar state ─── */
  isSidebarCollapsed = false;  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  activeNav = 'inbox';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  primaryNavItems: SecureMessageNavItem[] = [  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    { id: 'inbox', label: 'Inbox', icon: 'fa-solid fa-inbox' },
    { id: 'starred', label: 'Starred', icon: 'fa-solid fa-star' },
    { id: 'sent', label: 'Sent', icon: 'fa-solid fa-paper-plane' }
  ];

  categoryNavItems: SecureMessageNavItem[] = [  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    { id: 'escalated', label: 'Escalated', icon: 'fa-solid fa-triangle-exclamation' },
    { id: 'documents', label: 'Documents', icon: 'fa-solid fa-folder' },
    { id: 'archived', label: 'Archived', icon: 'fa-solid fa-box-archive' },
    { id: 'trash', label: 'Trash', icon: 'fa-solid fa-trash' }
  ];

  /* ─── Staff user — the signed-in MJ user (resolved from the metadata provider + auth). ─── */
  userName = '';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  userEmail = '';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  /** Precomputed avatar initials, set when userName/selectedMessage are assigned so the template
   * binds a stable value (avoids NG0100 when they resolve async). */
  userInitials = '?';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  selectedInitials = '?';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  /** Profile picture (cached UserImageURL, else auth-provider photo); empty falls back to icon/initials. */
  avatarUrl = '';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  /** Font Awesome class from the user record (UserImageIconClass); used when there's no image. */
  avatarIconClass = '';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  /* ─── Message list state ─── */
  messages: SecureMessageItem[] = [];  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  filteredMessages: SecureMessageItem[] = [];  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  searchQuery = '';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  sortMode: 'date' | 'sender' | 'status' = 'date';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  unreadCount = 0;  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  escalatedCount = 0;  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  documentCount = 0;  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  /* ─── Workspaces (per-person grouping) ─── */
  workspaceNavItems: WorkspaceNavItem[] = [];  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  /** Currently selected workspace key, or null for "all". */
  activeWorkspace: string | null = null;  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  /* ─── Detail panel state ─── */
  selectedMessage: SecureMessageItem | null = null;  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  /** All messages in the selected message's thread, oldest-first (the conversation view). */
  threadMessages: SecureMessageItem[] = [];  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  replyText = '';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  /** True while an outbound reply is being sent (disables the Send control). */
  sendingReply = false;  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  /* ─── Compose (start a new secure thread) ─── */
  composeOpen = false;  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  composeEmail = '';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  composeName = '';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  composeMessage = '';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  composeBusy = false;  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  composeError = '';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  /** The magic-link URL to hand the contact after a successful compose (out-of-band delivery). */
  composeLink = '';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  /* ─── Action panel (Request files / Send for signature) ─── */
  // Which mode the shared <mj-secure-messaging-action-panel> opens in (null = closed).
  actionPanel: 'request' | 'signature' | null = null;  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  /* ─── In-place artifact preview state ─── */
  /** Currently previewed MJ Doc attachment (`MessageFile.ArtifactID`), or null when closed. */
  previewAttachment: MessageAttachment | null = null;  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  /** Attachment row element that triggered the preview, used to restore focus on close. */
  previewTriggerElement: HTMLElement | null = null;  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  /* ─── Loading ─── */
  isLoading = true;  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  constructor(
    @Inject(ChangeDetectorRef) private cdr: ChangeDetectorRef,
    @Optional() @Inject(MJAuthBase) private authService: MJAuthBase | null = null,
  ) {}

  ngOnInit(): void {
    this.loadCurrentUser();
    void this.loadMessages();
  }

  /**
   * Resolve the signed-in staff member. Name/email come synchronously from the metadata
   * provider's CurrentUser (cached in memory at bootstrap) so the header renders instantly.
   * The avatar is loaded in the background from the cached MJ: Users record (UserImageURL /
   * UserImageIconClass), with the auth provider's photo as a last-resort fallback — it never
   * blocks the header, and re-renders explicitly when it arrives (mirrors the MJ shell).
   */
  private loadCurrentUser(): void {
    const user = this.ProviderToUse?.CurrentUser;
    if (!user) return;
    this.userName = user.FirstLast || user.Name || user.Email || '';
    this.userInitials = this.computeInitials(this.userName);
    this.userEmail = user.Email || '';
    void this.loadAvatar(user.ID);
  }

  /** Background avatar resolution — DB-cached image/icon first, auth-provider photo as fallback. */
  private async loadAvatar(userId: string): Promise<void> {
    try {
      const userEntity = await this.ProviderToUse.GetEntityObject<MJUserEntity>('MJ: Users');
      if (await userEntity.Load(userId)) {
        if (userEntity.UserImageURL) {
          this.avatarUrl = userEntity.UserImageURL;
        } else if (userEntity.UserImageIconClass) {
          this.avatarIconClass = userEntity.UserImageIconClass;
        }
      }
      // No DB-cached avatar — fall back to the auth provider's profile photo.
      if (!this.avatarUrl && !this.avatarIconClass && this.authService) {
        const url = await this.authService.getProfilePictureUrl();
        if (url) this.avatarUrl = url;
      }
    } catch {
      /* no avatar available — initials fallback */
    } finally {
      this.cdr.detectChanges();
    }
  }

  /* ─── Sidebar ─── */

  toggleSidebar(): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    this.isSidebarCollapsed = !this.isSidebarCollapsed;
    this.cdr.markForCheck();
  }

  selectNav(navId: string): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    this.activeNav = navId;
    this.applyFilter();
    this.cdr.markForCheck();
  }

  /** Open the compose dialog to start a brand-new secure thread with a contact. */
  onCompose(): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    this.composeOpen = true;
    this.composeEmail = '';
    this.composeName = '';
    this.composeMessage = '';
    this.composeError = '';
    this.composeLink = '';
    this.cdr.markForCheck();
  }

  closeCompose(): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    this.composeOpen = false;
    this.cdr.markForCheck();
  }

  /**
   * Start a new secure thread: invokes the 'Start Secure Thread' MJ Action (find-or-create
   * Person, mint thread + portal session + magic link, seed the first message), then shows the
   * magic-link URL for the staff member to deliver to the contact out-of-band.
   */
  async submitCompose(): Promise<void> {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    const email = this.composeEmail.trim();
    const message = this.composeMessage.trim();
    if (!email || !message || this.composeBusy) return;

    this.composeBusy = true;
    this.composeError = '';
    try {
      const actionId = await this.resolveActionId('Start Secure Thread');
      if (!actionId) {
        this.composeError = 'The compose action is not available in this environment.';
        return;
      }
      const client = new GraphQLActionClient(this.ProviderToUse as GraphQLDataProvider);
      const result = await client.RunAction(actionId, [
        { Name: 'ContactEmail', Value: email, Type: 'Input' },
        { Name: 'ContactName', Value: this.composeName.trim(), Type: 'Input' },
        { Name: 'FirstMessage', Value: message, Type: 'Input' },
      ]);
      if (!result?.Success) {
        this.composeError = result?.Message || 'Failed to start the secure thread.';
        return;
      }

      const token = this.extractOutputParams(result).find(p => p.Name === 'MagicLinkToken')?.Value as string | undefined;
      // Build a portal URL the staff member can send. The widget reads ?ml=<token>.
      this.composeLink = token ? `${this.portalBaseUrl()}/?ml=${encodeURIComponent(token)}` : '';
      void this.loadMessages(); // refresh inbox so the new thread's first message appears
    } catch (e) {
      console.error('Compose failed', e);
      this.composeError = 'Something went wrong. Please try again.';
    } finally {
      this.composeBusy = false;
      this.cdr.detectChanges();
    }
  }

  /** Copy the generated magic link to the clipboard. */
  copyComposeLink(): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    if (this.composeLink && navigator.clipboard) {
      void navigator.clipboard.writeText(this.composeLink);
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
  private portalBaseUrl(): string {
    const base = this.PortalBaseUrl || window.__SECURE_MESSAGING_PORTAL_URL__ || 'http://localhost:4400';
    return base.replace(/\/+$/, '');
  }

  /* ─── Search & Sort ─── */

  onSearch(): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    this.applyFilter();
  }

  clearSearch(): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    this.searchQuery = '';
    this.applyFilter();
  }

  toggleSort(mode: 'date' | 'sender' | 'status'): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    this.sortMode = mode;
    this.applyFilter();
  }

  selectWorkspace(key: string | null): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    // "All contacts" (null) clears the in-inbox filter.
    if (key === null) {
      this.activeWorkspace = null;
      this.applyFilter();
      return;
    }

    // A specific contact: if it resolves to a real PersonID, ask the coordinator/host to open
    // that contact's 360 workspace. Email-only groups (no PersonID) can't be workspace-scoped,
    // so they fall back to the original in-inbox filter behavior.
    const rep = this.messages.find(m => this.workspaceKeyOf(m) === key);
    if (rep?.personId && this.contactSelected.observed) {
      this.contactSelected.emit({
        contactId: rep.personId,
        contactName: rep.senderName,
        contactEmail: rep.senderEmail,
      });
      return;
    }

    this.activeWorkspace = this.activeWorkspace === key ? null : key;
    this.applyFilter();
  }

  applyFilter(): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    let result = [...this.messages];

    // Nav category filter (Inbox / Starred / Sent / Escalated / Documents / Archived / Trash).
    result = result.filter(m => this.matchesNavCategory(m));

    if (this.activeWorkspace) {
      result = result.filter(m => this.workspaceKeyOf(m) === this.activeWorkspace);
    }

    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      result = result.filter(
        m =>
          m.senderName.toLowerCase().includes(q) ||
          m.subject.toLowerCase().includes(q) ||
          m.preview.toLowerCase().includes(q)
      );
    }

    switch (this.sortMode) {
      case 'date':
        result.sort((a, b) => b.receivedAt.getTime() - a.receivedAt.getTime());
        break;
      case 'sender':
        result.sort((a, b) => a.senderName.localeCompare(b.senderName));
        break;
      case 'status':
        const order: Record<string, number> = { escalated: 0, new: 1, delivered: 2, replied: 3, system: 4 };
        result.sort((a, b) => {
          const aOrder = a.statusBadge ? (order[a.statusBadge.type] ?? 5) : 5;
          const bOrder = b.statusBadge ? (order[b.statusBadge.type] ?? 5) : 5;
          return aOrder - bOrder;
        });
        break;
    }

    this.filteredMessages = result;
  }

  /**
   * Whether a message belongs in the currently-selected left-nav category.
   * - inbox: everything from contacts (Inbound)
   * - sent: replies to contacts (Outbound)
   * - starred: user-starred messages
   * - escalated: messages whose status badge flags review (Failed)
   * - documents: threads that have a file request or an attachment
   * - archived: messages whose thread is archived
   * - trash: messages whose thread is soft-deleted
   *
   * Soft-deleted threads are hidden from every category EXCEPT 'trash'.
   * Archived threads are hidden from every category EXCEPT 'archived'.
   */
  private matchesNavCategory(m: SecureMessageItem): boolean {
    // Soft-delete is the outermost gate: a deleted thread shows ONLY in Trash.
    const deleted = !!m.threadId && this.deletedThreadIds.has(m.threadId);
    if (this.activeNav === 'trash') return deleted;
    if (deleted) return false;

    const archived = !!m.threadId && this.archivedThreadIds.has(m.threadId);
    if (this.activeNav === 'archived') return archived;
    if (archived) return false;

    switch (this.activeNav) {
      case 'inbox':
        return m.direction === 'Inbound';
      case 'sent':
        return m.direction === 'Outbound';
      case 'starred':
        return m.isStarred;
      case 'escalated':
        return m.statusBadge?.type === 'escalated';
      case 'documents':
        return m.attachmentCount > 0 || (!!m.threadId && this.fileRequestThreadIds.has(m.threadId));
      default:
        return true;
    }
  }

  /** Thread IDs that have at least one file request — drives the Documents nav category. */
  private fileRequestThreadIds = new Set<string>();
  /** Thread IDs whose conversation is archived — hidden from the inbox, shown under Archived. */
  private archivedThreadIds = new Set<string>();
  /** Thread IDs whose conversation is soft-deleted — hidden everywhere except Trash. */
  private deletedThreadIds = new Set<string>();

  /* ─── Message selection ─── */

  selectMessage(message: SecureMessageItem): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    this.selectedMessage = message;
    this.selectedInitials = this.computeInitials(message?.senderName || '');
    if (!message.isRead) {
      message.isRead = true;
      this.updateInboxCount();
      void this.persistRead(message);
    }
    this.replyText = '';
    this.closeActionPanel();
    this.closeAttachmentPreview();
    // Seed the conversation view with the clicked message, then load the full thread + attachments
    // in one batched/cached call via SecureMessagingEngineBase.LoadThreadWindow.
    this.threadMessages = message.threadId ? [message] : [];
    this.cdr.markForCheck();
    void this.loadSelectedThreadWindow(message);
  }

  /**
   * Load the selected message's thread window (messages + attachments) via
   * SecureMessagingEngineBase's bounded per-thread LRU cache (1 batched RunViews on cache miss,
   * 0 round-trips on cache hit, auto-invalidated on entity save/delete).
   */
  private async loadSelectedThreadWindow(message: SecureMessageItem): Promise<void> {
    if (!message.threadId) { this.threadMessages = [message]; return; }
    try {
      const windowData = await SecureMessagingEngineBase.Instance.LoadThreadWindow(message.threadId, {
        includeFileRequests: false,
        provider: this.ProviderToUse,
      });
      if (this.selectedMessage?.id !== message.id) return;
      this.threadMessages = windowData.messages.map(r => this.mapRowToMessageItem(r));
      const atts: MessageAttachment[] = windowData.files.map(r => ({
        id: r.ID,
        artifactId: r.ArtifactID ?? null,
        fileId: r.FileID,
        filename: r.Filename ?? 'file',
        contentType: r.ContentType ?? '',
        size: Number(r.Size ?? 0),
      }));
      message.attachments = atts;
      message.attachmentCount = atts.length;
      this.cdr.detectChanges();
    } catch (e) {
      console.error('Failed to load thread window', e);
    }
  }

  /**
   * Persist the read state to the owned SecureMessage record so it survives navigation/reload.
   * Only promotes a brand-new inbound message (Status 'New') to 'Read'; never overwrites a
   * 'Replied'/'Sent'/'Failed' status.
   */
  private async persistRead(message: SecureMessageItem): Promise<void> {
    try {
      const rec = await this.ProviderToUse.GetEntityObject<mjBizAppsSecureMessagingSecureMessageEntity>('MJ_BizApps_SecureMessaging: Secure Messages');
      if (!(await rec.Load(message.id))) return;
      if (rec.Status !== 'New') return;
      rec.Status = 'Read';
      await rec.Save();
    } catch (e) {
      console.error('Failed to persist read state', e);
    }
  }

  toggleStar(message: SecureMessageItem, event: Event): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    event.stopPropagation();
    message.isStarred = !message.isStarred;        // optimistic
    // If the Starred filter is active, the message may drop out of view — re-filter.
    if (this.activeNav === 'starred') this.applyFilter();
    void this.persistStar(message);
  }

  /** Persist a message's star state to the owned SecureMessage record so it survives reload. */
  private async persistStar(message: SecureMessageItem): Promise<void> {
    try {
      const rec = await this.ProviderToUse.GetEntityObject<mjBizAppsSecureMessagingSecureMessageEntity>('MJ_BizApps_SecureMessaging: Secure Messages');
      if (!(await rec.Load(message.id))) return;
      if (rec.IsStarred === message.isStarred) return;
      rec.IsStarred = message.isStarred;
      if (!(await rec.Save())) {
        console.error('Failed to persist star:', rec.LatestResult?.CompleteMessage);
        message.isStarred = !message.isStarred; // revert optimistic change on failure
      }
    } catch (e) {
      console.error('Failed to persist star', e);
    }
  }

  markAsRead(message: SecureMessageItem): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    if (!message.isRead) {
      message.isRead = true;
      this.updateInboxCount();
    }
  }

  /* ─── Detail actions (stubs for Phase 1) ─── */

  /**
   * Soft-delete (or restore) the selected message's conversation. Like Archive, this is a
   * thread-level flag on the PortalSession — but it's a SOFT delete: the thread is hidden
   * everywhere except Trash and is recoverable. Records are never hard-deleted (compliance).
   */
  async onDelete(): Promise<void> {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    const threadId = this.selectedMessage?.threadId;
    if (!threadId) return;
    const deleting = !this.deletedThreadIds.has(threadId);
    if (deleting && !confirm('Move this conversation to Trash? It will be hidden but can be restored.')) return;
    try {
      const rv = RunView.FromMetadataProvider(this.ProviderToUse);
      const res = await rv.RunView<mjBizAppsSecureMessagingSecureThreadEntity>({
        EntityName: 'MJ_BizApps_SecureMessaging: Secure Threads',
        ExtraFilter: `ID = '${threadId.replace(/'/g, "''")}'`,
        MaxRows: 1,
        ResultType: 'entity_object',
      });
      const thread = res.Success ? res.Results?.[0] : undefined;
      if (!thread) return;

      thread.IsDeleted = deleting;
      if (!(await thread.Save())) {
        console.error('Failed to update delete state:', thread.LatestResult?.CompleteMessage);
        return;
      }

      if (deleting) this.deletedThreadIds.add(threadId);
      else this.deletedThreadIds.delete(threadId);

      this.selectedMessage = null;
      this.threadMessages = [];
      this.updateInboxCount();
      this.applyFilter();
      this.cdr.detectChanges();
    } catch (e) {
      console.error('Delete/restore failed', e);
    }
  }

  /** Whether the currently-selected message's thread is archived (drives the Archive/Unarchive toggle). */
  get isSelectedArchived(): boolean {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    return !!this.selectedMessage?.threadId && this.archivedThreadIds.has(this.selectedMessage.threadId);
  }

  /** Whether the currently-selected message's thread is soft-deleted (drives the Delete/Restore toggle). */
  get isSelectedDeleted(): boolean {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    return !!this.selectedMessage?.threadId && this.deletedThreadIds.has(this.selectedMessage.threadId);
  }

  /**
   * Archive (or unarchive) the selected message's conversation. Archiving is a lifecycle status on
   * the SecureThread (Active ⇄ Archived) — a simple toggle on a record staff owns, done via the
   * typed entity directly (no Action needed; Izzy doesn't archive). The thread then drops out of
   * the inbox and appears under the Archived category.
   */
  async onArchive(): Promise<void> {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    const threadId = this.selectedMessage?.threadId;
    if (!threadId) return;
    const archiving = !this.archivedThreadIds.has(threadId);
    try {
      const rv = RunView.FromMetadataProvider(this.ProviderToUse);
      const res = await rv.RunView<mjBizAppsSecureMessagingSecureThreadEntity>({
        EntityName: 'MJ_BizApps_SecureMessaging: Secure Threads',
        ExtraFilter: `ID = '${threadId.replace(/'/g, "''")}'`,
        MaxRows: 1,
        ResultType: 'entity_object',
      });
      const thread = res.Success ? res.Results?.[0] : undefined;
      if (!thread) return;

      thread.Status = archiving ? 'Archived' : 'Active';
      if (!(await thread.Save())) {
        console.error('Failed to archive thread:', thread.LatestResult?.CompleteMessage);
        return;
      }

      if (archiving) this.archivedThreadIds.add(threadId);
      else this.archivedThreadIds.delete(threadId);

      // The archived thread leaves the current (non-archived) view; clear the detail pane.
      this.selectedMessage = null;
      this.threadMessages = [];
      this.updateInboxCount();
      this.applyFilter();
      this.cdr.detectChanges();
    } catch (e) {
      console.error('Archive failed', e);
    }
  }

  /**
   * Send a staff reply into the selected thread. Invokes the server-side 'Send Secure Message'
   * MJ Action (which persists the outbound row in Core's MessageStore + fires the notify hook),
   * then optimistically appends it to the conversation view. The contact's widget shows it on
   * its next load.
   */
  async onSendReply(): Promise<void> {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    const body = this.replyText.trim();
    const threadId = this.selectedMessage?.threadId;
    if (!body || !threadId || this.sendingReply) return;

    this.sendingReply = true;
    try {
      const actionId = await this.resolveActionId('Send Secure Message');
      if (!actionId) {
        console.error('Send Secure Message action is not available in this environment.');
        return;
      }
      const client = new GraphQLActionClient(this.ProviderToUse as GraphQLDataProvider);
      const result = await client.RunAction(actionId, [
        { Name: 'ThreadID', Value: threadId, Type: 'Input' },
        { Name: 'Content', Value: body, Type: 'Input' },
      ]);
      if (!result?.Success) {
        console.error('Failed to send reply:', result?.Message);
        return;
      }

      // Server-side Action wrote a new SecureMessage — invalidate this thread's cached window.
      SecureMessagingEngineBase.Instance.InvalidateThread(threadId);

      // Optimistically append the sent message to the open conversation.
      const me = this.ProviderToUse?.CurrentUser;
      this.threadMessages = [...this.threadMessages, {
        id: (this.extractOutputParams(result).find(p => p.Name === 'MessageID')?.Value as string) || `tmp-${threadId}-${this.threadMessages.length}`,
        senderName: me?.FirstLast || me?.Name || 'You',
        senderEmail: me?.Email || '',
        subject: '',
        preview: body,
        bodyText: body,
        receivedAt: new Date(),
        isRead: true,
        isStarred: false,
        isSecure: true,
        attachmentCount: 0,
        attachments: [],
        threadId,
        direction: 'Outbound',
      }];
      this.replyText = '';
      this.cdr.detectChanges();
    } catch (e) {
      console.error('Failed to send reply', e);
    } finally {
      this.sendingReply = false;
      this.cdr.detectChanges();
    }
  }

  /** Resolve an Action's ID by name via SecureMessagingEngineBase's cached action lookup. */
  private async resolveActionId(name: string): Promise<string | null> {
    return SecureMessagingEngineBase.Instance.ResolveActionId(name, undefined, this.ProviderToUse);
  }

  /**
   * Extract an MJ Action's OUTPUT params from a GraphQLActionClient result. Over GraphQL the
   * outputs arrive on `result.Result` (not `result.Params`), and CopyScalarsAndArrays may turn
   * the array into a numeric-keyed object — restore both shapes. (Canonical helper, mirrors
   * MJ's DatabaseDesigner service.)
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

  /* ─── File request / signature actions ─── */

  // The request/signature panel itself (state, pickers, submit) lives in the shared
  // SecureMessagingActionPanelComponent; these just toggle which mode it opens in.
  openRequestFiles(): void { this.actionPanel = 'request'; this.cdr.markForCheck(); }  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  openSendForSignature(): void { this.actionPanel = 'signature'; this.cdr.markForCheck(); }  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  closeActionPanel(): void { this.actionPanel = null; this.cdr.markForCheck(); }  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  /**
   * Routes clicking a thread attachment:
   * - Populated `MessageFile.ArtifactID` -> opens the in-place `<mj-secure-messaging-artifact-preview>` host.
   * - Null/empty `ArtifactID` -> falls back cleanly to standard file download.
   */
  openAttachment(att: MessageAttachment, event?: Event): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    const artifactId = att.artifactId?.trim() || null;
    if (artifactId) {
      this.previewTriggerElement =
        event?.currentTarget instanceof HTMLElement ? event.currentTarget : null;
      this.previewAttachment = { ...att, artifactId };
      this.cdr.detectChanges();
      return;
    }
    void this.downloadAttachment(att);
  }

  /** Closes the in-place artifact preview host while preserving thread scroll position. */
  closeAttachmentPreview(): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    if (!this.previewAttachment) return;
    this.previewAttachment = null;
    this.previewTriggerElement = null;
    this.cdr.detectChanges();
  }

  /** Executes standard download fallback when triggered from inside the preview host. */
  onPreviewDownloadRequested(): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    if (this.previewAttachment) {
      void this.downloadAttachment(this.previewAttachment);
    }
  }

  async downloadAttachment(att: MessageAttachment): Promise<void> {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    try {
      const rv = RunView.FromMetadataProvider(this.ProviderToUse);

      // 1. Reuse att.fileId from LoadThreadWindow when available; fall back to Message Files only if missing.
      let fileId = att.fileId ?? null;
      if (!fileId) {
        const linkResult = await rv.RunView<MessageFileLookupRow>({
          EntityName: 'MJ_BizApps_SecureMessaging: Message Files',
          ExtraFilter: `ID = '${this.esc(att.id)}'`,
          Fields: ['ID', 'FileID'],
          MaxRows: 1,
          ResultType: 'simple',
        });
        fileId = linkResult.Success && linkResult.Results?.length
          ? linkResult.Results[0].FileID
          : null;
      }
      if (!fileId) {
        console.error('No underlying file for attachment', att.id);
        return;
      }

      // 2. MJ: Files → ProviderID + ProviderKey (in parallel with lazy engine config warmup)
      const [fileResult] = await Promise.all([
        rv.RunView<FileRecordRow>({
          EntityName: 'MJ: Files',
          ExtraFilter: `ID = '${this.esc(fileId)}'`,
          Fields: ['ID', 'Name', 'ProviderID', 'ProviderKey'],
          MaxRows: 1,
          ResultType: 'simple',
        }),
        SecureMessagingEngineBase.Instance.Config(false, undefined, this.ProviderToUse),
      ]);
      if (!fileResult.Success || !fileResult.Results?.length) {
        console.error('File record not found', fileId);
        return;
      }
      const file = fileResult.Results[0];
      const providerId = file.ProviderID;
      const objectName = file.ProviderKey || file.Name;

      // 3. Resolve storage account from SecureMessagingEngineBase cache (CacheLocal: false)
      const acct = SecureMessagingEngineBase.Instance.FindStorageAccountByProviderId(providerId);
      if (!acct) {
        console.error('No storage account configured for provider', providerId);
        return;
      }

      // 4. Pre-auth download URL via the storage client, then open it
      const client = new GraphQLFileStorageClient(this.ProviderToUse as GraphQLDataProvider);
      const url = await client.CreatePreAuthDownloadUrl(acct.ID, objectName);
      if (url) {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
    } catch (e) {
      console.error('Failed to download attachment', e);
    }
  }

  /* ─── Helpers ─── */

  private esc(s: string): string { return (s || '').replace(/'/g, "''"); }
  private inList(ids: string[]): string { return ids.map(id => `'${this.esc(id)}'`).join(', ') || "''"; }

  /** Null-safe initials. Private — callers bind precomputed properties (userInitials /
   * selectedInitials) so the template never recomputes mid-CD (avoids NG0100). */
  private computeInitials(name: string): string {
    const parts = (name || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
  }

  formatTime(date: Date): string {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);

    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  formatDetailDate(date: Date): string {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  }

  getFileIcon(contentType: string): string {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    if (contentType.includes('pdf')) return 'fa-solid fa-file-pdf';
    if (contentType.includes('image')) return 'fa-solid fa-file-image';
    if (contentType.includes('spreadsheet') || contentType.includes('excel')) return 'fa-solid fa-file-excel';
    if (contentType.includes('word') || contentType.includes('document')) return 'fa-solid fa-file-word';
    return 'fa-solid fa-file';
  }

  formatFileSize(bytes: number): string {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  /* ─── Private helpers ─── */

  private updateInboxCount(): void {
    const setCount = (items: SecureMessageNavItem[], id: string, n: number) => {
      const item = items.find(i => i.id === id);
      if (item) item.count = n || undefined;
    };
    const unread = this.messages.filter(m => m.direction === 'Inbound' && !m.isRead).length;
    const escalated = this.messages.filter(m => m.statusBadge?.type === 'escalated').length;
    const docs = this.fileRequestThreadIds.size;
    this.unreadCount = unread;
    this.escalatedCount = escalated;
    this.documentCount = docs;
    // Inbox badge = unread inbound; Sent = outbound; Escalated = needs-review.
    setCount(this.primaryNavItems, 'inbox', unread);
    setCount(this.primaryNavItems, 'sent', this.messages.filter(m => m.direction === 'Outbound').length);
    setCount(this.categoryNavItems, 'documents', docs);
    setCount(this.categoryNavItems, 'archived', this.archivedThreadIds.size);
    setCount(this.categoryNavItems, 'trash', this.deletedThreadIds.size);
    setCount(this.categoryNavItems, 'escalated', escalated);
  }

  private async loadMessages(): Promise<void> {
    this.isLoading = true;
    this.fileRequestThreadIds = new Set<string>();
    this.archivedThreadIds = new Set<string>();
    this.deletedThreadIds = new Set<string>();
    try {
      const rv = RunView.FromMetadataProvider(this.ProviderToUse);
      // Collapse 4 independent sequential queries (messages, file-request threads, archived threads,
      // deleted threads) into ONE batched RunViews round-trip with explicit Fields projections.
      const [msgResult, fileReqResult, threadStatusResult] = await rv.RunViews([
        {
          EntityName: 'MJ_BizApps_SecureMessaging: Secure Messages',
          ExtraFilter: 'IsSecure=1',
          Fields: SECURE_MESSAGE_LIST_FIELDS,
          OrderBy: 'ReceivedAt DESC',
          MaxRows: 100,
          ResultType: 'simple',
        },
        {
          EntityName: 'MJ_BizApps_SecureMessaging: File Requests',
          Fields: ['ThreadID'],
          OrderBy: '__mj_CreatedAt DESC',
          MaxRows: 500,
          ResultType: 'simple',
        },
        {
          EntityName: 'MJ_BizApps_SecureMessaging: Secure Threads',
          ExtraFilter: `Status = 'Archived' OR IsDeleted = 1`,
          Fields: ['ID', 'Status', 'IsDeleted'],
          MaxRows: 1000,
          ResultType: 'simple',
        },
      ]);

      if (fileReqResult?.Success && fileReqResult.Results) {
        for (const r of fileReqResult.Results as FileRequestThreadRow[]) {
          if (r.ThreadID) this.fileRequestThreadIds.add(r.ThreadID);
        }
      }

      if (threadStatusResult?.Success && threadStatusResult.Results) {
        for (const r of threadStatusResult.Results as ThreadStatusRow[]) {
          if (!r.ID) continue;
          if (r.Status === 'Archived') this.archivedThreadIds.add(r.ID);
          if (r.IsDeleted) this.deletedThreadIds.add(r.ID);
        }
      }

      if (msgResult?.Success && msgResult.Results) {
        this.messages = (msgResult.Results as CachedSecureMessageRow[]).map(r => this.mapRowToMessageItem(r));
        await this.resolvePersonNames();
        this.buildWorkspaces();
        this.updateInboxCount();
      }
    } catch (e) {
      console.error('Failed to load secure messages', e);
    } finally {
      this.isLoading = false;
      this.applyFilter();
      // The load is async (outside Angular's initial CD pass), so re-render explicitly —
      // otherwise the list/badges/workspaces stay blank until the next user interaction.
      this.cdr.detectChanges();
      // Honor a pending focus request (deep-link or workspace→inbox jump) once data is present.
      if (this.focusThreadId) void this.tryFocusThread(this.focusThreadId);
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['focusThreadId'] && this.focusThreadId) {
      void this.tryFocusThread(this.focusThreadId);
    }
  }

  /**
   * Select the thread's message in the list; if it isn't in the currently-loaded set
   * (e.g. older/archived), load that one thread's newest message and select it.
   */
  private async tryFocusThread(threadId: string): Promise<void> {
    if (this.isLoading) return; // loadMessages() re-invokes this in its finally block
    let msg = this.messages.find(m => m.threadId === threadId);
    if (!msg) {
      const loaded = await this.loadSingleThreadMessage(threadId);
      if (loaded) {
        this.messages = [loaded, ...this.messages];
        this.applyFilter();
        msg = loaded;
      }
    }
    if (msg) this.selectMessage(msg);
  }

  /** Load the newest message for a single thread (for threads not in the main IsSecure list). */
  private async loadSingleThreadMessage(threadId: string): Promise<SecureMessageItem | null> {
    try {
      const rv = RunView.FromMetadataProvider(this.ProviderToUse);
      const result = await rv.RunView<CachedSecureMessageRow>({
        EntityName: 'MJ_BizApps_SecureMessaging: Secure Messages',
        ExtraFilter: `ThreadID = '${threadId.replace(/'/g, "''")}'`,
        Fields: SECURE_MESSAGE_LIST_FIELDS,
        OrderBy: 'ReceivedAt DESC',
        MaxRows: 1,
        ResultType: 'simple',
      });
      if (result.Success && result.Results && result.Results.length > 0) {
        return this.mapRowToMessageItem(result.Results[0]);
      }
    } catch (e) {
      console.error('Failed to load single thread message', e);
    }
    return null;
  }

  /**
   * Resolves friendly person names from the BizAppsCommon People entity for messages
   * that carry a PersonID (RLS-safe two-step entity read with chunked ID IN clauses).
   * Best-effort — falls back to the sender email on failure.
   */
  private async resolvePersonNames(): Promise<void> {
    const personIds = [...new Set(this.messages.map(m => m.personId).filter((id): id is string => !!id))];
    if (personIds.length === 0) return;

    try {
      const rv = RunView.FromMetadataProvider(this.ProviderToUse);
      const chunks: string[][] = [];
      for (let i = 0; i < personIds.length; i += PERSON_IN_CLAUSE_CHUNK_SIZE) {
        chunks.push(personIds.slice(i, i + PERSON_IN_CLAUSE_CHUNK_SIZE));
      }
      const batchResults = await rv.RunViews(
        chunks.map(chunk => ({
          EntityName: 'MJ_BizApps_Common: People',
          ExtraFilter: `ID IN (${this.inList(chunk)})`,
          Fields: ['ID', 'DisplayName', 'FirstName', 'LastName', 'Email'],
          ResultType: 'simple' as const,
        }))
      );
      const nameById = new Map<string, string>();
      for (const result of batchResults) {
        if (!result.Success || !result.Results) continue;
        for (const p of result.Results as PersonNameRow[]) {
          const display = p.DisplayName
            || [p.FirstName, p.LastName].filter(Boolean).join(' ').trim()
            || (p.Email ?? '');
          if (display) nameById.set(p.ID, display);
        }
      }
      for (const m of this.messages) {
        if (m.personId && nameById.has(m.personId)) {
          m.senderName = nameById.get(m.personId)!;
        }
      }
    } catch (e) {
      console.error('Failed to resolve person names', e);
    }
  }

  /** Builds the per-person workspace list from loaded messages. */
  private buildWorkspaces(): void {
    const byKey = new Map<string, WorkspaceNavItem>();
    for (const m of this.messages) {
      const key = m.personId || m.senderEmail || 'unknown';
      const existing = byKey.get(key);
      if (existing) {
        existing.count++;
      } else {
        byKey.set(key, { key, label: m.senderName || m.senderEmail || 'Unknown', count: 1 });
      }
    }
    this.workspaceNavItems = [...byKey.values()].sort((a, b) => a.label.localeCompare(b.label));
  }

  /** The key used to group a message into a workspace. */
  private workspaceKeyOf(m: SecureMessageItem): string {
    return m.personId || m.senderEmail || 'unknown';
  }

  statusBadgeTone(type: StatusBadge['type']): string {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    switch (type) {
      case 'escalated':
        return 'warning';
      case 'delivered':
        return 'success';
      case 'new':
      case 'replied':
        return 'info';
      default:
        return 'neutral';
    }
  }

  private stripMarkdownPreservingLines(content: string): string {
    return (content || '')
      .replace(/<[^>]*>/g, '')
      .replace(/```[^\n]*\n?([\s\S]*?)```/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/^\s{0,3}#{1,6}\s+/gm, '')
      .replace(/^\s{0,3}>\s?/gm, '')
      .replace(/(\*\*|__)(.*?)\1/g, '$2')
      .replace(/(\*|_)(.*?)\1/g, '$2')
      .trim();
  }

  private stripMarkdownPreview(content: string): string {
    return this.stripMarkdownPreservingLines(content)
      .replace(/\s+/g, ' ')
      .trim();
  }

  private mapRowToMessageItem(r: CachedSecureMessageRow): SecureMessageItem {
    const content = r.Content ?? '';
    const personId = r.PersonID || undefined;
    const status = r.Status ?? '';
    const direction = r.Direction ?? 'Inbound';
    const plainBody = this.stripMarkdownPreservingLines(content);
    return {
      id: r.ID,
      senderName: r.Sender ?? 'Unknown',
      senderEmail: r.Sender ?? '',
      personId,
      subject: r.Subject ?? '(no subject)',
      preview: this.stripMarkdownPreview(content).substring(0, 120),
      bodyText: plainBody,
      receivedAt: r.ReceivedAt instanceof Date ? r.ReceivedAt : new Date(r.ReceivedAt),
      isRead: status === 'Read' || status === 'Replied' || direction === 'Outbound',
      isStarred: Boolean(r.IsStarred),
      isSecure: Boolean(r.IsSecure),
      statusBadge: this.resolveStatusBadge(status, direction),
      attachmentCount: 0,
      attachments: [],
      threadId: r.ThreadID,
      direction: direction === 'Outbound' ? 'Outbound' : 'Inbound',
    };
  }

  /**
   * Map our owned SecureMessage Status/Direction onto the inbox status badge.
   * SecureMessage.Status values: 'New' | 'Read' | 'Replied' | 'Sent' | 'Failed'.
   */
  private resolveStatusBadge(
    status: string,
    direction: string
  ): StatusBadge | undefined {
    if (status === 'Failed') return { type: 'escalated', label: 'FAILED' };
    if (status === 'Replied') return { type: 'replied', label: 'REPLIED' };
    if (direction === 'Outbound' || status === 'Sent') return { type: 'delivered', label: 'DELIVERED' };
    if (!status || status === 'New') return { type: 'new', label: 'NEW' };
    return undefined;
  }

}