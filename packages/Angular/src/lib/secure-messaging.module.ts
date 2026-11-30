import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ArtifactsModule } from '@memberjunction/ng-artifacts';
import { MJPageLayoutComponent } from '@memberjunction/ng-ui-components';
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
  MJSurfaceBodyDirective,
  MJSurfaceComponent,
  MJSurfaceFooterDirective,
  MJSurfaceHeaderDirective,
} from '@memberjunction/ui-primitives-core/angular';

import { GeneratedFormsModule } from './generated/generated-forms.module';
import { SecureMessagingArtifactPreviewComponent } from './secure-messaging-artifact-preview.component';
import { SecureMessagingExecutiveComponent } from './secure-messaging-executive.component';
import { SecureMessagingClientWorkspaceComponent } from './secure-messaging-client-workspace.component';
import { SecureMessagingActionPanelComponent } from './secure-messaging-action-panel.component';
import { SecureMessagingFieldPlacerComponent } from './secure-messaging-field-placer.component';
import { SecureMessagingResource } from './secure-messaging-executive.resource';
import { SecureMessagingUnreadThreadsWidgetComponent } from './widgets/unread-threads-widget.component';
import { SecureMessagingActionQueueWidgetComponent } from './widgets/action-queue-widget.component';
// Side-effect import: triggers @RegisterClass for SecureMessagingApplication
import './secure-messaging.application';

@NgModule({
  declarations: [
    SecureMessagingExecutiveComponent,
    SecureMessagingClientWorkspaceComponent,
    SecureMessagingActionPanelComponent,
    SecureMessagingFieldPlacerComponent,
    SecureMessagingResource
  ],
  imports: [
    CommonModule,
    FormsModule,
    ArtifactsModule,
    MJPageLayoutComponent,
    MJSurfaceComponent,
    MJSurfaceHeaderDirective,
    MJSurfaceBodyDirective,
    MJSurfaceFooterDirective,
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
    GeneratedFormsModule,
    SecureMessagingArtifactPreviewComponent,
    SecureMessagingUnreadThreadsWidgetComponent,
    SecureMessagingActionQueueWidgetComponent
  ],
  exports: [
    GeneratedFormsModule,
    SecureMessagingArtifactPreviewComponent,
    SecureMessagingUnreadThreadsWidgetComponent,
    SecureMessagingActionQueueWidgetComponent,
    SecureMessagingExecutiveComponent,
    SecureMessagingClientWorkspaceComponent,
    SecureMessagingActionPanelComponent,
    SecureMessagingFieldPlacerComponent,
    SecureMessagingResource
  ]
})
export class SecureMessagingModule {}
