// @vitest-environment jsdom
import '@angular/compiler';
import { CommonModule } from '@angular/common';
import { Component, EventEmitter, type Type } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TestBed, getTestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  IMetadataProvider,
  RunView,
  RunViewParams,
  RunViewResult,
  UserInfo,
} from '@memberjunction/core';
import {
  MJBadgeComponent,
  MJCardBodyDirective,
  MJCardComponent,
  MJCardFooterDirective,
  MJCardHeaderDirective,
  MJIconComponent,
  MJRowComponent,
  MJRowContentDirective,
  MJRowLeadingDirective,
  MJRowTrailingDirective,
  MJStatTileComponent,
  MJSurfaceComponent,
} from '@memberjunction/ui-primitives-core/angular';
import { SecureMessagingEngineBase } from '@mj-biz-apps/secure-messaging-entities';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import {
  MessageAttachment,
  SecureMessagingExecutiveComponent,
} from '../secure-messaging-executive.component';

const CURRENT_DIR = dirname(fileURLToPath(import.meta.url));
const COMPONENT_SOURCE_PATH = resolve(CURRENT_DIR, '../secure-messaging-executive.component.ts');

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

function declareStub(target: Type<object>, metadata: Component): void {
  Component({ standalone: true, ...metadata })(target);
}

class ActionPanelStub {
  public mode: 'request' | 'signature' = 'request';
  public threadId = '';
  public contactEmail = '';
  public Provider: IMetadataProvider | null = null;
  public done = new EventEmitter<void>();
  public cancel = new EventEmitter<void>();
}
declareStub(ActionPanelStub, {
  selector: 'mj-secure-messaging-action-panel',
  template: '<div class="stub-action-panel"></div>',
  inputs: ['mode', 'threadId', 'contactEmail', 'Provider'],
  outputs: ['done', 'cancel'],
});

class ArtifactPreviewStub {
  public ArtifactId: string | null = null;
  public Filename = '';
  public ContentType = '';
  public FileSize = 0;
  public CanDownload = false;
  public TriggerElement: HTMLElement | null = null;
  public Provider: IMetadataProvider | null = null;
  public DownloadRequested = new EventEmitter<void>();
  public Closed = new EventEmitter<void>();
}
declareStub(ArtifactPreviewStub, {
  selector: 'mj-secure-messaging-artifact-preview',
  template: '<div class="stub-artifact-preview"></div>',
  inputs: ['ArtifactId', 'Filename', 'ContentType', 'FileSize', 'CanDownload', 'TriggerElement', 'Provider'],
  outputs: ['DownloadRequested', 'Closed'],
});

interface MockMessageRow {
  ID: string;
  ThreadID: string;
  PortalSessionID: string;
  PersonID: string | null;
  Direction: 'Inbound' | 'Outbound';
  Sender: string;
  Recipient: string;
  Subject: string;
  Content: string;
  IsSecure: boolean;
  Status: 'New' | 'Read' | 'Replied' | 'Sent' | 'Failed';
  ReceivedAt: string;
  IsStarred: boolean;
  IsImported: boolean;
  SourceChannel: string | null;
}

function createMockProvider(): IMetadataProvider {
  const user = new UserInfo(null, {
    ID: 'user-exec-1',
    Name: 'Elena Vance',
    FirstLast: 'Elena Vance',
    Email: 'elena@example.org',
  });
  return {
    CurrentUser: user,
    Entities: [],
    GetEntityObject: async () => ({
      Load: async () => true,
      Status: 'New',
      Save: async () => true,
    }),
  } as IMetadataProvider;
}

class MockRunView extends RunView {
  constructor(
    private readonly messages: MockMessageRow[],
    private readonly fileRequestThreads: Array<{ ThreadID: string }>,
  ) {
    super(null);
  }

  public override async RunViews<T = object>(params: RunViewParams[]): Promise<RunViewResult<T>[]> {
    return params.map((p) => {
      if (p.EntityName === 'MJ_BizApps_SecureMessaging: Secure Messages') {
        return {
          Success: true,
          Results: this.messages as T[],
          UserViewID: '',
          ErrorMessage: '',
          ExecutionTime: 1,
          RowCount: this.messages.length,
          TotalRowCount: this.messages.length,
        };
      }
      if (p.EntityName === 'MJ_BizApps_SecureMessaging: File Requests') {
        return {
          Success: true,
          Results: this.fileRequestThreads as T[],
          UserViewID: '',
          ErrorMessage: '',
          ExecutionTime: 1,
          RowCount: this.fileRequestThreads.length,
          TotalRowCount: this.fileRequestThreads.length,
        };
      }
      return {
        Success: true,
        Results: [] as T[],
        UserViewID: '',
        ErrorMessage: '',
        ExecutionTime: 1,
        RowCount: 0,
        TotalRowCount: 0,
      };
    });
  }
}

