// @vitest-environment jsdom
import '@angular/compiler';
import { CommonModule } from '@angular/common';
import { Component, EventEmitter, type Type } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TestBed, getTestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { IMetadataProvider, UserInfo } from '@memberjunction/core';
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
  MJSurfaceComponent,
} from '@memberjunction/ui-primitives-core/angular';
import { SecureMessagingEngineBase } from '@mj-biz-apps/secure-messaging-entities';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { SecureMessagingActionPanelComponent } from '../secure-messaging-action-panel.component';
import { PlacedField } from '../secure-messaging-field-placer.component';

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

class FieldPlacerStub {
  public contentBase64 = '';
  public filename = '';
  public placedFields = new EventEmitter<PlacedField[]>();
  public cancel = new EventEmitter<void>();
}
declareStub(FieldPlacerStub, {
  selector: 'mj-secure-messaging-field-placer',
  template: '<div class="stub-field-placer"></div>',
  inputs: ['contentBase64', 'filename'],
  outputs: ['placedFields', 'cancel'],
});

function createMockProvider(): IMetadataProvider {
  const user = new UserInfo(null, {
    ID: 'user-ap-1',
    Name: 'Staff User',
    Email: 'staff@example.org',
  });
  return {
    CurrentUser: user,
    Entities: [],
  } as IMetadataProvider;
}

function setupActionPanelFixture() {
  TestBed.configureTestingModule({
    declarations: [SecureMessagingActionPanelComponent],
    imports: [
      CommonModule,
      FormsModule,
      MJSurfaceComponent,
      MJCardComponent,
      MJCardHeaderDirective,
      MJCardBodyDirective,
      MJCardFooterDirective,
      MJBadgeComponent,
      MJRowComponent,
      MJRowLeadingDirective,
      MJRowContentDirective,
      MJRowTrailingDirective,
      MJIconComponent,
      FieldPlacerStub,
    ],
  });
  return TestBed.createComponent(SecureMessagingActionPanelComponent);
}

describe('SecureMessagingActionPanelComponent (MJ UI Primitives)', () => {
  it('renders bare frameless mj-surface wrapper, mj-card container, mj-row document row, mj-badge, and mj-icon without console errors', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(SecureMessagingEngineBase.Instance, 'Config').mockResolvedValue(true);
    vi.spyOn(SecureMessagingEngineBase.Instance, 'GetActiveSignatureAccountOptions').mockReturnValue([
      { id: 'sig-1', label: 'DocuSign Production' },
    ]);

    const fixture = setupActionPanelFixture();
    const component = fixture.componentInstance;
    component.Provider = createMockProvider();
    component.mode = 'signature';
    component.threadId = 'thread-1';
    component.contactEmail = 'contact@example.org';
    component.contactName = 'Jean Valjean';
    fixture.detectChanges();

    await new Promise((r) => setTimeout(r, 0));
    fixture.detectChanges();

    const hostEl = fixture.nativeElement as HTMLElement;

    // 1. Wrapper uses mj-surface Level="bare" + Frameless + Padding="none"
    const surface = hostEl.querySelector('mj-surface.action-panel-surface');
    expect(surface).not.toBeNull();
    expect(surface?.classList.contains('mj-surface-bare')).toBe(true);
    expect(surface?.classList.contains('mj-surface-frameless')).toBe(true);
    expect(surface?.getAttribute('style') ?? '').toContain('--_mj-surface-explicit-padding: var(--mj-space-0)');

    // 2. Panel body uses mj-card
    const card = hostEl.querySelector('mj-card.action-panel');
    expect(card).not.toBeNull();
    expect(card?.querySelector('[mjCardHeader]')).not.toBeNull();
    expect(card?.querySelector('[mjCardBody]')).not.toBeNull();
    expect(card?.querySelector('[mjCardFooter]')).not.toBeNull();

    // 3. Picked document renders inside mj-row with leading/content/trailing slots, plus mj-badge for placed fields
    component.pickedDoc = {
      filename: 'Engagement-Agreement.pdf',
      contentType: 'application/pdf',
      contentBase64: 'JVBERi0xLjQK',
    };
    fixture.changeDetectorRef.markForCheck(); component.placedFields = [
      {
        type: 'signature',
        page: 1,
        xPercent: 25,
        yPercent: 75,
        pageWidthPt: 612,
        pageHeightPt: 792,
        required: true,
      },
    ];
    fixture.detectChanges();

    const docRow = hostEl.querySelector('mj-row.action-panel-doc');
    expect(docRow).not.toBeNull();
    expect(docRow?.querySelector('[mjRowLeading]')).not.toBeNull();
    expect(docRow?.querySelector('[mjRowContent]')?.textContent).toContain('Engagement-Agreement.pdf');
    expect(docRow?.querySelector('[mjRowTrailing] button')).not.toBeNull();

    const fieldBadge = hostEl.querySelector('mj-badge.action-panel-place-count');
    expect(fieldBadge).not.toBeNull();
    expect(fieldBadge?.textContent).toContain('1 field placed');

    // 4. Hint, error, and success states render mj-icon
    component.error = 'Missing recipient email.';
    component.success = 'Document sent for signature.';
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();

    expect(hostEl.querySelector('.action-panel-hint mj-icon')).not.toBeNull();
    expect(hostEl.querySelector('.action-panel-error mj-icon')).not.toBeNull();
    expect(hostEl.querySelector('.action-panel-success mj-icon')).not.toBeNull();

    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it('preserves all existing @Input() and @Output() contracts and submit validation', () => {
    const fixture = setupActionPanelFixture();
    const component = fixture.componentInstance;

    // Existing @Input defaults
    expect(component.mode).toBe('request');
    expect(component.threadId).toBe('');
    expect(component.contactEmail).toBe('');
    expect(component.contactName).toBe('');
    expect(component.Provider).toBeNull();

    // Existing @Output emitters
    expect(component.done).toBeInstanceOf(EventEmitter);
    expect(component.cancel).toBeInstanceOf(EventEmitter);

    // Request mode submit validation
    expect(component.canSubmit()).toBe(false);
    component.title = 'Need tax certificate';
    expect(component.canSubmit()).toBe(true);

    // Cancel emission
    const cancelSpy = vi.fn();
    component.cancel.subscribe(cancelSpy);
    const closeBtn = (fixture.nativeElement as HTMLElement).querySelector('.action-panel-close') as HTMLButtonElement;
    closeBtn.click();
    expect(cancelSpy).toHaveBeenCalledTimes(1);
  });
});
