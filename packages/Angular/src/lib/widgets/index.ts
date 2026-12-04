export * from './widget-shared';
export * from './unread-threads-widget.component';
export * from './action-queue-widget.component';

import { LoadSecureMessagingActionQueueWidget } from './action-queue-widget.component';
import { LoadSecureMessagingUnreadThreadsWidget } from './unread-threads-widget.component';

/**
 * Tree-shaking retention helper ensuring all Secure Messaging compiled Angular widgets
 * remain registered in `MJGlobal.Instance.ClassFactory` under `BaseDashboardPart`.
 */
export function LoadSecureMessagingWidgets(): void {
  LoadSecureMessagingUnreadThreadsWidget();
  LoadSecureMessagingActionQueueWidget();
}
