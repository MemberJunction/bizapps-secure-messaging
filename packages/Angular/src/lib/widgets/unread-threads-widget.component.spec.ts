// @vitest-environment jsdom
import '@angular/compiler';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ɵresolveComponentResources as resolveComponentResources } from '@angular/core';
import { TestBed, getTestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import {
  EntityInfo,
  IMetadataProvider,
  RunView,
  RunViewParams,
  RunViewResult,
  UserInfo,
} from '@memberjunction/core';
import { MJGlobal } from '@memberjunction/global';
import { UserInfoEngine } from '@memberjunction/core-entities';
import type { JsonObject, WidgetHostProps } from '@memberjunction/interactive-component-types';
import { BaseDashboardPart, DiscoverCompiledWidgets } from '@memberjunction/ng-dashboard-viewer';
import { SECURE_MESSAGING_ENTITY_NAMES } from '@mj-biz-apps/secure-messaging-entities';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { LoadSecureMessagingWidgets } from './index';
import {
  BuildUnreadThreadsSummary,
  SECURE_MESSAGING_UNREAD_THREADS_WIDGET_CLASS,
  SecureMessagingUnreadThreadsWidgetComponent,
  type UnreadWidgetMessageRow,
  type UnreadWidgetThreadRow,
} from './unread-threads-widget.component';

const CURRENT_DIR = dirname(fileURLToPath(import.meta.url));

beforeAll(() => {
  const testBed = getTestBed();
  if (!testBed.platform) {
    testBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
  }
});

afterEach(() => {
  vi.restoreAllMocks();
  TestBed.resetTestingModule();
  document.body.innerHTML = '';
});

interface MockEntityConfig {
  id: string;
  name: string;
  canRead: boolean;
}

function createMockProvider(entities: readonly MockEntityConfig[]): IMetadataProvider {
  const user = new UserInfo(null, {
    ID: 'user-widget-1',
    Name: 'Elena Vance',
    Email: 'elena@example.org',
  });
  const entityInfos: EntityInfo[] = entities.map((cfg) => {
    const info = new EntityInfo({ ID: cfg.id, Name: cfg.name });
    vi.spyOn(info, 'GetUserPermisions').mockReturnValue({
      CanRead: cfg.canRead,
      CanCreate: false,
      CanUpdate: false,
      CanDelete: false,
    });
    return info;
  });

  return {
    CurrentUser: user,
    Entities: entityInfos,
    EntityByName: (name: string) => entityInfos.find((entry) => entry.Name === name),
  } as IMetadataProvider;
}

class StubRunView extends RunView {
  constructor(
    private readonly handler: (views: RunViewParams[]) => Promise<RunViewResult<Record<string, string | number | boolean | null>>[]>,
  ) {
    super(null);
  }

  public override async RunViews<T = Record<string, string | number | boolean | null>>(
    params: RunViewParams[],
  ): Promise<RunViewResult<T>[]> {
    return (await this.handler(params)) as RunViewResult<T>[];
  }
}

function createWidgetHostProps(overrides: Partial<WidgetHostProps> = {}): WidgetHostProps {
  return {
    componentRole: 'widget',
    surface: 'home',
    placementId: 'placement-unread-1',
    sizeClass: 'md',
    hostContext: {
      userId: 'user-widget-1',
      themeMode: 'light',
      isCompact: false,
    },
    userSettings: {},
    onOpenRecord: vi.fn(),
    onInvokeAction: vi.fn(async () => ({ success: true })),
    onNotify: vi.fn(),
    onSaveUserSettings: vi.fn(),
    ...overrides,
  };
}

async function createCompiledWidgetFixture() {
  await resolveComponentResources(async (url) => readFileSync(resolve(CURRENT_DIR, url), 'utf8'));
  TestBed.configureTestingModule({
    imports: [SecureMessagingUnreadThreadsWidgetComponent],
  });
  await TestBed.compileComponents();
  return TestBed.createComponent(SecureMessagingUnreadThreadsWidgetComponent);
}

describe('SecureMessagingUnreadThreadsWidgetComponent', () => {
  it('registers under BaseDashboardPart and exposes complete WidgetDiscoveryMetadata', () => {
    LoadSecureMessagingWidgets();

    const registration = MJGlobal.Instance.ClassFactory.GetRegistration(
      BaseDashboardPart,
      SECURE_MESSAGING_UNREAD_THREADS_WIDGET_CLASS,
    );
    expect(registration).toBeDefined();
    expect(registration?.SubClass).toBe(SecureMessagingUnreadThreadsWidgetComponent);

    const discovered = DiscoverCompiledWidgets(BaseDashboardPart);
    const match = discovered.find(
      (entry) => entry.CompiledWidgetClassName === SECURE_MESSAGING_UNREAD_THREADS_WIDGET_CLASS,
    );
    expect(match).toBeDefined();

    const meta = SecureMessagingUnreadThreadsWidgetComponent.WidgetDiscoveryMetadata;
    expect(meta.id).toBe('SecureMessagingUnreadThreadsWidget');
    expect(meta.WidgetId).toBe('SecureMessagingUnreadThreadsWidget');
    expect(meta.CompiledWidgetClassName).toBe('SecureMessagingUnreadThreadsWidget');
    expect(meta.classRegistrationKey).toBe('SecureMessagingUnreadThreadsWidget');
    expect(meta.Kind).toBe('compiled-angular');
    expect(meta.kind).toBe('compiled-angular');
    expect(meta.Icon).toBe('fa-solid fa-envelope-open-text');
    expect(meta.icon).toBe('fa-solid fa-envelope-open-text');
    expect(meta.SupportedSurfaces).toEqual(['home', 'dashboard', 'desktop-widget']);
    expect(meta.supportedSurfaces).toEqual(['home', 'dashboard', 'desktop-widget']);
    expect(meta.sourceApp).toBe('Secure Messaging');
    expect(meta.category).toBe('Secure Messaging');
    expect(meta.title).toBe('Unread Threads');
    expect(meta.defaultSpan).toEqual({ colSpan: 6, rowSpan: 2 });
    expect(meta.SettingsSchema?.properties?.['maxThreads']).toBeDefined();
    expect(meta.SettingsSchema?.properties?.['showOnlyUnread']).toBeDefined();
  });

  it('BuildUnreadThreadsSummary strips Markdown, counts unread totals, and enforces caps', () => {
    const threads: UnreadWidgetThreadRow[] = [
      {
        ID: 'thread-1',
        ContactID: 'person-1',
        Subject: '### **Q4 Audit** [Package](https://example.org)',
        Status: 'Active',
        SourceChannel: null,
        LastMessageAt: '2026-11-29T18:00:00Z',
      },
      {
        ID: 'thread-2',
        ContactID: 'person-2',
        Subject: 'Tax Return Confirmation',
        Status: 'Active',
        SourceChannel: 'Email',
        LastMessageAt: '2026-11-28T10:00:00Z',
      },
    ];
    const unread: UnreadWidgetMessageRow[] = [
      {
        ID: 'msg-1',
        ThreadID: 'thread-1',
        Sender: 'Avery Chen',
        Subject: 'Q4 Audit',
        Content: '## Uploaded\nPlease review **Exhibit B** (`signed.pdf`).',
        Status: 'New',
        Direction: 'Inbound',
        ReceivedAt: '2026-11-29T18:00:00Z',
      },
      {
        ID: 'msg-2',
        ThreadID: 'thread-1',
        Sender: 'Avery Chen',
        Subject: 'Q4 Audit',
        Content: 'Also attached schedule K-1.',
        Status: 'New',
        Direction: 'Inbound',
        ReceivedAt: '2026-11-29T17:50:00Z',
      },
    ];

    const unreadOnly = BuildUnreadThreadsSummary(threads, unread, {
      maxThreads: 5,
      showOnlyUnread: true,
      now: new Date('2026-11-29T18:30:00Z'),
    });
    expect(unreadOnly.ActiveThreadCount).toBe(2);
    expect(unreadOnly.UnreadThreadCount).toBe(1);
    expect(unreadOnly.TotalUnreadMessages).toBe(2);
    expect(unreadOnly.VisibleItems).toHaveLength(1);
    expect(unreadOnly.VisibleItems[0].Subject).toBe('Q4 Audit Package');
    expect(unreadOnly.VisibleItems[0].Preview).toBe('Uploaded Please review Exhibit B (signed.pdf).');
    expect(unreadOnly.VisibleItems[0].BadgeLabel).toBe('2 unread');

    const allActive = BuildUnreadThreadsSummary(threads, unread, {
      maxThreads: 1,
      showOnlyUnread: false,
      now: new Date('2026-11-29T18:30:00Z'),
    });
    expect(allActive.VisibleItems).toHaveLength(1);
    expect(allActive.AllItems).toHaveLength(2);
  });

  it('renders populated state with MJ UI Primitives and handles row open + toggle persistence', async () => {
    const provider = createMockProvider([
      { id: 'ent-threads', name: SECURE_MESSAGING_ENTITY_NAMES.SECURE_THREADS, canRead: true },
      { id: 'ent-messages', name: SECURE_MESSAGING_ENTITY_NAMES.SECURE_MESSAGES, canRead: true },
    ]);

    const capturedBatches: RunViewParams[][] = [];
    vi.spyOn(RunView, 'FromMetadataProvider').mockReturnValue(
      new StubRunView(async (views) => {
        capturedBatches.push(views);
        return [
          {
            Success: true,
            Results: [
              {
                ID: 'thread-unread-1',
                ContactID: 'c-1',
                Subject: '**W-9 Form** Review',
                Status: 'Active',
                SourceChannel: null,
                LastMessageAt: '2026-11-29T19:00:00Z',
              },
              {
                ID: 'thread-read-2',
                ContactID: 'c-2',
                Subject: 'Onboarding Checklist',
                Status: 'Active',
                SourceChannel: null,
                LastMessageAt: '2026-11-28T19:00:00Z',
              },
            ],
            UserViewID: '',
            RowCount: 2,
            TotalRowCount: 2,
            ExecutionTime: 1,
            ErrorMessage: '',
          },
          {
            Success: true,
            Results: [
              {
                ID: 'msg-100',
                ThreadID: 'thread-unread-1',
                Sender: 'Jordan Mercer',
                Subject: 'W-9 Form Review',
                Content: '### Updated PDF\nUploaded **signed W-9**.',
                Status: 'New',
                Direction: 'Inbound',
                ReceivedAt: '2026-11-29T19:00:00Z',
              },
            ],
            UserViewID: '',
            RowCount: 1,
            TotalRowCount: 1,
            ExecutionTime: 1,
            ErrorMessage: '',
          },
        ];
      }),
    );

    const fixture = await createCompiledWidgetFixture();
    const component = fixture.componentInstance;
    const hostProps = createWidgetHostProps({ surface: 'home' });
    component.Provider = provider;
    component.WidgetHostProps = hostProps;

    const settingsEvents: JsonObject[] = [];
    component.UserSettingsChanged.subscribe((val) => settingsEvents.push(val));

    await component.loadContent();
    fixture.detectChanges();

    expect(capturedBatches).toHaveLength(1);
    expect(capturedBatches[0]).toHaveLength(2);
    expect(capturedBatches[0][0].ResultType).toBe('simple');
    expect(capturedBatches[0][1].ResultType).toBe('simple');

    const rootSurface = fixture.nativeElement.querySelector('mj-surface');
    expect(rootSurface).not.toBeNull();
    expect(rootSurface.className).toContain('mj-surface-bare');
    expect(rootSurface.className).toContain('mj-surface-frameless');
    expect(fixture.nativeElement.querySelector('mj-card')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('mj-stat-tile')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('mj-metric')).not.toBeNull();
    expect(fixture.nativeElement.querySelectorAll('mj-badge').length).toBeGreaterThanOrEqual(3);
    expect(fixture.nativeElement.querySelectorAll('mj-icon').length).toBeGreaterThanOrEqual(2);

    const rows = fixture.nativeElement.querySelectorAll('mj-row');
    expect(rows.length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('W-9 Form Review');
    expect(fixture.nativeElement.textContent).toContain('Updated PDF Uploaded signed W-9.');
    expect(fixture.nativeElement.textContent).not.toContain('###');
    expect(fixture.nativeElement.textContent).not.toContain('**');

    component.OnOpenThread(component.VisibleThreads[0]);
    expect(hostProps.onOpenRecord).toHaveBeenCalledWith({
      entityName: SECURE_MESSAGING_ENTITY_NAMES.SECURE_THREADS,
      primaryKey: [{ fieldName: 'ID', value: 'thread-unread-1' }],
      openMode: 'default',
    });

    component.SetShowOnlyUnread(false);
    fixture.detectChanges();
    expect(component.VisibleThreads).toHaveLength(2);
    expect(hostProps.onSaveUserSettings).toHaveBeenCalledWith({ showOnlyUnread: false });
    expect(settingsEvents).toEqual([{ showOnlyUnread: false }]);
  });

  it('renders empty state cleanly when zero unread threads exist', async () => {
    const provider = createMockProvider([
      { id: 'ent-threads', name: SECURE_MESSAGING_ENTITY_NAMES.SECURE_THREADS, canRead: true },
      { id: 'ent-messages', name: SECURE_MESSAGING_ENTITY_NAMES.SECURE_MESSAGES, canRead: true },
    ]);

    vi.spyOn(RunView, 'FromMetadataProvider').mockReturnValue(
      new StubRunView(async () => [
        { Success: true, Results: [], UserViewID: '', RowCount: 0, TotalRowCount: 0, ExecutionTime: 1, ErrorMessage: '' },
        { Success: true, Results: [], UserViewID: '', RowCount: 0, TotalRowCount: 0, ExecutionTime: 1, ErrorMessage: '' },
      ]),
    );

    const fixture = await createCompiledWidgetFixture();
    const component = fixture.componentInstance;
    component.Provider = provider;
    component.WidgetHostProps = createWidgetHostProps({ surface: 'desktop-widget' });

    await component.loadContent();
    fixture.detectChanges();

    expect(component.UnreadThreadCount).toBe(0);
    expect(component.VisibleThreads).toHaveLength(0);
    expect(fixture.nativeElement.querySelector('mj-surface')?.getAttribute('data-compact')).toBe('true');
    expect(fixture.nativeElement.textContent).toContain('All caught up');
  });

  it('handles CanRead=false permission boundary and RunView errors safely', async () => {
    const deniedProvider = createMockProvider([
      { id: 'ent-threads', name: SECURE_MESSAGING_ENTITY_NAMES.SECURE_THREADS, canRead: false },
      { id: 'ent-messages', name: SECURE_MESSAGING_ENTITY_NAMES.SECURE_MESSAGES, canRead: true },
    ]);
    const runViewSpy = vi.spyOn(RunView, 'FromMetadataProvider');

    const deniedFixture = await createCompiledWidgetFixture();
    const deniedWidget = deniedFixture.componentInstance;
    deniedWidget.Provider = deniedProvider;
    await deniedWidget.loadContent();
    expect(runViewSpy).not.toHaveBeenCalled();
    expect(deniedWidget.VisibleThreads).toEqual([]);
    TestBed.resetTestingModule();

    const okProvider = createMockProvider([
      { id: 'ent-threads', name: SECURE_MESSAGING_ENTITY_NAMES.SECURE_THREADS, canRead: true },
      { id: 'ent-messages', name: SECURE_MESSAGING_ENTITY_NAMES.SECURE_MESSAGES, canRead: true },
    ]);
    runViewSpy.mockReturnValue(
      new StubRunView(async () => [
        { Success: false, Results: [], UserViewID: '', RowCount: 0, TotalRowCount: 0, ExecutionTime: 1, ErrorMessage: 'Database unavailable' },
        { Success: true, Results: [], UserViewID: '', RowCount: 0, TotalRowCount: 0, ExecutionTime: 1, ErrorMessage: '' },
      ]),
    );

    const fixture = await createCompiledWidgetFixture();
    const errWidget = fixture.componentInstance;
    errWidget.Provider = okProvider;
    await errWidget.loadContent();
    fixture.detectChanges();

    expect(errWidget.ErrorMessage).toBe('Database unavailable');
    expect(fixture.nativeElement.textContent).toContain('Database unavailable');

    const setSettingSpy = vi.spyOn(UserInfoEngine.Instance, 'SetSettingDebounced').mockImplementation(() => {});
    errWidget.WidgetHostProps = null;
    errWidget.UserStateScope = 'scope-unread-1';
    errWidget.SetShowOnlyUnread(false);
    expect(setSettingSpy).toHaveBeenCalledWith(
      'scope-unread-1/mj.secureMessaging.widget.unreadThreads.v1',
      JSON.stringify({ showOnlyUnread: false }),
    );
  });
});