async function flushAsync(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await new Promise((resolveFn) => setTimeout(resolveFn, 0));
}

function setupExecutiveFixture() {
  TestBed.configureTestingModule({
    declarations: [SecureMessagingExecutiveComponent],
    imports: [
      CommonModule,
      FormsModule,
      MJSurfaceComponent,
      MJCardComponent,
      MJCardHeaderDirective,
      MJCardBodyDirective,
      MJCardFooterDirective,
      MJStatTileComponent,
      MJBadgeComponent,
      MJRowComponent,
      MJRowLeadingDirective,
      MJRowContentDirective,
      MJRowTrailingDirective,
      MJIconComponent,
      ActionPanelStub,
      ArtifactPreviewStub,
    ],
  });
  return TestBed.createComponent(SecureMessagingExecutiveComponent);
}

describe('SecureMessagingExecutiveComponent (MJ UI Primitives)', () => {
  it('renders bare frameless mj-surface wrappers, mj-stat-tile KPIs, mj-row lists, mj-badge, mj-card, and mj-icon without console errors', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const mockMessages: MockMessageRow[] = [
      {
        ID: 'msg-1',
        ThreadID: 'thread-1',
        PortalSessionID: 'sess-1',
        PersonID: null,
        Direction: 'Inbound',
        Sender: 'amelie@fromagerie.org',
        Recipient: 'elena@example.org',
        Subject: 'Appellation Ethics Review',
        Content: '### Summary\n**Urgent**: Please review the [Appellation Brief](https://example.org/doc) and `certificate` attached.',
        IsSecure: true,
        Status: 'New',
        ReceivedAt: new Date().toISOString(),
        IsStarred: true,
        IsImported: false,
        SourceChannel: 'Portal',
      },
      {
        ID: 'msg-2',
        ThreadID: 'thread-2',
        PortalSessionID: 'sess-2',
        PersonID: null,
        Direction: 'Inbound',
        Sender: 'jury@cheese-fed.org',
        Recipient: 'elena@example.org',
        Subject: 'Escalated Inspection',
        Content: 'Inspection audit failed check.',
        IsSecure: true,
        Status: 'Failed',
        ReceivedAt: new Date(Date.now() - 60_000).toISOString(),
        IsStarred: false,
        IsImported: false,
        SourceChannel: 'Portal',
      },
    ];

    vi.spyOn(RunView, 'FromMetadataProvider').mockReturnValue(
      new MockRunView(mockMessages, [{ ThreadID: 'thread-1' }]),
    );
    vi.spyOn(SecureMessagingEngineBase.Instance, 'LoadThreadWindow').mockResolvedValue({
      threadId: 'thread-1',
      messages: [mockMessages[0]],
      files: [
        {
          ID: 'mf-1',
          MessageID: 'msg-1',
          ThreadID: 'thread-1',
          FileID: 'file-1',
          ArtifactID: 'ART-9001',
          Filename: 'Appellation-Ethics.md',
          ContentType: 'text/markdown',
          Size: 4096,
        },
      ],
      fileRequests: [],
      loadedAt: Date.now(),
    });

    const fixture = setupExecutiveFixture();
    fixture.componentInstance.Provider = createMockProvider();
    fixture.detectChanges();
    await flushAsync();
    fixture.detectChanges();

    const hostEl = fixture.nativeElement as HTMLElement;

    // 1. Page-level and KPI wrappers use mj-surface Level="bare" + Frameless + Padding="none"
    const execSurface = hostEl.querySelector('mj-surface.sm-exec-surface');
    expect(execSurface).not.toBeNull();
    expect(execSurface?.classList.contains('mj-surface-bare')).toBe(true);
    expect(execSurface?.classList.contains('mj-surface-frameless')).toBe(true);
    expect(execSurface?.getAttribute('style') ?? '').toContain('--_mj-surface-explicit-padding: var(--mj-space-0)');

    const kpiSurface = hostEl.querySelector('mj-surface.exec-kpi-surface');
    expect(kpiSurface).not.toBeNull();
    expect(kpiSurface?.classList.contains('mj-surface-bare')).toBe(true);
    expect(kpiSurface?.classList.contains('mj-surface-frameless')).toBe(true);

    // 2. Renders 3 mj-stat-tile KPIs inside the KPI surface
    const statTiles = hostEl.querySelectorAll('mj-surface.exec-kpi-surface mj-stat-tile');
    expect(statTiles.length).toBe(3);
    expect(statTiles[0].textContent).toContain('Unread');
    expect(statTiles[1].textContent).toContain('Review');
    expect(statTiles[2].textContent).toContain('Files');

    // 3. Message list uses mj-row with mjRowContent/mjRowTrailing and mj-badge
    const msgRows = hostEl.querySelectorAll('.list-body mj-row.msg-item');
    expect(msgRows.length).toBe(2);
    expect(msgRows[0].querySelector('[mjRowContent]')).not.toBeNull();
    expect(msgRows[0].querySelector('[mjRowTrailing]')).not.toBeNull();
    expect(msgRows[0].querySelector('mj-badge')?.textContent?.trim()).toBe('NEW');

    // 4. Raw Markdown is stripped from preview & rendered bodyText
    const previewText = msgRows[0].querySelector('.msg-preview')?.textContent ?? '';
    expect(previewText).not.toContain('###');
    expect(previewText).not.toContain('**');
    expect(previewText).not.toContain('`');
    expect(previewText).toContain('Summary');
    expect(previewText).toContain('Appellation Brief');

    // 5. Selecting a message renders security mj-icon and mj-card attachments with mj-row & MJ Doc mj-badge
    (msgRows[0] as HTMLElement).click();
    await flushAsync();
    fixture.detectChanges();

    expect(hostEl.querySelector('.security-bar mj-icon')).not.toBeNull();
    expect(hostEl.querySelector('mj-card.attachments-section')).not.toBeNull();
    const attRow = hostEl.querySelector('mj-card.attachments-section mj-row.attachment-item');
    expect(attRow).not.toBeNull();
    expect(attRow?.querySelector('[mjRowLeading]')).not.toBeNull();
    expect(attRow?.querySelector('[mjRowContent]')).not.toBeNull();
    expect(attRow?.querySelector('[mjRowTrailing]')).not.toBeNull();
    expect(attRow?.querySelector('mj-badge')?.textContent?.trim()).toBe('MJ Doc');

    const bubbleText = hostEl.querySelector('.thread-msg__bubble')?.textContent ?? '';
    expect(bubbleText).not.toContain('###');
    expect(bubbleText).not.toContain('**');

    // 6. Compose modal renders inside mj-card
    fixture.componentInstance.onCompose();
    fixture.detectChanges();
    expect(hostEl.querySelector('mj-card.compose-modal')).not.toBeNull();

    // Zero console errors (e.g. WCAG mj-row checks)
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it('uses FA6 Free Solid icons only (no FA Pro or fa-regular) in source', () => {
    const source = readFileSync(COMPONENT_SOURCE_PATH, 'utf8');
    expect(source).not.toContain('fa-shield-check');
    expect(source).not.toContain('fa-regular');
  });

  it('preserves all existing @Input() and @Output() contracts and attachment routing behavior', () => {
    const fixture = setupExecutiveFixture();
    const component = fixture.componentInstance;

    // Existing @Input defaults
    expect(component.navigationConfig).toBeNull();
    expect(component.focusThreadId).toBeNull();
    expect(component.Provider).toBeNull();
    expect(component.PortalBaseUrl).toBe('');

    // Existing @Output emitters
    expect(component.contactSelected).toBeInstanceOf(EventEmitter);

    // Attachment routing regression: populated artifactId opens preview, null falls back to download
    const downloadSpy = vi.spyOn(component, 'downloadAttachment').mockResolvedValue();
    const artifactAtt: MessageAttachment = {
      id: 'att-a',
      artifactId: 'ART-123',
      fileId: 'f-1',
      filename: 'Report.md',
      contentType: 'text/markdown',
      size: 512,
    };
    component.openAttachment(artifactAtt);
    expect(component.previewAttachment?.artifactId).toBe('ART-123');
    expect(downloadSpy).not.toHaveBeenCalled();

    component.closeAttachmentPreview();
    expect(component.previewAttachment).toBeNull();

    const binaryAtt: MessageAttachment = {
      id: 'att-b',
      artifactId: null,
      fileId: 'f-2',
      filename: 'Scan.pdf',
      contentType: 'application/pdf',
      size: 2048,
    };
    component.openAttachment(binaryAtt);
    expect(downloadSpy).toHaveBeenCalledTimes(1);
    expect(downloadSpy).toHaveBeenCalledWith(binaryAtt);
  });
});
