import { Component, EventEmitter, Inject, Input, OnInit, Output, ChangeDetectorRef } from '@angular/core';
import { IMetadataProvider, Metadata, RunView } from '@memberjunction/core';
import { GraphQLDataProvider, GraphQLActionClient } from '@memberjunction/graphql-dataprovider';
import {
  mjBizAppsSecureMessagingFileRequestEntity,
  SecureMessagingEngineBase,
} from '@mj-biz-apps/secure-messaging-entities';
import { PlacedField } from './secure-messaging-field-placer.component';

interface SignaturePlacementFieldPayload {
  type: PlacedField['type'];
  page: number;
  xPercent: number;
  yPercent: number;
  pageWidthPt: number;
  pageHeightPt: number;
  required: boolean;
}

interface SignatureRecipientPayload {
  email: string;
  name?: string;
  fields?: SignaturePlacementFieldPayload[];
}

/**
 * Shared action panel for staff-initiated thread actions: requesting files from the contact,
 * and sending a document for e-signature. Embedded by both the Executive Inbox and the Client
 * Workspace so the request/signature logic lives in one place.
 *
 * It is self-contained — given a `threadId` and the contact's `contactEmail`, it resolves the
 * portal session, loads signature accounts + thread documents, and submits:
 *   - 'request'   → creates a `File Requests` row (Pending).
 *   - 'signature' → invokes MJ's shipped `Send Document for Signature` action (which wraps
 *                   SignatureEngine.SendForSignature) via the data provider.
 *
 * Emits `done` after a successful create/send, and `cancel` when dismissed.
 */
