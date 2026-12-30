import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  Output,
  inject,
} from '@angular/core';
import { RunView } from '@memberjunction/core';
import { RegisterClass } from '@memberjunction/global';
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
  mjBizAppsSecureMessagingSecureMessageEntity,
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
  resolveWidgetBooleanSetting,
  resolveWidgetIntSetting,
  SECURE_MESSAGING_WIDGET_CATEGORY,
  SECURE_MESSAGING_WIDGET_SOURCE_APP,
  type SecureMessagingWidgetDiscoveryMetadata,
  type SecureMessagingWidgetSurface,
  type SecureMessagingWidgetTone,
  stripWidgetMarkdown,
} from './widget-shared';

/** Registered ClassFactory key for {@link SecureMessagingUnreadThreadsWidgetComponent}. */
export const SECURE_MESSAGING_UNREAD_THREADS_WIDGET_CLASS = 'SecureMessagingUnreadThreadsWidget';

/** Default maximum number of threads displayed in {@link SecureMessagingUnreadThreadsWidgetComponent}. */
export const DEFAULT_UNREAD_THREADS_MAX_ITEMS = 5;

/** Minimum allowed thread display count for widget settings. */
export const MIN_UNREAD_THREADS_MAX_ITEMS = 1;

/** Maximum allowed thread display count for widget settings. */
export const MAX_UNREAD_THREADS_MAX_ITEMS = 25;

/** Maximum rows fetched per RunView query when computing unread thread summaries. */
const THREAD_QUERY_LIMIT = 100;
const UNREAD_MESSAGE_QUERY_LIMIT = 200;

const UNREAD_THREADS_SUPPORTED_SURFACES: readonly SecureMessagingWidgetSurface[] = [
  'home',
  'dashboard',
  'desktop-widget',
];

const UNREAD_THREADS_USER_SETTINGS_KEY = 'mj.secureMessaging.widget.unreadThreads.v1';

/** Projected `MJ_BizApps_SecureMessaging: Secure Threads` row (`ResultType: 'simple'`). */
export interface UnreadWidgetThreadRow {
  ID: string;
  ContactID: string;
  Subject: string;
  Status: mjBizAppsSecureMessagingSecureThreadEntity['Status'];
  SourceChannel?: string | null;
  LastMessageAt?: Date | string | null;
}

/** Projected `MJ_BizApps_SecureMessaging: Secure Messages` row (`ResultType: 'simple'`). */
export interface UnreadWidgetMessageRow {
  ID: string;
  ThreadID: string;
  Sender: string;
  Subject?: string | null;
  Content: string;
  Status: mjBizAppsSecureMessagingSecureMessageEntity['Status'];
  Direction: mjBizAppsSecureMessagingSecureMessageEntity['Direction'];
  ReceivedAt: Date | string;
}

/** Display model for one thread row inside {@link SecureMessagingUnreadThreadsWidgetComponent}. */
export interface UnreadThreadWidgetItem {
  ID: string;
  Subject: string;
  SenderName: string;
  Preview: string;
  UnreadMessageCount: number;
  SourceChannel: string | null;
  RelativeTime: string;
  BadgeLabel: string;
  Tone: SecureMessagingWidgetTone;
}

/** Computed rollup summary produced by {@link BuildUnreadThreadsSummary}. */
export interface UnreadThreadsSummary {
  ActiveThreadCount: number;
  UnreadThreadCount: number;
  TotalUnreadMessages: number;
  AllItems: readonly UnreadThreadWidgetItem[];
  VisibleItems: readonly UnreadThreadWidgetItem[];
}

