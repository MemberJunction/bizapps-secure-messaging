import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  Output,
  inject,
} from '@angular/core';
import { RunView, RunViewParams } from '@memberjunction/core';
import { EscapeSQLString, RegisterClass } from '@memberjunction/global';
import type { JsonObject, WidgetHostProps } from '@memberjunction/interactive-component-types';
import {
  BaseDashboardPart,
  BuildWidgetDiscoveryFromCompiledClass,
} from '@memberjunction/ng-dashboard-viewer';
import { NavigationService } from '@memberjunction/ng-shared';
import {
  MJBadgeComponent,
  MJCardBodyDirective,
  MJCardComponent,
  MJCardHeaderDirective,
  MJIconComponent,
  MJMetricComponent,
  MJRowComponent,
  MJRowContentDirective,
  MJRowLeadingDirective,
  MJRowTrailingDirective,
  MJStatTileComponent,
  MJSurfaceComponent,
} from '@memberjunction/ui-primitives-core/angular';
import {
  mjBizAppsSecureMessagingFileRequestEntity,
  mjBizAppsSecureMessagingSecureThreadEntity,
  SECURE_MESSAGING_ENTITY_NAMES,
} from '@mj-biz-apps/secure-messaging-entities';
import {
  canReadSecureMessagingEntity,
  formatWidgetRelativeTime,
  isCompactWidgetSurface,
  openWidgetEntityRecord,
  persistWidgetSettings,
  readPanelConfigProps,
  resolveSecureMessagingEntityId,
  resolveWidgetEnumSetting,
  resolveWidgetIntSetting,
  SECURE_MESSAGING_WIDGET_CATEGORY,
  SECURE_MESSAGING_WIDGET_SOURCE_APP,
  type SecureMessagingWidgetDiscoveryMetadata,
  type SecureMessagingWidgetSurface,
  type SecureMessagingWidgetTone,
  stripWidgetMarkdown,
} from './widget-shared';

/** Registered ClassFactory key for {@link SecureMessagingActionQueueWidgetComponent}. */
export const SECURE_MESSAGING_ACTION_QUEUE_WIDGET_CLASS = 'SecureMessagingActionQueueWidget';

/** Default maximum number of pending queue items rendered in {@link SecureMessagingActionQueueWidgetComponent}. */
export const DEFAULT_ACTION_QUEUE_MAX_ITEMS = 6;

/** Minimum allowed queue item display count for widget settings. */
export const MIN_ACTION_QUEUE_MAX_ITEMS = 1;

/** Maximum allowed queue item display count for widget settings. */
export const MAX_ACTION_QUEUE_MAX_ITEMS = 25;

/** Core MJ entity name for e-signature requests linked to Secure Threads. */
export const MJ_SIGNATURE_REQUESTS_ENTITY_NAME = 'MJ: Signature Requests';

const ACTION_QUEUE_QUERY_LIMIT = 100;
const THREAD_LOOKUP_LIMIT = 200;
const DUE_SOON_WINDOW_MS = 48 * 60 * 60 * 1000;

/** Queue filter options persisted via `WidgetHostProps` / `UserInfoEngine`. */
export const ACTION_QUEUE_FILTER_KINDS = ['all', 'file-request', 'signature-request'] as const;

/** Filter union for {@link SecureMessagingActionQueueWidgetComponent}. */
export type ActionQueueFilterKind = (typeof ACTION_QUEUE_FILTER_KINDS)[number];

/** Discriminator for items in the unified Secure Messaging Action Queue. */
export type ActionQueueItemKind = 'file-request' | 'signature-request';

const ACTION_QUEUE_SUPPORTED_SURFACES: readonly SecureMessagingWidgetSurface[] = [
  'home',
  'dashboard',
  'mobile',
  'tray',
];

const ACTION_QUEUE_USER_SETTINGS_KEY = 'mj.secureMessaging.widget.actionQueue.v1';