@Component({
  standalone: false,
  selector: 'mj-secure-messaging-action-panel',
  template: `
<mj-surface class="action-panel-surface" Level="bare" [Frameless]="true" Padding="none">
<mj-card class="action-panel" Level="elevated" Elevation="sm" Padding="md" Gap="sm">
  <div mjCardHeader class="action-panel-header">
    <i [class]="mode === 'request' ? 'fa-solid fa-folder-plus' : 'fa-solid fa-file-signature'" aria-hidden="true"></i>
    <span>{{ mode === 'request' ? 'Request files from contact' : 'Send a document for signature' }}</span>
    <button class="action-panel-close" type="button" title="Cancel" aria-label="Cancel" (click)="cancel.emit()">
      <i class="fa-solid fa-xmark" aria-hidden="true"></i>
    </button>
  </div>

  <div mjCardBody class="action-panel-body">
  <input class="action-panel-input" type="text" [(ngModel)]="title"
    [placeholder]="mode === 'request' ? 'What files do you need? (title)' : 'Document title'">

  @if (mode === 'request') {
    <textarea class="action-panel-input" rows="2" [(ngModel)]="instructions"
      placeholder="Instructions (optional)"></textarea>
  }

  @if (mode === 'signature') {
    <label class="action-panel-label">Signature account</label>
    @if (signatureAccounts.length > 0) {
      <select class="action-panel-input" [(ngModel)]="selectedAccountId">
        @for (acct of signatureAccounts; track acct.id) {
          <option [value]="acct.id">{{ acct.label }}</option>
        }
      </select>
    } @else {
      <div class="action-panel-hint">
        <mj-icon Name="info" Size="xs" Tone="warning" [Decorative]="true" />
        <span>No active signature accounts are configured. Add one in MJ: Signature Accounts.</span>
      </div>
    }
    <label class="action-panel-label">Document to sign</label>
    <!-- Pick a document; its bytes are sent inline (base64) straight to the signature provider
         via MJ's "Send Document for Signature" action — no file-storage upload needed. -->
    <div class="action-panel-upload">
      <input #sigFileInput type="file" class="action-panel-file-input"
        accept=".pdf,.docx,.doc" (change)="onSignatureFileChosen($event)">
      @if (pickedDoc) {
        <mj-row class="action-panel-doc" Density="sm" [Interactive]="false">
          <span mjRowLeading class="action-panel-doc-icon" aria-hidden="true">
            <i class="fa-solid fa-file-lines"></i>
          </span>
          <span mjRowContent class="action-panel-doc-name">{{ pickedDoc.filename }}</span>
          <span mjRowTrailing>
            <button class="action-panel-doc-remove" type="button" title="Remove" aria-label="Remove document" (click)="pickedDoc = null">
              <i class="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
          </span>
        </mj-row>
      } @else {
        <button class="action-panel-upload-btn" type="button" (click)="sigFileInput.click()">
          <i class="fa-solid fa-paperclip" aria-hidden="true"></i> Choose a document
        </button>
      }
    </div>

    <!-- Field placement: staff visually drop signature/date/etc. onto the actual document. Since
         uploaded PDFs have no predictable marker text, coordinate placement (not anchor text) is the
         reliable path. Requires a picked PDF to render. -->
    @if (pickedDoc) {
      <label class="action-panel-label">Signing fields</label>
      <div class="action-panel-place">
        <button class="action-panel-place-btn" type="button" (click)="openPlacer()">
          <i class="fa-solid fa-hand-pointer" aria-hidden="true"></i>
          {{ placedFields.length > 0 ? 'Edit field placement' : 'Place fields on document' }}
        </button>
        @if (placedFields.length > 0) {
          <mj-badge class="action-panel-place-count" Tone="success" Variant="subtle" Size="sm" Pill Icon="check">
            {{ placedFields.length }} field{{ placedFields.length === 1 ? '' : 's' }} placed
          </mj-badge>
        }
      </div>
      <div class="action-panel-hint">
        <mj-icon Name="info" Size="xs" Tone="neutral" [Decorative]="true" />
        <span>Drop where the contact should sign. If you place no fields, the provider chooses a default location.</span>
      </div>
    }
  }

  @if (error) {
    <div class="action-panel-error">
      <mj-icon Name="alert-triangle" Size="sm" Tone="error" [Decorative]="true" />
      <span>{{ error }}</span>
    </div>
  }
  @if (success) {
    <div class="action-panel-success">
      <mj-icon Name="check" Size="sm" Tone="success" [Decorative]="true" />
      <span>{{ success }}</span>
    </div>
  }
  </div>
  <div mjCardFooter class="action-panel-footer">
    <button class="action-panel-submit" type="button" [disabled]="!canSubmit()" (click)="submit()">
      {{ submitting ? 'Working…' : (mode === 'request' ? 'Send request' : 'Create & send') }}
    </button>
  </div>
</mj-card>
</mj-surface>

@if (showPlacer && pickedDoc) {
  <mj-secure-messaging-field-placer
    [contentBase64]="pickedDoc.contentBase64"
    [filename]="pickedDoc.filename"
    (placedFields)="onFieldsPlaced($event)"
    (cancel)="showPlacer = false">
  </mj-secure-messaging-field-placer>
}
`,
  styles: [`
.action-panel-surface {
  display: block;
}
.action-panel {
  margin: 12px 0;
}
.action-panel-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  font-size: 13px;
  color: var(--mj-text-primary);
  min-width: 0;
}
.action-panel-header span {
  min-width: 0;
  overflow-wrap: anywhere;
}
.action-panel-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.action-panel-close {
  margin-left: auto;
  background: none;
  border: none;
  cursor: pointer;
  color: var(--mj-text-muted);
  font-size: 14px;
}
.action-panel-input {
  width: 100%;
  box-sizing: border-box;
  margin-bottom: 8px;
  padding: 8px 10px;
  border: 1px solid var(--mj-border-default);
  border-radius: var(--mj-radius-control, 8px);
  background: var(--mj-bg-surface);
  color: var(--mj-text-primary);
  font-family: inherit;
  font-size: 13px;
  resize: vertical;
}
.action-panel-input:focus {
  outline: none;
  border-color: var(--mj-brand-primary);
}
.action-panel-label {
  display: block;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.4px;
  color: var(--mj-text-muted);
  margin-bottom: 4px;
}
.action-panel-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--mj-text-muted);
  margin-bottom: 8px;
}
.action-panel-place { display: flex; align-items: center; gap: 10px; margin-bottom: 4px; flex-wrap: wrap; }
.action-panel-place-btn {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 7px 12px; font-size: 13px; font-weight: 500;
  border: 1px solid var(--mj-brand-primary); border-radius: 6px;
  background: var(--mj-bg-surface); color: var(--mj-brand-primary); cursor: pointer;
}
.action-panel-place-btn:hover { background: color-mix(in srgb, var(--mj-brand-primary) 10%, var(--mj-bg-surface)); }
.action-panel-file-input { display: none; }
.action-panel-upload { margin: 6px 0 10px; }
.action-panel-upload-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  font-size: 13px;
  border: 1px dashed var(--mj-border-default);
  border-radius: 6px;
  background: var(--mj-bg-surface-sunken);
  color: var(--mj-text-secondary);
  cursor: pointer;
}
.action-panel-upload-btn:hover { border-color: var(--mj-brand-primary); color: var(--mj-brand-primary); }
.action-panel-doc {
  --mj-row-bg: var(--mj-bg-surface-sunken);
  --mj-row-border: var(--mj-border-default);
  --mj-row-radius: var(--mj-radius-control, 6px);
  --mj-row-padding-block: 6px;
  --mj-row-padding-inline: 12px;
  font-size: 13px;
  color: var(--mj-text-primary);
}
.action-panel-doc-icon { color: var(--mj-brand-primary); }
.action-panel-doc-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.action-panel-doc-remove {
  border: none; background: transparent; cursor: pointer;
  color: var(--mj-text-muted); padding: 0; display: flex; align-items: center;
}
.action-panel-doc-remove:hover { color: var(--mj-status-error-text); }
.action-panel-error {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--mj-status-error-text);
  margin-bottom: 8px;
}
.action-panel-success {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  color: var(--mj-status-success-text);
  margin-bottom: 8px;
}
.action-panel-footer {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 8px;
}
.action-panel-submit {
  padding: 7px 16px;
  border: none;
  border-radius: var(--mj-radius-control, 8px);
  background: var(--mj-brand-primary);
  color: var(--mj-brand-on-primary);
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.action-panel-submit:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
`]
})
export class SecureMessagingActionPanelComponent implements OnInit {
  /** Which action this panel performs. */
  @Input() mode: 'request' | 'signature' = 'request';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  /** The conversation thread the action targets. */
  @Input() threadId = '';
  /** The contact's email — used as the signer recipient. */
  @Input() contactEmail = '';
  /** The contact's display name — shown as the signer's name in the signing ceremony/emails. */
  @Input() contactName = '';
  /** Optional metadata provider override for multi-provider Angular hosts. */
  @Input() Provider: IMetadataProvider | null = null;

