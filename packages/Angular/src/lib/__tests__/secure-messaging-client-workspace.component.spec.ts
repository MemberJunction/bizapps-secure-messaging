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
  EntityInfo,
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
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { SecureMessagingClientWorkspaceComponent } from '../secure-messaging-client-workspace.component';

const CURRENT_DIR = dirname(fileURLToPath(import.meta.url));
const COMPONENT_SOURCE_PATH = resolve(CURRENT_DIR, '../secure-messaging-client-workspace.component.ts');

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
  public contactName = '';
  public Provider: IMetadataProvider | null = null;
  public done = new EventEmitter<void>();
  public cancel = new EventEmitter<void>();
}
declareStub(ActionPanelStub, {
  selector: 'mj-secure-messaging-action-panel',
  template: '<div class="stub-action-panel"></div>',
  inputs: ['mode', 'threadId', 'contactEmail', 'contactName', 'Provider'],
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

function createMockProvider(): IMetadataProvider {
  const user = new UserInfo(null, {
    ID: 'user-ws-1',
    Name: 'Staff User',
    Email: 'staff@example.org',
  });
  return {
    CurrentUser: user,
    Entities: [
      { ID: 'ent-threads', Name: 'MJ_BizApps_SecureMessaging: Secure Threads' } as EntityInfo,
      { ID: 'ent-sessions', Name: 'MJ_BizApps_SecureMessaging: Portal Sessions' } as EntityInfo,
    ],
  } as IMetadataProvider;
}

class WorkspaceMockRunView extends RunView {
  constructor() {
    super(null);
  }

  public override async RunViews<T = object>(params: RunViewParams[]): Promise<RunViewResult<T>[]> {
    return params.map((p) => {
      if (p.EntityName === 'MJ_BizApps_Common: People') {
        return {
          Success: true,
          Results: [
            {
              ID: 'person-1',
              DisplayName: 'Claire Moreau',
              FirstName: 'Claire',
              LastName: 'Moreau',
              Email: 'claire@fromage.org',
              Title: 'Lead Juror',
              Phone: '+33 1 55 55 01 99',
            },
          ] as T[],
          UserViewID: '',
          ErrorMessage: '',
          ExecutionTime: 1,
          RowCount: 1,
          TotalRowCount: 1,
        };
      }
      if (p.EntityName === 'MJ_BizApps_SecureMessaging: Portal Sessions') {
        return {
          Success: true,
          Results: [
            {
              ID: 'sess-1',
              Status: 'Active',
              TokenHash: 'abcd1234ef56',
              ExpiresAt: new Date(Date.now() + 86_400_000 * 3).toISOString(),
              LastAccessedAt: new Date(Date.now() - 120_000).toISOString(),
            },
          ] as T[],
          UserViewID: '',
          ErrorMessage: '',
          ExecutionTime: 1,
          RowCount: 1,
          TotalRowCount: 1,
        };
      }
      if (p.EntityName === 'MJ_BizApps_SecureMessaging: Secure Threads') {
        return {
          Success: true,
          Results: [{ ID: 'thread-101' }] as T[],
          UserViewID: '',
          ErrorMessage: '',
          ExecutionTime: 1,
          RowCount: 1,
          TotalRowCount: 1,
        };
      }
      if (p.EntityName === 'MJ_BizApps_SecureMessaging: Secure Messages') {
        return {
          Success: true,
          Results: [
            {
              ID: 'm-1',
              ThreadID: 'thread-101',
              Subject: '### **Cheese** Ethics Review',
              Status: 'New',
              ReceivedAt: new Date().toISOString(),
            },
          ] as T[],
          UserViewID: '',
          ErrorMessage: '',
          ExecutionTime: 1,
          RowCount: 1,
          TotalRowCount: 1,
        };
      }
      if (p.EntityName === 'MJ_BizApps_SecureMessaging: File Requests') {
        return {
          Success: true,
          Results: [
            {
              ID: 'fr-1',
              Title: 'Upload **Pasteurization** Certificate',
              Status: 'Pending',
              DueAt: new Date(Date.now() + 86_400_000).toISOString(),
              __mj_CreatedAt: new Date().toISOString(),
            },
          ] as T[],
          UserViewID: '',
          ErrorMessage: '',
          ExecutionTime: 1,
          RowCount: 1,
          TotalRowCount: 1,
        };
      }
      if (p.EntityName === 'MJ_BizApps_SecureMessaging: Message Files') {
        return {
          Success: true,
          Results: [
            {
              ID: 'mf-1',
              Filename: 'Dossier.md',
              ContentType: 'text/markdown',
              Size: 2048,
              ArtifactID: 'ART-77',
              FileID: 'file-77',
              __mj_CreatedAt: new Date().toISOString(),
            },
          ] as T[],
          UserViewID: '',
          ErrorMessage: '',
          ExecutionTime: 1,
          RowCount: 1,
          TotalRowCount: 1,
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

function setupWorkspaceFixture() {
  TestBed.configureTestingModule({
    declarations: [SecureMessagingClientWorkspaceComponent],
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
  return TestBed.createComponent(SecureMessagingClientWorkspaceComponent);
}

describe('SecureMessagingClientWorkspaceComponent (MJ UI Primitives)', () => {
  it('renders mj-surface (bare/frameless/none), mj-card panels, mj-stat-tile KPIs, mj-row lists, mj-badge, and mj-icon without console errors', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(RunView, 'FromMetadataProvider').mockReturnValue(new WorkspaceMockRunView());

    const fixture = setupWorkspaceFixture();
    const component = fixture.componentInstance;
    component.Provider = createMockProvider();
    component.contactId = 'person-1';
    component.initialMode = 'advanced';
    component.suppressToasts = true;
    fixture.detectChanges();
    await flushAsync();
    fixture.detectChanges();

    const hostEl = fixture.nativeElement as HTMLElement;

    // 1. Page, hero, and KPI wrappers use mj-surface Level="bare" + Frameless + Padding="none"
    const bareSurfaces = hostEl.querySelectorAll('mj-surface.mj-surface-bare.mj-surface-frameless');
    expect(bareSurfaces.length).toBeGreaterThanOrEqual(3);
    for (const surface of Array.from(bareSurfaces)) {
      expect(surface.getAttribute('style') ?? '').toContain('--_mj-surface-explicit-padding: var(--mj-space-0)');
    }

    // 2. Hero card and panel cards use mj-card
    expect(hostEl.querySelector('mj-card.client-head')).not.toBeNull();
    const panels = hostEl.querySelectorAll('mj-card.panel');
    expect(panels.length).toBe(8);

    // 3. KPI strip renders 5 mj-stat-tile elements
    const statTiles = hostEl.querySelectorAll('mj-surface.ws-kpi-surface mj-stat-tile');
    expect(statTiles.length).toBe(5);
    expect(statTiles[0].textContent).toContain('Open threads');
    expect(statTiles[1].textContent).toContain('Pending requests');

    // 4. Lists render mj-row with leading/content/trailing slots and mj-badge
    const rows = hostEl.querySelectorAll('mj-card.panel mj-row.row');
    expect(rows.length).toBeGreaterThanOrEqual(4);
    expect(rows[0].querySelector('[mjRowLeading]')).not.toBeNull();
    expect(rows[0].querySelector('[mjRowContent]')).not.toBeNull();
    expect(rows[0].querySelector('[mjRowTrailing]')).not.toBeNull();
    expect(rows[0].querySelector('mj-badge')?.textContent?.trim()).toBe('Needs Review');

    // 5. Raw Markdown stripped from titles
    const rowTitle = rows[0].querySelector('.row-title')?.textContent ?? '';
    expect(rowTitle).not.toContain('###');
    expect(rowTitle).not.toContain('**');
    expect(rowTitle).toContain('Cheese Ethics Review');

    // 6. Session header pill & compliance pills use mj-badge; audit & toast use mj-icon
    expect(hostEl.querySelector('mj-badge.ch-session')?.textContent).toContain('Secure session active');
    expect(hostEl.querySelectorAll('.compliance mj-badge').length).toBe(5);
    expect(hostEl.querySelector('.audit-note mj-icon')).not.toBeNull();
    expect(hostEl.querySelector('.toast mj-icon')).not.toBeNull();

    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it('uses semantic --mj-* tokens only and no FA Pro icons', () => {
    const source = readFileSync(COMPONENT_SOURCE_PATH, 'utf8');
    expect(source).not.toContain('fa-shield-check');
    expect(source).not.toContain('fa-regular');
  });

  it('preserves all existing @Input() and @Output() contracts across basic and advanced modes', () => {
    const fixture = setupWorkspaceFixture();
    const component = fixture.componentInstance;

    // @Input defaults
    expect(component.contactId).toBe('');
    expect(component.contactName).toBe('');
    expect(component.contactEmail).toBe('');
    expect(component.contactTitle).toBe('');
    expect(component.contactPhone).toBe('');
    expect(component.initialMode).toBeNull();
    expect(component.suppressToasts).toBe(false);
    expect(component.persistModePreference).toBe(true);
    expect(component.Provider).toBeNull();
    expect(component.PortalBaseUrl).toBe('');

    // @Output emitters
    expect(component.openThreadRequested).toBeInstanceOf(EventEmitter);
    expect(component.actionRequested).toBeInstanceOf(EventEmitter);
    expect(component.actionCompleted).toBeInstanceOf(EventEmitter);
    expect(component.modeChanged).toBeInstanceOf(EventEmitter);
    expect(component.closeRequested).toBeInstanceOf(EventEmitter);

    // Output emission regressions
    const modeSpy = vi.fn();
    const closeSpy = vi.fn();
    component.modeChanged.subscribe(modeSpy);
    component.closeRequested.subscribe(closeSpy);

    component.toggleMode();
    expect(modeSpy).toHaveBeenCalledWith('advanced');
    component.back();
    expect(closeSpy).toHaveBeenCalledTimes(1);
  });

  it('captures previewTriggerElement from mj-row AfterSelect and restores focus on closeDocPreview()', async () => {
    vi.spyOn(RunView, 'FromMetadataProvider').mockReturnValue(new WorkspaceMockRunView());

    const fixture = setupWorkspaceFixture();
    const hostEl = fixture.nativeElement as HTMLElement;
    const component = fixture.componentInstance;
    component.Provider = createMockProvider();
    component.contactId = 'person-1';
    component.initialMode = 'advanced';
    component.suppressToasts = true;
    fixture.detectChanges();
    await flushAsync();
    fixture.detectChanges();

    document.body.appendChild(hostEl);
    component.setTab('docs');
    fixture.detectChanges();

    const docRow = hostEl.querySelector('mj-row[data-doc-id="mf-1"]') as HTMLElement | null;
    expect(docRow).not.toBeNull();
    const focusSpy = vi.spyOn(docRow!, 'focus');

    docRow!.click();
    fixture.detectChanges();

    expect(component.previewDoc?.artifactId).toBe('ART-77');
    expect(component.previewTriggerElement).toBe(docRow);

    const previewStubDebug = fixture.debugElement.query((el) => el.name === 'mj-secure-messaging-artifact-preview');
    expect(previewStubDebug).not.toBeNull();
    expect((previewStubDebug.componentInstance as ArtifactPreviewStub).TriggerElement).toBe(docRow);

    const otherButton = document.createElement('button');
    document.body.appendChild(otherButton);
    otherButton.focus();
    expect(document.activeElement).toBe(otherButton);

    component.closeDocPreview();
    expect(component.previewDoc).toBeNull();
    expect(component.previewTriggerElement).toBeNull();
    expect(focusSpy).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(docRow);
  });

  it('captures previewTriggerElement when openDoc() is invoked via keyboard Enter on a focused mj-row', async () => {
    vi.spyOn(RunView, 'FromMetadataProvider').mockReturnValue(new WorkspaceMockRunView());

    const fixture = setupWorkspaceFixture();
    const hostEl = fixture.nativeElement as HTMLElement;
    const component = fixture.componentInstance;
    component.Provider = createMockProvider();
    component.contactId = 'person-1';
    component.initialMode = 'advanced';
    component.suppressToasts = true;
    fixture.detectChanges();
    await flushAsync();
    fixture.detectChanges();

    document.body.appendChild(hostEl);
    component.setTab('docs');
    fixture.detectChanges();

    const docRow = hostEl.querySelector('mj-row[data-doc-id="mf-1"]') as HTMLElement | null;
    expect(docRow).not.toBeNull();
    docRow!.focus();
    expect(document.activeElement).toBe(docRow);

    docRow!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(component.previewDoc?.artifactId).toBe('ART-77');
    expect(component.previewTriggerElement).toBe(docRow);

    const previewStubDebug = fixture.debugElement.query((el) => el.name === 'mj-secure-messaging-artifact-preview');
    const otherButton = document.createElement('button');
    document.body.appendChild(otherButton);
    otherButton.focus();

    (previewStubDebug.componentInstance as ArtifactPreviewStub).Closed.emit();
    expect(component.previewDoc).toBeNull();
    expect(component.previewTriggerElement).toBeNull();
    expect(document.activeElement).toBe(docRow);
  });

  it('falls back to downloadDoc without setting previewTriggerElement when artifactId is absent', async () => {
    const fixture = setupWorkspaceFixture();
    const component = fixture.componentInstance;
    const downloadSpy = vi.spyOn(component, 'downloadDoc').mockResolvedValue();

    component.openDoc({
      id: 'mf-bin',
      filename: 'Scan.pdf',
      contentType: 'application/pdf',
      size: 1024,
      sub: '1 KB',
      iconClass: 'ic-pdf',
      artifactId: null,
      fileId: 'file-bin',
    });

    expect(component.previewDoc).toBeNull();
    expect(component.previewTriggerElement).toBeNull();
    expect(downloadSpy).toHaveBeenCalledTimes(1);
  });
});