/** Projected `MJ_BizApps_SecureMessaging: File Requests` row (`ResultType: 'simple'`). */
export interface ActionQueueFileRequestRow {
  ID: string;
  ThreadID: string;
  PortalSessionID: string;
  Title: string;
  Instructions?: string | null;
  Status: mjBizAppsSecureMessagingFileRequestEntity['Status'];
  DueAt?: Date | string | null;
  __mj_CreatedAt?: Date | string | null;
}

/** Projected `MJ: Signature Requests` row (`ResultType: 'simple'`). */
export interface ActionQueueSignatureRequestRow {
  ID: string;
  Name: string;
  Status: string;
  RecordID?: string | null;
  ExternalEnvelopeID?: string | null;
  __mj_CreatedAt?: Date | string | null;
}

/** Projected `MJ_BizApps_SecureMessaging: Secure Threads` row (`ResultType: 'simple'`). */
export interface ActionQueueThreadLookupRow {
  ID: string;
  Subject: string;
  Status: mjBizAppsSecureMessagingSecureThreadEntity['Status'];
}

/** Display model for one pending file or e-signature action rendered in the queue. */
export interface ActionQueueWidgetItem {
  Key: string;
  ID: string;
  EntityName: string;
  Kind: ActionQueueItemKind;
  Title: string;
  Subtitle: string;
  DueLabel: string;
  StatusLabel: string;
  Tone: SecureMessagingWidgetTone;
  IsOverdue: boolean;
  SortRank: number;
  TimestampMs: number;
}

/** Computed rollup summary produced by {@link BuildActionQueueSummary}. */
export interface ActionQueueSummary {
  TotalPendingCount: number;
  PendingFileRequestCount: number;
  PendingSignatureCount: number;
  OverdueCount: number;
  AllItems: readonly ActionQueueWidgetItem[];
  VisibleItems: readonly ActionQueueWidgetItem[];
}

const BASE_ACTION_QUEUE_DISCOVERY = BuildWidgetDiscoveryFromCompiledClass(
  SECURE_MESSAGING_ACTION_QUEUE_WIDGET_CLASS,
  {
    Name: SECURE_MESSAGING_ACTION_QUEUE_WIDGET_CLASS,
    Title: 'Action Queue',
    Description: 'Pending file requests and e-signature requests awaiting external completion or review.',
    Icon: 'fa-solid fa-shield-halved',
    SupportedSurfaces: ['home', 'dashboard', 'tray'],
    DefaultSizeClass: 'md',
    DefaultColSpan: 6,
    DefaultRowSpan: 2,
    Properties: [
      {
        name: 'maxItems',
        type: 'number',
        required: false,
        defaultValue: DEFAULT_ACTION_QUEUE_MAX_ITEMS,
        description: 'Maximum number of pending queue items displayed.',
      },
      {
        name: 'filterKind',
        type: 'string',
        required: false,
        defaultValue: 'all',
        description: 'Optional filter: all, file-request, or signature-request.',
      },
    ],
    SettingsSchema: {
      type: 'object',
      title: 'Action Queue Settings',
      properties: {
        maxItems: {
          type: 'integer',
          title: 'Maximum actions shown',
          minimum: MIN_ACTION_QUEUE_MAX_ITEMS,
          maximum: MAX_ACTION_QUEUE_MAX_ITEMS,
          default: DEFAULT_ACTION_QUEUE_MAX_ITEMS,
        },
        filterKind: {
          type: 'string',
          title: 'Queue filter',
          enum: [...ACTION_QUEUE_FILTER_KINDS],
          default: 'all',
        },
      },
      additionalProperties: false,
    },
  },
);

/** Canonical discovery metadata exposed by {@link SecureMessagingActionQueueWidgetComponent}. */
export const SECURE_MESSAGING_ACTION_QUEUE_WIDGET_METADATA: SecureMessagingWidgetDiscoveryMetadata = {
  ...BASE_ACTION_QUEUE_DISCOVERY,
  SupportedSurfaces: ACTION_QUEUE_SUPPORTED_SURFACES,
  id: SECURE_MESSAGING_ACTION_QUEUE_WIDGET_CLASS,
  title: 'Action Queue',
  description: 'Pending file requests and e-signature requests awaiting external completion or review.',
  category: SECURE_MESSAGING_WIDGET_CATEGORY,
  icon: 'fa-solid fa-shield-halved',
  kind: 'compiled-angular',
  classRegistrationKey: SECURE_MESSAGING_ACTION_QUEUE_WIDGET_CLASS,
  supportedSurfaces: ACTION_QUEUE_SUPPORTED_SURFACES,
  defaultSizeClass: 'md',
  defaultSpan: {
    colSpan: 6,
    rowSpan: 2,
  },
  sourceApp: SECURE_MESSAGING_WIDGET_SOURCE_APP,
};