const BASE_UNREAD_THREADS_DISCOVERY = BuildWidgetDiscoveryFromCompiledClass(
  SECURE_MESSAGING_UNREAD_THREADS_WIDGET_CLASS,
  {
    Name: SECURE_MESSAGING_UNREAD_THREADS_WIDGET_CLASS,
    Title: 'Unread Threads',
    Description: 'Active secure messaging threads with unread client replies and recent message previews.',
    Icon: 'fa-solid fa-envelope-open-text',
    SupportedSurfaces: ['home', 'dashboard', 'desktop-widget'],
    DefaultSizeClass: 'md',
    DefaultColSpan: 6,
    DefaultRowSpan: 2,
    Properties: [
      {
        name: 'maxThreads',
        type: 'number',
        required: false,
        defaultValue: DEFAULT_UNREAD_THREADS_MAX_ITEMS,
        description: 'Maximum number of threads displayed in the widget.',
      },
      {
        name: 'showOnlyUnread',
        type: 'boolean',
        required: false,
        defaultValue: true,
        description: 'When true, displays only threads with unread inbound messages.',
      },
    ],
    SettingsSchema: {
      type: 'object',
      title: 'Unread Threads Settings',
      properties: {
        maxThreads: {
          type: 'integer',
          title: 'Maximum threads shown',
          minimum: MIN_UNREAD_THREADS_MAX_ITEMS,
          maximum: MAX_UNREAD_THREADS_MAX_ITEMS,
          default: DEFAULT_UNREAD_THREADS_MAX_ITEMS,
        },
        showOnlyUnread: {
          type: 'boolean',
          title: 'Show unread threads only',
          default: true,
        },
      },
      additionalProperties: false,
    },
  },
);

/** Canonical discovery metadata exposed by {@link SecureMessagingUnreadThreadsWidgetComponent}. */
export const SECURE_MESSAGING_UNREAD_THREADS_WIDGET_METADATA: SecureMessagingWidgetDiscoveryMetadata = {
  ...BASE_UNREAD_THREADS_DISCOVERY,
  SupportedSurfaces: UNREAD_THREADS_SUPPORTED_SURFACES,
  id: SECURE_MESSAGING_UNREAD_THREADS_WIDGET_CLASS,
  title: 'Unread Threads',
  description: 'Active secure messaging threads with unread client replies and recent message previews.',
  category: SECURE_MESSAGING_WIDGET_CATEGORY,
  icon: 'fa-solid fa-envelope-open-text',
  kind: 'compiled-angular',
  classRegistrationKey: SECURE_MESSAGING_UNREAD_THREADS_WIDGET_CLASS,
  supportedSurfaces: UNREAD_THREADS_SUPPORTED_SURFACES,
  defaultSizeClass: 'md',
  defaultSpan: {
    colSpan: 6,
    rowSpan: 2,
  },
  sourceApp: SECURE_MESSAGING_WIDGET_SOURCE_APP,
};

/** Pure rollup builder converting queried thread and unread-message rows into widget view models. */
export function BuildUnreadThreadsSummary(
  threads: readonly UnreadWidgetThreadRow[],
  unreadMessages: readonly UnreadWidgetMessageRow[],
  options: {
    maxThreads: number;
    showOnlyUnread: boolean;
    now?: Date;
  },
): UnreadThreadsSummary {
  const now = options.now ?? new Date();
  const messagesByThread = new Map<string, UnreadWidgetMessageRow[]>();

  for (const msg of unreadMessages) {
    if (!msg.ThreadID || msg.Direction !== 'Inbound' || msg.Status !== 'New') {
      continue;
    }
    const key = msg.ThreadID.toLowerCase();
    const bucket = messagesByThread.get(key);
    if (bucket) {
      bucket.push(msg);
    } else {
      messagesByThread.set(key, [msg]);
    }
  }

  let unreadThreadCount = 0;
  let totalUnreadMessages = 0;

  const items: UnreadThreadWidgetItem[] = threads.map((thread) => {
    const key = thread.ID.toLowerCase();
    const threadUnread = messagesByThread.get(key) ?? [];
    const unreadCount = threadUnread.length;
    if (unreadCount > 0) {
      unreadThreadCount += 1;
      totalUnreadMessages += unreadCount;
    }

    const latestUnread = threadUnread[0];
    const cleanSubject = stripWidgetMarkdown(thread.Subject) || 'Secure conversation';
    const cleanPreview = latestUnread ? stripWidgetMarkdown(latestUnread.Content).slice(0, 120) : '';
    const senderName = latestUnread?.Sender?.trim() || (thread.SourceChannel ? `${thread.SourceChannel} thread` : 'Secure portal');
    const relativeTime = formatWidgetRelativeTime(latestUnread?.ReceivedAt ?? thread.LastMessageAt, now);

    return {
      ID: thread.ID,
      Subject: cleanSubject,
      SenderName: senderName,
      Preview: cleanPreview,
      UnreadMessageCount: unreadCount,
      SourceChannel: thread.SourceChannel ?? null,
      RelativeTime: relativeTime,
      BadgeLabel: unreadCount > 0 ? `${unreadCount} unread` : 'Active',
      Tone: unreadCount > 0 ? 'warning' : 'neutral',
    };
  });

  items.sort((a, b) => {
    if (a.UnreadMessageCount > 0 && b.UnreadMessageCount === 0) return -1;
    if (a.UnreadMessageCount === 0 && b.UnreadMessageCount > 0) return 1;
    return b.UnreadMessageCount - a.UnreadMessageCount;
  });

  const filtered = options.showOnlyUnread ? items.filter((item) => item.UnreadMessageCount > 0) : items;
  const visible = filtered.slice(0, Math.max(1, options.maxThreads));

  return {
    ActiveThreadCount: threads.length,
    UnreadThreadCount: unreadThreadCount,
    TotalUnreadMessages: totalUnreadMessages,
    AllItems: items,
    VisibleItems: visible,
  };
}