  /** Active metadata provider (explicit `@Input() Provider` or default global provider). */
  public get ProviderToUse(): IMetadataProvider {
    return this.Provider ?? Metadata.Provider;
  }

  /** Emitted after a successful create/send. */
  @Output() done = new EventEmitter<void>();  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  /** Emitted when the panel is dismissed without submitting. */
  @Output() cancel = new EventEmitter<void>();  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  title = '';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  instructions = '';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  submitting = false;  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  error = '';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  success = '';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  signatureAccounts: { id: string; label: string }[] = [];  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  selectedAccountId = '';  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  /** The document picked to sign — bytes held as base64, sent inline to the signature provider. */
  pickedDoc: { filename: string; contentType: string; contentBase64: string } | null = null;  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  /** Whether the full-screen drag-and-drop field placer modal is open. */
  showPlacer = false;  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  /** Fields the staffer placed on the document via the placer — sent as coordinate placement. */
  placedFields: PlacedField[] = [];  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility

  constructor(@Inject(ChangeDetectorRef) private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    if (this.mode === 'signature') {
      void this.loadSignatureAccounts();
    }
  }

  canSubmit(): boolean {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    if (this.submitting || !this.title.trim()) return false;
    if (this.mode === 'signature') {
      return !!this.selectedAccountId && !!this.pickedDoc;
    }
    return true;
  }

