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
  BuildActionQueueSummary,
  MJ_SIGNATURE_REQUESTS_ENTITY_NAME,
  SECURE_MESSAGING_ACTION_QUEUE_WIDGET_CLASS,
  SecureMessagingActionQueueWidgetComponent,
  type ActionQueueFileRequestRow,
  type ActionQueueSignatureRequestRow,
  type ActionQueueThreadLookupRow,
} from './action-queue-widget.component';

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
    ID: 'user-widget-2',
    Name: 'Maya Lin',
    Email: 'maya@example.org',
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
    surface: 'tray',
    placementId: 'placement-action-queue-1',
    sizeClass: 'md',
    hostContext: {
      userId: 'user-widget-2',
      themeMode: 'light',
      isCompact: true,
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
    imports: [SecureMessagingActionQueueWidgetComponent],
  });
  await TestBed.compileComponents();
  return TestBed.createComponent(SecureMessagingActionQueueWidgetComponent);
}

describe('SecureMessagingActionQueueWidgetComponent', () => {
  it('registers under BaseDashboardPart and exposes complete WidgetDiscoveryMetadata including mobile and tray', () => {
    LoadSecureMessagingWidgets();

    const registration = MJGlobal.Instance.ClassFactory.GetRegistration(
      BaseDashboardPart,
      SECURE_MESSAGING_ACTION_QUEUE_WIDGET_CLASS,
    );
    expect(registration).toBeDefined();
    expect(registration?.SubClass).toBe(SecureMessagingActionQueueWidgetComponent);

    const discovered = DiscoverCompiledWidgets(BaseDashboardPart);
    const match = discovered.find(
      (entry) => entry.CompiledWidgetClassName === SECURE_MESSAGING_ACTION_QUEUE_WIDGET_CLASS,
    );
    expect(match).toBeDefined();

    const meta = SecureMessagingActionQueueWidgetComponent.WidgetDiscoveryMetadata;
    expect(meta.id).toBe('SecureMessagingActionQueueWidget');
    expect(meta.WidgetId).toBe('SecureMessagingActionQueueWidget');
    expect(meta.CompiledWidgetClassName).toBe('SecureMessagingActionQueueWidget');
    expect(meta.classRegistrationKey).toBe('SecureMessagingActionQueueWidget');
    expect(meta.Kind).toBe('compiled-angular');
    expect(meta.kind).toBe('compiled-angular');
    expect(meta.Icon).toBe('fa-solid fa-shield-halved');
    expect(meta.icon).toBe('fa-solid fa-shield-halved');
    expect(meta.SupportedSurfaces).toEqual(['home', 'dashboard', 'mobile', 'tray']);
    expect(meta.supportedSurfaces).toEqual(['home', 'dashboard', 'mobile', 'tray']);
    expect(meta.sourceApp).toBe('Secure Messaging');
    expect(meta.category).toBe('Secure Messaging');
    expect(meta.title).toBe('Action Queue');
    expect(meta.defaultSpan).toEqual({ colSpan: 6, rowSpan: 2 });
    expect(meta.SettingsSchema?.properties?.['maxItems']).toBeDefined();
    expect(meta.SettingsSchema?.properties?.['filterKind']).toBeDefined();
  });

  it('BuildActionQueueSummary ranks overdue file requests first, skips terminal signatures, and strips Markdown', () => {
    const now = new Date('2026-11-29T12:00:00Z');
    const threads: ActionQueueThreadLookupRow[] = [
      { ID: 'th-1', Subject: '## **Audit 2026**', Status: 'Active' },
    ];
    const files: ActionQueueFileRequestRow[] = [
      {
        ID: 'fr-pending',
        ThreadID: 'th-1',
        PortalSessionID: 'ps-1',
        Title: 'Upload Certificate of Insurance',
        Status: 'Pending',
        DueAt: '2026-12-05T12:00:00Z',
        __mj_CreatedAt: '2026-11-28T12:00:00Z',
      },
      {
        ID: 'fr-overdue',
        ThreadID: 'th-1',
        PortalSessionID: 'ps-1',
        Title: '**Signed W-9**',
        Status: 'Pending',
        DueAt: '2026-11-27T12:00:00Z',
        __mj_CreatedAt: '2026-11-20T12:00:00Z',
      },
      {
        ID: 'fr-deleted-thread',
        ThreadID: 'th-deleted',
        PortalSessionID: 'ps-1',
        Title: 'Deleted thread request',
        Status: 'Pending',
        DueAt: '2026-11-26T12:00:00Z',
      },
    ];
    const signatures: ActionQueueSignatureRequestRow[] = [
      {
        ID: 'sig-awaiting',
        Name: '`Engagement Letter`',
        Status: 'Sent',
        RecordID: 'th-1',
        __mj_CreatedAt: '2026-11-28T15:00:00Z',
      },
      {
        ID: 'sig-signed',
        Name: 'Already Signed NDA',
        Status: 'Signed',
        RecordID: 'th-1',
        __mj_CreatedAt: '2026-11-25T15:00:00Z',
      },
    ];

    const summary = BuildActionQueueSummary(files, signatures, threads, {
      maxItems: 6,
      filterKind: 'all',
      now,
    });

    expect(summary.TotalPendingCount).toBe(3);
    expect(summary.PendingFileRequestCount).toBe(2);
    expect(summary.PendingSignatureCount).toBe(1);
    expect(summary.OverdueCount).toBe(1);
    expect(summary.VisibleItems[0].ID).toBe('fr-overdue');
    expect(summary.VisibleItems[0].Title).toBe('Signed W-9');
    expect(summary.VisibleItems[0].StatusLabel).toBe('Overdue');
    expect(summary.VisibleItems[0].Tone).toBe('error');
    expect(summary.VisibleItems.some((item) => item.ID === 'sig-awaiting' && item.Title === 'Engagement Letter')).toBe(true);
    expect(summary.VisibleItems.some((item) => item.ID === 'sig-signed')).toBe(false);
    expect(summary.VisibleItems.some((item) => item.ID === 'fr-deleted-thread')).toBe(false);
  });

  it('renders populated queue on tray surface, filters by kind, and routes record opens', async () => {
    const provider = createMockProvider([
      { id: 'ent-fr', name: SECURE_MESSAGING_ENTITY_NAMES.FILE_REQUESTS, canRead: true },
      { id: 'ent-th', name: SECURE_MESSAGING_ENTITY_NAMES.SECURE_THREADS, canRead: true },
      { id: 'ent-sig', name: MJ_SIGNATURE_REQUESTS_ENTITY_NAME, canRead: true },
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
                ID: 'fr-1',
                ThreadID: 'th-1',
                PortalSessionID: 'ps-1',
                Title: '**K-1 Schedule**',
                Status: 'Pending',
                DueAt: '2026-11-20T00:00:00Z',
                __mj_CreatedAt: '2026-11-18T00:00:00Z',
              },
            ],
            UserViewID: '',
            RowCount: 1,
            TotalRowCount: 1,
            ExecutionTime: 1,
            ErrorMessage: '',
          },
          {
            Success: true,
            Results: [
              { ID: 'th-1', Subject: 'Annual Filing', Status: 'Active' },
            ],
            UserViewID: '',
            RowCount: 1,
            TotalRowCount: 1,
            ExecutionTime: 1,
            ErrorMessage: '',
          },
          {
            Success: true,
            Results: [
              {
                ID: 'sig-1',
                Name: 'Client Authorization Form',
                Status: 'Sent',
                RecordID: 'th-1',
                __mj_CreatedAt: '2026-11-29T10:00:00Z',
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
    const hostProps = createWidgetHostProps({ surface: 'tray' });
    component.Provider = provider;
    component.WidgetHostProps = hostProps;

    const settingsEvents: JsonObject[] = [];
    component.UserSettingsChanged.subscribe((val) => settingsEvents.push(val));

    await component.loadContent();
    fixture.detectChanges();

    expect(capturedBatches).toHaveLength(1);
    expect(capturedBatches[0]).toHaveLength(3);
    expect(capturedBatches[0].every((q) => q.ResultType === 'simple')).toBe(true);

    const rootSurface = fixture.nativeElement.querySelector('mj-surface');
    expect(rootSurface).not.toBeNull();
    expect(rootSurface.className).toContain('mj-surface-bare');
    expect(rootSurface.className).toContain('mj-surface-frameless');
    expect(rootSurface.getAttribute('data-compact')).toBe('true');
    expect(fixture.nativeElement.querySelector('mj-stat-tile')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('mj-metric')).not.toBeNull();
    expect(fixture.nativeElement.querySelectorAll('mj-badge').length).toBeGreaterThanOrEqual(4);
    expect(fixture.nativeElement.querySelectorAll('mj-icon').length).toBeGreaterThanOrEqual(3);

    const rows = fixture.nativeElement.querySelectorAll('mj-row');
    expect(rows.length).toBe(2);
    expect(fixture.nativeElement.textContent).toContain('K-1 Schedule');
    expect(fixture.nativeElement.textContent).toContain('Overdue');
    expect(fixture.nativeElement.textContent).toContain('Client Authorization Form');
    expect(fixture.nativeElement.textContent).toContain('Awaiting sig');

    component.OnOpenAction(component.VisibleActions[0]);
    expect(hostProps.onOpenRecord).toHaveBeenCalledWith({
      entityName: SECURE_MESSAGING_ENTITY_NAMES.FILE_REQUESTS,
      primaryKey: [{ fieldName: 'ID', value: 'fr-1' }],
      openMode: 'default',
    });

    component.SetFilterKind('signature-request');
    fixture.detectChanges();
    expect(component.VisibleActions).toHaveLength(1);
    expect(component.VisibleActions[0].Kind).toBe('signature-request');
    expect(hostProps.onSaveUserSettings).toHaveBeenCalledWith({ filterKind: 'signature-request' });
    expect(settingsEvents).toEqual([{ filterKind: 'signature-request' }]);
  });

  it('renders empty state cleanly and degrades gracefully when MJ: Signature Requests is unreadable', async () => {
    const providerWithoutSig = createMockProvider([
      { id: 'ent-fr', name: SECURE_MESSAGING_ENTITY_NAMES.FILE_REQUESTS, canRead: true },
      { id: 'ent-th', name: SECURE_MESSAGING_ENTITY_NAMES.SECURE_THREADS, canRead: true },
      { id: 'ent-sig', name: MJ_SIGNATURE_REQUESTS_ENTITY_NAME, canRead: false },
    ]);

    const capturedBatches: RunViewParams[][] = [];
    vi.spyOn(RunView, 'FromMetadataProvider').mockReturnValue(
      new StubRunView(async (views) => {
        capturedBatches.push(views);
        return [
          { Success: true, Results: [], UserViewID: '', RowCount: 0, TotalRowCount: 0, ExecutionTime: 1, ErrorMessage: '' },
          { Success: true, Results: [], UserViewID: '', RowCount: 0, TotalRowCount: 0, ExecutionTime: 1, ErrorMessage: '' },
        ];
      }),
    );

    const fixture = await createCompiledWidgetFixture();
    const component = fixture.componentInstance;
    component.Provider = providerWithoutSig;
    component.WidgetHostProps = createWidgetHostProps({ surface: 'home', hostContext: { isCompact: false } });

    await component.loadContent();
    fixture.detectChanges();

    expect(capturedBatches[0]).toHaveLength(2);
    expect(component.TotalPendingCount).toBe(0);
    expect(fixture.nativeElement.textContent).toContain('Action queue clear');
  });

  it('skips queries when neither File Requests nor Signature Requests is readable and reports RunView errors', async () => {
    const deniedProvider = createMockProvider([
      { id: 'ent-fr', name: SECURE_MESSAGING_ENTITY_NAMES.FILE_REQUESTS, canRead: false },
      { id: 'ent-th', name: SECURE_MESSAGING_ENTITY_NAMES.SECURE_THREADS, canRead: true },
      { id: 'ent-sig', name: MJ_SIGNATURE_REQUESTS_ENTITY_NAME, canRead: false },
    ]);
    const runViewSpy = vi.spyOn(RunView, 'FromMetadataProvider');

    const deniedFixture = await createCompiledWidgetFixture();
    const deniedWidget = deniedFixture.componentInstance;
    deniedWidget.Provider = deniedProvider;
    await deniedWidget.loadContent();
    expect(runViewSpy).not.toHaveBeenCalled();
    expect(deniedWidget.VisibleActions).toEqual([]);
    TestBed.resetTestingModule();

    const okProvider = createMockProvider([
      { id: 'ent-fr', name: SECURE_MESSAGING_ENTITY_NAMES.FILE_REQUESTS, canRead: true },
      { id: 'ent-th', name: SECURE_MESSAGING_ENTITY_NAMES.SECURE_THREADS, canRead: true },
    ]);
    runViewSpy.mockReturnValue(
      new StubRunView(async () => [
        { Success: false, Results: [], UserViewID: '', RowCount: 0, TotalRowCount: 0, ExecutionTime: 1, ErrorMessage: 'Queue query failed' },
        { Success: true, Results: [], UserViewID: '', RowCount: 0, TotalRowCount: 0, ExecutionTime: 1, ErrorMessage: '' },
      ]),
    );

    const fixture = await createCompiledWidgetFixture();
    const errWidget = fixture.componentInstance;
    errWidget.Provider = okProvider;
    await errWidget.loadContent();
    fixture.detectChanges();

    expect(errWidget.ErrorMessage).toBe('Queue query failed');
    expect(fixture.nativeElement.textContent).toContain('Queue query failed');

    const setSettingSpy = vi.spyOn(UserInfoEngine.Instance, 'SetSettingDebounced').mockImplementation(() => {});
    errWidget.WidgetHostProps = null;
    errWidget.UserStateScope = 'scope-aq-1';
    errWidget.SetFilterKind('file-request');
    expect(setSettingSpy).toHaveBeenCalledWith(
      'scope-aq-1/mj.secureMessaging.widget.actionQueue.v1',
      JSON.stringify({ filterKind: 'file-request' }),
    );
  });
});