/**
 * Compiled Angular dashboard widget surfacing unread Secure Messaging threads across
 * Home, Dashboard, and Desktop Widget host surfaces.
 */
@RegisterClass(BaseDashboardPart, SECURE_MESSAGING_UNREAD_THREADS_WIDGET_CLASS)
@Component({
  standalone: true,
  selector: 'mj-secure-messaging-unread-threads-widget',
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
  templateUrl: './unread-threads-widget.component.html',
  styleUrls: ['./unread-threads-widget.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SecureMessagingUnreadThreadsWidgetComponent extends BaseDashboardPart {
  /** Static discovery metadata consumed by `DiscoverCompiledWidgets` and OpenApp widget catalogs. */
  public static readonly WidgetDiscoveryMetadata: SecureMessagingWidgetDiscoveryMetadata =
    SECURE_MESSAGING_UNREAD_THREADS_WIDGET_METADATA;

  @Input() WidgetHostProps: WidgetHostProps | null = null;
  @Input() UserStateScope: string | null = null;
  @Input() MaxThreads: number = DEFAULT_UNREAD_THREADS_MAX_ITEMS;
  @Input() ShowOnlyUnread = true;
  @Output() UserSettingsChanged = new EventEmitter<JsonObject>();

  public ActiveThreadCount = 0;
  public UnreadThreadCount = 0;
  public TotalUnreadMessages = 0;
  public VisibleThreads: UnreadThreadWidgetItem[] = [];

  private loadedThreads: UnreadWidgetThreadRow[] = [];
  private loadedUnreadMessages: UnreadWidgetMessageRow[] = [];
  private loadGeneration = 0;
  private readonly navigationService = inject(NavigationService, { optional: true });

  constructor() {
    super(inject(ChangeDetectorRef));
  }

  /** Effective maximum number of rows rendered in the thread list. */
  public get EffectiveMaxThreads(): number {
    return resolveWidgetIntSetting(
      this.WidgetHostProps,
      readPanelConfigProps(this.Panel?.config),
      'maxThreads',
      this.MaxThreads,
      MIN_UNREAD_THREADS_MAX_ITEMS,
      MAX_UNREAD_THREADS_MAX_ITEMS,
    );
  }

  /** Effective toggle controlling whether read active threads are hidden. */
  public get EffectiveShowOnlyUnread(): boolean {
    return resolveWidgetBooleanSetting(
      this.WidgetHostProps,
      readPanelConfigProps(this.Panel?.config),
      'showOnlyUnread',
      this.ShowOnlyUnread,
    );
  }

  /** True when mounted on a compact surface (`desktop-widget`, `tray`, or `hostContext.isCompact`). */
  public get IsCompactSurface(): boolean {
    return isCompactWidgetSurface(this.WidgetHostProps);
  }

  protected override initialize(): void {
    queueMicrotask(() => {
      void this.loadContent();
    });
  }

  /** Queries active threads and unread inbound secure messages in one batched `RunViews` round-trip. */
  public async loadContent(): Promise<void> {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    const generation = ++this.loadGeneration;
    this.ErrorMessage = null;
    const provider = this.ProviderToUse;

    if (
      !canReadSecureMessagingEntity(provider, SECURE_MESSAGING_ENTITY_NAMES.SECURE_THREADS) ||
      !canReadSecureMessagingEntity(provider, SECURE_MESSAGING_ENTITY_NAMES.SECURE_MESSAGES)
    ) {
      this.loadedThreads = [];
      this.loadedUnreadMessages = [];
      this.applySummary();
      return;
    }

    this.IsLoading = true;
    this.cdr.markForCheck();

    try {
      const rv = RunView.FromMetadataProvider(provider);
      const [threadResult, messageResult] = await rv.RunViews([
        {
          EntityName: SECURE_MESSAGING_ENTITY_NAMES.SECURE_THREADS,
          ExtraFilter: "IsDeleted = 0 AND Status = 'Active'",
          Fields: ['ID', 'ContactID', 'Subject', 'Status', 'SourceChannel', 'LastMessageAt'],
          OrderBy: 'LastMessageAt DESC',
          MaxRows: THREAD_QUERY_LIMIT,
          ResultType: 'simple',
        },
        {
          EntityName: SECURE_MESSAGING_ENTITY_NAMES.SECURE_MESSAGES,
          ExtraFilter: "IsSecure = 1 AND Direction = 'Inbound' AND Status = 'New'",
          Fields: ['ID', 'ThreadID', 'Sender', 'Subject', 'Content', 'Status', 'Direction', 'ReceivedAt'],
          OrderBy: 'ReceivedAt DESC',
          MaxRows: UNREAD_MESSAGE_QUERY_LIMIT,
          ResultType: 'simple',
        },
      ]);

      if (generation !== this.loadGeneration) {
        return;
      }

      if (threadResult && !threadResult.Success) {
        this.ErrorMessage = threadResult.ErrorMessage || 'Unable to load secure messaging threads.';
        this.loadedThreads = [];
        this.loadedUnreadMessages = [];
      } else {
        this.loadedThreads = threadResult?.Success ? (threadResult.Results as UnreadWidgetThreadRow[]) : [];
        this.loadedUnreadMessages = messageResult?.Success ? (messageResult.Results as UnreadWidgetMessageRow[]) : [];
      }
      this.applySummary();
    } catch (err) {
      if (generation !== this.loadGeneration) {
        return;
      }
      this.ErrorMessage = err instanceof Error ? err.message : 'Unable to load unread threads.';
      this.loadedThreads = [];
      this.loadedUnreadMessages = [];
      this.applySummary();
    } finally {
      if (generation === this.loadGeneration) {
        this.IsLoading = false;
        this.cdr.markForCheck();
      }
    }
  }

  /** Toggles between unread-only and all-active thread views and persists via `WidgetHostProps` / `UserInfoEngine`. */
  public SetShowOnlyUnread(showOnlyUnread: boolean): void {
    this.ShowOnlyUnread = showOnlyUnread;
    const nextSettings: JsonObject = {
      ...(this.WidgetHostProps?.userSettings ?? {}),
      showOnlyUnread,
    };
    this.WidgetHostProps = persistWidgetSettings(
      this.WidgetHostProps,
      this.UserStateScope,
      UNREAD_THREADS_USER_SETTINGS_KEY,
      nextSettings,
      this.UserSettingsChanged,
    );
    this.applySummary();
    this.cdr.markForCheck();
  }

  /** Requests navigation to the clicked `Secure Threads` entity record. */
  public OnOpenThread(item: UnreadThreadWidgetItem): void {
    openWidgetEntityRecord({
      entityName: SECURE_MESSAGING_ENTITY_NAMES.SECURE_THREADS,
      recordId: item.ID,
      hasPanelNavListener: Boolean(this.Panel && this.NavigationRequested.observers.length > 0),
      requestPanelOpen: (entityName, recordId) => this.RequestOpenEntityRecord(entityName, recordId, 'view'),
      widgetHostProps: this.WidgetHostProps,
      navigationService: this.navigationService,
    });
  }

  private applySummary(): void {
    const summary = BuildUnreadThreadsSummary(this.loadedThreads, this.loadedUnreadMessages, {
      maxThreads: this.EffectiveMaxThreads,
      showOnlyUnread: this.EffectiveShowOnlyUnread,
    });
    this.ActiveThreadCount = summary.ActiveThreadCount;
    this.UnreadThreadCount = summary.UnreadThreadCount;
    this.TotalUnreadMessages = summary.TotalUnreadMessages;
    this.VisibleThreads = [...summary.VisibleItems];
  }
}

/**
 * Tree-shaking retention helper ensuring `@RegisterClass(BaseDashboardPart, 'SecureMessagingUnreadThreadsWidget')`
 * survives production bundler optimization.
 */
export function LoadSecureMessagingUnreadThreadsWidget(): void {
  void SecureMessagingUnreadThreadsWidgetComponent;
}