  async submit(): Promise<void> {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    const title = this.title.trim();
    if (!title || !this.threadId || this.submitting) return;

    this.submitting = true;
    this.error = '';
    try {
      const sessionId = await this.resolvePortalSessionId(this.threadId);
      if (!sessionId) {
        this.error = 'No active portal session was found for this conversation.';
        return;
      }

      if (this.mode === 'request') {
        const entity = await this.ProviderToUse.GetEntityObject<mjBizAppsSecureMessagingFileRequestEntity>(
          'MJ_BizApps_SecureMessaging: File Requests'
        );
        entity.NewRecord();
        entity.PortalSessionID = sessionId;
        entity.ThreadID = this.threadId;
        entity.Title = title;
        entity.Status = 'Pending';
        if (this.instructions.trim()) entity.Instructions = this.instructions.trim();
        if (!(await entity.Save())) {
          this.error = entity.LatestResult?.Message || 'Failed to create file request.';
          return;
        }
      } else {
        if (!this.selectedAccountId) { this.error = 'Select a signature account to send through.'; return; }
        if (!this.pickedDoc) { this.error = 'Choose a document to send for signature.'; return; }
        if (!this.contactEmail) { this.error = 'No contact email is available for this conversation.'; return; }

        // MJ's shipped 'Send Document for Signature' action wraps SignatureEngine (atomic
        // create + send). The document rides INLINE as base64 in the Documents param — the engine
        // hands the bytes straight to the provider (DocuSign), so no file-storage upload is needed.
        const actionId = await this.resolveActionId('Send Document for Signature');
        if (!actionId) {
          this.error = 'The signature action is not available in this environment.';
          return;
        }
        const portalSessionsEntityId = this.ProviderToUse.Entities.find(
          e => e.Name === 'MJ_BizApps_SecureMessaging: Portal Sessions'
        )?.ID;

        // Coordinate placement from the visual placer. Each placed field carries its normalized
        // position + the page's true point dimensions, so the provider positions it exactly on the
        // uploaded document. Name the signer so DocuSign shows a real name (not the raw email). When
        // no fields were placed, we send none and the provider applies its own default location.
        const recipient: SignatureRecipientPayload = { email: this.contactEmail };
        if (this.contactName.trim()) recipient.name = this.contactName.trim();
        if (this.placedFields.length > 0) {
          recipient.fields = this.placedFields.map(f => ({
            type: f.type,
            page: f.page,
            xPercent: f.xPercent,
            yPercent: f.yPercent,
            pageWidthPt: f.pageWidthPt,
            pageHeightPt: f.pageHeightPt,
            required: f.required,
          }));
        }

        const client = new GraphQLActionClient(this.ProviderToUse as GraphQLDataProvider);
        const result = await client.RunAction(actionId, [
          { Name: 'SignatureAccountID', Value: this.selectedAccountId, Type: 'Input' },
          { Name: 'Title', Value: title, Type: 'Input' },
          // Array/object params go over GraphQL as JSON strings (Value is a String scalar).
          { Name: 'Documents', Value: JSON.stringify([this.pickedDoc]), Type: 'Input' },
          { Name: 'Recipients', Value: JSON.stringify([recipient]), Type: 'Input' },
          { Name: 'EntityID', Value: portalSessionsEntityId, Type: 'Input' },
          { Name: 'RecordID', Value: sessionId, Type: 'Input' },
          // String scalar — send 'true', not boolean true, or GraphQL coercion rejects it.
          { Name: 'SendImmediately', Value: 'true', Type: 'Input' },
        ]);
        if (!result?.Success) {
          this.error = result?.Message || 'Failed to send for signature.';
          return;
        }
      }
      SecureMessagingEngineBase.Instance.InvalidateThread(this.threadId);
      // Show a brief confirmation before the host closes the panel, so success is never ambiguous.
      this.success = this.mode === 'request' ? 'File request sent to the contact.' : 'Document sent for signature.';
      this.submitting = false;
      this.cdr.detectChanges();
      setTimeout(() => this.done.emit(), 1400);
      return;
    } catch (e) {
      console.error('Action panel submit failed', e);
      this.error = 'Something went wrong. Please try again.';
    } finally {
      this.submitting = false;
      this.cdr.detectChanges();
    }
  }

