/*
 * Public API surface of @mj-biz-apps/secure-messaging-ng.
 * Exports only symbols defined within this package (zero cross-package re-exports).
 */

import { LoadSecureMessagingClient as LoadSecureMessagingBaseClient } from './index';
import {
  LoadSecureMessagingWidgets,
  SecureMessagingActionQueueWidgetComponent,
  SecureMessagingUnreadThreadsWidgetComponent,
} from './lib/widgets/index';

export { CLASS_REGISTRATIONS } from './lib/generated/class-registrations-manifest';

// Generated entity forms module & form components (OpenApp Dual Form Registration Parity)
export * from './lib/generated/generated-forms.module';
export * from './lib/generated/Entities/mjBizAppsSecureMessagingFileRequest/mjbizappssecuremessagingfilerequest.form.component';
export * from './lib/generated/Entities/mjBizAppsSecureMessagingMessageFile/mjbizappssecuremessagingmessagefile.form.component';
export * from './lib/generated/Entities/mjBizAppsSecureMessagingPortalMagicLink/mjbizappssecuremessagingportalmagiclink.form.component';
export * from './lib/generated/Entities/mjBizAppsSecureMessagingPortalSession/mjbizappssecuremessagingportalsession.form.component';
export * from './lib/generated/Entities/mjBizAppsSecureMessagingSecureMessage/mjbizappssecuremessagingsecuremessage.form.component';
export * from './lib/generated/Entities/mjBizAppsSecureMessagingSecureThread/mjbizappssecuremessagingsecurethread.form.component';

// Module
export * from './lib/secure-messaging.module';

// Staff components & Application
export * from './lib/secure-messaging.contracts';
export * from './lib/secure-messaging-artifact-preview.component';
export * from './lib/secure-messaging-executive.component';
export * from './lib/secure-messaging-client-workspace.component';
export * from './lib/secure-messaging-action-panel.component';
export * from './lib/secure-messaging-executive.resource';
export * from './lib/secure-messaging.application';

// Pluggable compiled Angular dashboard widgets (BaseDashboardPart)
export * from './lib/widgets/index';

// Shared conversation UI (used by the external widget + any host) + its data-source contract
export * from './lib/conversation/data-source';
export * from './lib/conversation/conversation.module';
export * from './lib/conversation/components/secure-messaging.component';
export * from './lib/conversation/components/conversation.component';
export * from './lib/conversation/components/compose-box.component';
export * from './lib/conversation/components/message-bubble.component';
export * from './lib/conversation/components/auth-view.component';
export * from './lib/conversation/services/api.service';
export * from './lib/conversation/services/auth.service';

/**
 * Client-side bootstrap function for MJ Secure Messaging.
 * Extends the base client bootstrap to also anchor all compiled Angular dashboard widgets
 * registered under `BaseDashboardPart` so bundlers cannot tree-shake them.
 */
export function LoadSecureMessagingClient(): void {
  LoadSecureMessagingBaseClient();
  LoadSecureMessagingWidgets();
  void [
    SecureMessagingUnreadThreadsWidgetComponent,
    SecureMessagingActionQueueWidgetComponent,
  ];
}