/** Pure rollup builder converting pending file requests and signature requests into sorted queue items. */
export function BuildActionQueueSummary(
  fileRequests: readonly ActionQueueFileRequestRow[],
  signatureRequests: readonly ActionQueueSignatureRequestRow[],
  activeThreads: readonly ActionQueueThreadLookupRow[],
  options: {
    maxItems: number;
    filterKind: ActionQueueFilterKind;
    now?: Date;
  },
): ActionQueueSummary {
  const now = options.now ?? new Date();
  const nowMs = now.getTime();
  const threadSubjectById = new Map<string, string>();
  const hasThreadLookup = activeThreads.length > 0;

  for (const thread of activeThreads) {
    if (thread.ID) {
      threadSubjectById.set(thread.ID.toLowerCase(), stripWidgetMarkdown(thread.Subject) || 'Secure thread');
    }
  }

  const allItems: ActionQueueWidgetItem[] = [];
  let pendingFileCount = 0;
  let pendingSigCount = 0;
  let overdueCount = 0;

  for (const req of fileRequests) {
    if (req.Status !== 'Pending') {
      continue;
    }
    const threadKey = req.ThreadID ? req.ThreadID.toLowerCase() : '';
    if (hasThreadLookup && threadKey && !threadSubjectById.has(threadKey)) {
      continue;
    }
    pendingFileCount += 1;

    const dueDate = req.DueAt ? new Date(req.DueAt) : null;
    const dueMs = dueDate && !Number.isNaN(dueDate.getTime()) ? dueDate.getTime() : null;
    const isOverdue = dueMs !== null && dueMs < nowMs;
    const isDueSoon = !isOverdue && dueMs !== null && dueMs - nowMs <= DUE_SOON_WINDOW_MS;
    if (isOverdue) {
      overdueCount += 1;
    }

    const threadTitle = threadKey ? threadSubjectById.get(threadKey) : undefined;
    const dueLabel = dueDate && dueMs !== null
      ? (isOverdue ? `Overdue (${formatWidgetRelativeTime(dueDate, now).replace(' ago', '')})` : `Due ${dueDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`)
      : formatWidgetRelativeTime(req.__mj_CreatedAt, now);

    const tone: SecureMessagingWidgetTone = isOverdue ? 'error' : isDueSoon ? 'warning' : 'info';
    const statusLabel = isOverdue ? 'Overdue' : isDueSoon ? 'Due Soon' : 'Pending';
    const sortRank = isOverdue ? 0 : isDueSoon ? 1 : 2;
    const createdMs = req.__mj_CreatedAt ? new Date(req.__mj_CreatedAt).getTime() : nowMs;

    allItems.push({
      Key: `file:${req.ID}`,
      ID: req.ID,
      EntityName: SECURE_MESSAGING_ENTITY_NAMES.FILE_REQUESTS,
      Kind: 'file-request',
      Title: stripWidgetMarkdown(req.Title) || 'File request',
      Subtitle: threadTitle ? `File request · ${threadTitle}` : 'File request',
      DueLabel: dueLabel,
      StatusLabel: statusLabel,
      Tone: tone,
      IsOverdue: isOverdue,
      SortRank: sortRank,
      TimestampMs: dueMs ?? (Number.isNaN(createdMs) ? nowMs : createdMs),
    });
  }

  for (const sig of signatureRequests) {
    const statusLower = (sig.Status || '').trim().toLowerCase();
    if (statusLower === 'signed' || statusLower === 'completed' || statusLower === 'declined' || statusLower === 'voided') {
      continue;
    }
    const threadKey = sig.RecordID ? sig.RecordID.toLowerCase() : '';
    if (hasThreadLookup && threadKey && !threadSubjectById.has(threadKey)) {
      continue;
    }
    pendingSigCount += 1;

    const threadTitle = threadKey ? threadSubjectById.get(threadKey) : undefined;
    const statusLabel = statusLower === 'draft' ? 'Draft' : 'Awaiting sig';
    const tone: SecureMessagingWidgetTone = statusLower === 'draft' ? 'neutral' : 'warning';
    const createdMs = sig.__mj_CreatedAt ? new Date(sig.__mj_CreatedAt).getTime() : nowMs;

    allItems.push({
      Key: `sig:${sig.ID}`,
      ID: sig.ID,
      EntityName: MJ_SIGNATURE_REQUESTS_ENTITY_NAME,
      Kind: 'signature-request',
      Title: stripWidgetMarkdown(sig.Name) || 'Signature request',
      Subtitle: threadTitle ? `Signature · ${threadTitle}` : 'Signature request',
      DueLabel: formatWidgetRelativeTime(sig.__mj_CreatedAt, now),
      StatusLabel: statusLabel,
      Tone: tone,
      IsOverdue: false,
      SortRank: statusLower === 'draft' ? 3 : 2,
      TimestampMs: Number.isNaN(createdMs) ? nowMs : createdMs,
    });
  }

  allItems.sort((a, b) => {
    if (a.SortRank !== b.SortRank) {
      return a.SortRank - b.SortRank;
    }
    return a.TimestampMs - b.TimestampMs;
  });

  const filtered = options.filterKind === 'all'
    ? allItems
    : allItems.filter((item) => item.Kind === options.filterKind);
  const visible = filtered.slice(0, Math.max(1, options.maxItems));

  return {
    TotalPendingCount: pendingFileCount + pendingSigCount,
    PendingFileRequestCount: pendingFileCount,
    PendingSignatureCount: pendingSigCount,
    OverdueCount: overdueCount,
    AllItems: allItems,
    VisibleItems: visible,
  };
}