  /** Load active signature accounts via SecureMessagingEngineBase (cached, CacheLocal: false). */
  private async loadSignatureAccounts(): Promise<void> {
    try {
      await SecureMessagingEngineBase.Instance.Config(false, undefined, this.ProviderToUse);
      this.signatureAccounts = SecureMessagingEngineBase.Instance.GetActiveSignatureAccountOptions();
      this.selectedAccountId = this.signatureAccounts[0]?.id ?? '';
      this.cdr.detectChanges();
    } catch (e) {
      console.error('Failed to load signature accounts', e);
    }
  }

  /**
   * Read the chosen file as base64 and hold it as the document to sign. No upload — the bytes are
   * passed INLINE to MJ's 'Send Document for Signature' action (Documents param), which hands them
   * straight to the provider (DocuSign). This is MJ's canonical e-signature convention.
   */
  onSignatureFileChosen(event: Event): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = ''; // allow re-picking the same file
    if (!file) return;

    this.error = '';
    const reader = new FileReader();
    reader.onload = () => {
      // FileReader gives a data URL: "data:<mime>;base64,<data>" — strip the prefix.
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.slice(result.indexOf(',') + 1) : result;
      this.pickedDoc = {
        filename: file.name,
        contentType: file.type || 'application/pdf',
        contentBase64: base64,
      };
      // A new document invalidates any fields placed on the previous one.
      this.placedFields = [];
      this.cdr.detectChanges();
    };
    reader.onerror = () => {
      this.error = 'Could not read the selected file.';
      this.cdr.detectChanges();
    };
    reader.readAsDataURL(file);
  }

  /** Open the drag-and-drop placer modal (only meaningful once a document is picked). */
  openPlacer(): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    if (!this.pickedDoc) return;
    this.showPlacer = true;
    this.cdr.detectChanges();
  }

  /** Receive the placed fields from the modal and close it. */
  onFieldsPlaced(fields: PlacedField[]): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    this.placedFields = fields;
    this.showPlacer = false;
    this.cdr.detectChanges();
  }

  /** Resolve an Action's ID by name via SecureMessagingEngineBase's cached action lookup. */
  private async resolveActionId(name: string): Promise<string | null> {
    return SecureMessagingEngineBase.Instance.ResolveActionId(name, undefined, this.ProviderToUse);
  }

  /**
   * Newest active portal session ID for a thread. In v2 sessions are per-contact (not per-thread),
   * so resolve the thread's contact first, then that contact's newest active session.
   */
  private async resolvePortalSessionId(threadId: string): Promise<string | null> {
    const rv = RunView.FromMetadataProvider(this.ProviderToUse);
    const threadRes = await rv.RunView<{ ID: string; ContactID: string }>({
      EntityName: 'MJ_BizApps_SecureMessaging: Secure Threads',
      ExtraFilter: `ID = '${threadId.replace(/'/g, "''")}'`,
      Fields: ['ID', 'ContactID'],
      MaxRows: 1,
      ResultType: 'simple',
    });
    const thread = threadRes.Success ? threadRes.Results?.[0] : undefined;
    if (!thread?.ContactID) return null;

    const sessRes = await rv.RunView<{ ID: string }>({
      EntityName: 'MJ_BizApps_SecureMessaging: Portal Sessions',
      ExtraFilter: `ContactID = '${thread.ContactID.replace(/'/g, "''")}' AND Status = 'Active'`,
      Fields: ['ID'],
      OrderBy: 'LastAccessedAt DESC',
      MaxRows: 1,
      ResultType: 'simple',
    });
    if (sessRes.Success && sessRes.Results && sessRes.Results.length > 0) {
      return sessRes.Results[0].ID;
    }
    return null;
  }
}