/**
 * Compiled Angular dashboard widget displaying pending Secure Messaging file requests and
 * e-signature actions across Home, Dashboard, Mobile, and Tray surfaces.
 */
@RegisterClass(BaseDashboardPart, SECURE_MESSAGING_ACTION_QUEUE_WIDGET_CLASS)
@Component({
  standalone: true,
  selector: 'mj-secure-messaging-action-queue-widget',
  imports: [
    MJSurfaceComponent,
    MJCardComponent,
    MJCardHeaderDirective,
    MJCardBodyDirective,
    MJStatTileComponent,
    MJMetricComponent,
    MJBadgeComponent,
    MJRowComponent,
    MJRowLeadingDirective,
    MJRowContentDirective,
    MJRowTrailingDirective,
    MJIconComponent,
  ],
  templateUrl: './action-queue-widget.component.html',
  styleUrls: ['./action-queue-widget.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SecureMessagingActionQueueWidgetComponent extends BaseDashboardPart {
  /** Static discovery metadata consumed by `DiscoverCompiledWidgets` and OpenApp widget catalogs. */
  public static readonly WidgetDiscoveryMetadata: SecureMessagingWidgetDiscoveryMetadata =
    SECURE_MESSAGING_ACTION_QUEUE_WIDGET_METADATA;

  @Input() WidgetHostProps: WidgetHostProps | null = null;
  @Input() UserStateScope: string | null = null;
  @Input() MaxItems: number = DEFAULT_ACTION_QUEUE_MAX_ITEMS;
  @Input() FilterKind: ActionQueueFilterKind = 'all';
  @Output() UserSettingsChanged = new EventEmitter<JsonObject>();

  public TotalPendingCount = 0;
  public PendingFileRequestCount = 0;
  public PendingSignatureCount = 0;
  public OverdueCount = 0;
  public VisibleActions: ActionQueueWidgetItem[] = [];

  private loadedFileRequests: ActionQueueFileRequestRow[] = [];
  private loadedSignatureRequests: ActionQueueSignatureRequestRow[] = [];
  private loadedThreads: ActionQueueThreadLookupRow[] = [];
  private loadGeneration = 0;
  private readonly navigationService = inject(NavigationService, { optional: true });

  constructor() {
    super(inject(ChangeDetectorRef));
  }

  /** Effective maximum number of rows rendered in the queue. */
  public get EffectiveMaxItems(): number {
    return resolveWidgetIntSetting(
      this.WidgetHostProps,
      readPanelConfigProps(this.Panel?.config),
      'maxItems',
      this.MaxItems,
      MIN_ACTION_QUEUE_MAX_ITEMS,
      MAX_ACTION_QUEUE_MAX_ITEMS,
    );
  }

  /** Effective queue filter (`'all'`, `'file-request'`, or `'signature-request'`). */
  public get EffectiveFilterKind(): ActionQueueFilterKind {
    return resolveWidgetEnumSetting(
      this.WidgetHostProps,
      readPanelConfigProps(this.Panel?.config),
      'filterKind',
      ACTION_QUEUE_FILTER_KINDS,
      this.FilterKind,
    );
  }

  /** True when mounted on a compact surface (`mobile`, `tray`, `desktop-widget`, `companion`, or `hostContext.isCompact`). */
  public get IsCompactSurface(): boolean {
    return isCompactWidgetSurface(this.WidgetHostProps);
  }

  protected override initialize(): void {
    queueMicrotask(() => {
      void this.loadContent();
    });
  }

  /** Queries pending file requests, active threads, and optional signature requests in a single batched `RunViews` call. */
  public async loadContent(): Promise<void> {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    const generation = ++this.loadGeneration;
    this.ErrorMessage = null;
    const provider = this.ProviderToUse;

    const canReadFiles = canReadSecureMessagingEntity(provider, SECURE_MESSAGING_ENTITY_NAMES.FILE_REQUESTS);
    const canReadThreads = canReadSecureMessagingEntity(provider, SECURE_MESSAGING_ENTITY_NAMES.SECURE_THREADS);
    const threadsEntityId = resolveSecureMessagingEntityId(provider, SECURE_MESSAGING_ENTITY_NAMES.SECURE_THREADS);
    const canReadSignatures =
      Boolean(threadsEntityId) &&
      canReadSecureMessagingEntity(provider, MJ_SIGNATURE_REQUESTS_ENTITY_NAME);

    if (!canReadFiles && !canReadSignatures) {
      this.loadedFileRequests = [];
      this.loadedSignatureRequests = [];
      this.loadedThreads = [];
      this.applySummary();
      return;
    }

    this.IsLoading = true;
    this.cdr.markForCheck();

    try {
      const views: RunViewParams[] = [];
      let fileReqIdx = -1;
      let threadIdx = -1;
      let sigIdx = -1;

      if (canReadFiles) {
        fileReqIdx = views.length;
        views.push({
          EntityName: SECURE_MESSAGING_ENTITY_NAMES.FILE_REQUESTS,
          ExtraFilter: "Status = 'Pending'",
          Fields: ['ID', 'ThreadID', 'PortalSessionID', 'Title', 'Instructions', 'Status', 'DueAt', '__mj_CreatedAt'],
          OrderBy: 'DueAt ASC, __mj_CreatedAt DESC',
          MaxRows: ACTION_QUEUE_QUERY_LIMIT,
          ResultType: 'simple',
        });
      }

      if (canReadThreads) {
        threadIdx = views.length;
        views.push({
          EntityName: SECURE_MESSAGING_ENTITY_NAMES.SECURE_THREADS,
          ExtraFilter: "IsDeleted = 0 AND Status = 'Active'",
          Fields: ['ID', 'Subject', 'Status'],
          OrderBy: 'LastMessageAt DESC',
          MaxRows: THREAD_LOOKUP_LIMIT,
          ResultType: 'simple',
        });
      }

      if (canReadSignatures && threadsEntityId) {
        sigIdx = views.length;
        views.push({
          EntityName: MJ_SIGNATURE_REQUESTS_ENTITY_NAME,
          ExtraFilter: `EntityID = '${EscapeSQLString(threadsEntityId)}' AND Status IN ('Draft', 'Sent', 'Pending', 'Viewed')`,
          Fields: ['ID', 'Name', 'Status', 'RecordID', 'ExternalEnvelopeID', '__mj_CreatedAt'],
          OrderBy: '__mj_CreatedAt DESC',
          MaxRows: ACTION_QUEUE_QUERY_LIMIT,
          ResultType: 'simple',
        });
      }

      const rv = RunView.FromMetadataProvider(provider);
      const results = await rv.RunViews(views);

      if (generation !== this.loadGeneration) {
        return;
      }

      const fileRes = fileReqIdx >= 0 ? results[fileReqIdx] : undefined;
      if (fileRes && !fileRes.Success) {
        this.ErrorMessage = fileRes.ErrorMessage || 'Unable to load pending action queue.';
        this.loadedFileRequests = [];
        this.loadedSignatureRequests = [];
        this.loadedThreads = [];
      } else {
        this.loadedFileRequests = fileRes?.Success ? (fileRes.Results as ActionQueueFileRequestRow[]) : [];
        this.loadedThreads =
          threadIdx >= 0 && results[threadIdx]?.Success
            ? (results[threadIdx].Results as ActionQueueThreadLookupRow[])
            : [];
        this.loadedSignatureRequests =
          sigIdx >= 0 && results[sigIdx]?.Success
            ? (results[sigIdx].Results as ActionQueueSignatureRequestRow[])
            : [];
      }
      this.applySummary();
    } catch (err) {
      if (generation !== this.loadGeneration) {
        return;
      }
      this.ErrorMessage = err instanceof Error ? err.message : 'Unable to load action queue.';
      this.loadedFileRequests = [];
      this.loadedSignatureRequests = [];
      this.loadedThreads = [];
      this.applySummary();
    } finally {
      if (generation === this.loadGeneration) {
        this.IsLoading = false;
        this.cdr.markForCheck();
      }
    }
  }

  /** Switches the queue filter (`all` | `file-request` | `signature-request`) and persists via `WidgetHostProps` / `UserInfoEngine`. */
  public SetFilterKind(filterKind: ActionQueueFilterKind): void {
    this.FilterKind = filterKind;
    const nextSettings: JsonObject = {
      ...(this.WidgetHostProps?.userSettings ?? {}),
      filterKind,
    };
    this.WidgetHostProps = persistWidgetSettings(
      this.WidgetHostProps,
      this.UserStateScope,
      ACTION_QUEUE_USER_SETTINGS_KEY,
      nextSettings,
      this.UserSettingsChanged,
    );
    this.applySummary();
    this.cdr.markForCheck();
  }

  /** Requests navigation to the clicked File Request or Signature Request entity record. */
  public OnOpenAction(item: ActionQueueWidgetItem): void {
    openWidgetEntityRecord({
      entityName: item.EntityName,
      recordId: item.ID,
      hasPanelNavListener: Boolean(this.Panel && this.NavigationRequested.observers.length > 0),
      requestPanelOpen: (entityName, recordId) => this.RequestOpenEntityRecord(entityName, recordId, 'view'),
      widgetHostProps: this.WidgetHostProps,
      navigationService: this.navigationService,
    });
  }

  private applySummary(): void {
    const summary = BuildActionQueueSummary(
      this.loadedFileRequests,
      this.loadedSignatureRequests,
      this.loadedThreads,
      {
        maxItems: this.EffectiveMaxItems,
        filterKind: this.EffectiveFilterKind,
      },
    );
    this.TotalPendingCount = summary.TotalPendingCount;
    this.PendingFileRequestCount = summary.PendingFileRequestCount;
    this.PendingSignatureCount = summary.PendingSignatureCount;
    this.OverdueCount = summary.OverdueCount;
    this.VisibleActions = [...summary.VisibleItems];
  }
}

/**
 * Tree-shaking retention helper ensuring `@RegisterClass(BaseDashboardPart, 'SecureMessagingActionQueueWidget')`
 * survives production bundler optimization.
 */
export function LoadSecureMessagingActionQueueWidget(): void {
  void SecureMessagingActionQueueWidgetComponent;
}
