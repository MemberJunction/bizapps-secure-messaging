import { EventEmitter } from '@angular/core';
import { CompositeKey, EntityInfo, IMetadataProvider, UserInfo } from '@memberjunction/core';
import { UserInfoEngine } from '@memberjunction/core-entities';
import {
  IsJsonObject,
  type JsonObject,
  type JsonValue,
  type WidgetHostProps,
  type WidgetSizeClass,
  type WidgetSurface,
} from '@memberjunction/interactive-component-types';
import type { PanelConfig, WidgetDiscoveryMetadata } from '@memberjunction/ng-dashboard-viewer';
import { NavigationService } from '@memberjunction/ng-shared';

/** Canonical application name published in Secure Messaging widget discovery metadata. */
export const SECURE_MESSAGING_WIDGET_SOURCE_APP = 'Secure Messaging' as const;

/** Canonical catalog category published in Secure Messaging widget discovery metadata. */
export const SECURE_MESSAGING_WIDGET_CATEGORY = 'Secure Messaging' as const;

/** Semantic tone tokens supported by MJ UI Primitives (`mj-badge`, `mj-icon`, `mj-stat-tile`, `mj-metric`). */
export type SecureMessagingWidgetTone = 'neutral' | 'info' | 'success' | 'warning' | 'error';

/**
 * Surfaces supported by Secure Messaging widgets, extending MJ's {@link WidgetSurface}
 * union with `'mobile'` for mobile card-grid surfaces.
 */
export type SecureMessagingWidgetSurface = WidgetSurface | 'mobile';

/** Grid span recommendation for dashboard and home card-grid placement. */
export interface SecureMessagingWidgetDefaultSpan {  // case-violation-ok-legacy-back-compat: Legacy exported type contract (>14d) — renaming breaks consumers
  readonly colSpan: number;
  readonly rowSpan: number;
}

/**
 * Combined discovery descriptor satisfying both MJ P13 {@link WidgetDiscoveryMetadata}
 * (`SupportedSurfaces`, `CompiledWidgetClassName`, `Kind`, `Icon`, `Properties`, `SettingsSchema`)
 * and OpenApp widget catalog fields (`id`, `title`, `description`, `category`, `icon`, `kind`,
 * `classRegistrationKey`, `supportedSurfaces`, `defaultSizeClass`, `defaultSpan`, `sourceApp`).
 */
export interface SecureMessagingWidgetDiscoveryMetadata  // case-violation-ok-legacy-back-compat: Legacy exported type contract (>14d) — renaming breaks consumers
  extends Omit<WidgetDiscoveryMetadata, 'SupportedSurfaces'> {
  readonly SupportedSurfaces: readonly SecureMessagingWidgetSurface[];
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly category: typeof SECURE_MESSAGING_WIDGET_CATEGORY;
  readonly icon: string;
  readonly kind: 'compiled-angular';
  readonly classRegistrationKey: string;
  readonly supportedSurfaces: readonly SecureMessagingWidgetSurface[];
  readonly defaultSizeClass: WidgetSizeClass;
  readonly defaultSpan: SecureMessagingWidgetDefaultSpan;
  readonly sourceApp: typeof SECURE_MESSAGING_WIDGET_SOURCE_APP;
}

/** Checks whether the active metadata provider exposes an entity and grants `CanRead` to the active user. */
export function canReadSecureMessagingEntity(  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  provider: IMetadataProvider | null | undefined,
  entityName: string,
): boolean {
  if (!provider) {
    return false;
  }
  const entityInfo: EntityInfo | undefined =
    typeof provider.EntityByName === 'function'
      ? provider.EntityByName(entityName)
      : provider.Entities?.find((entry) => entry.Name === entityName);
  if (!entityInfo) {
    return false;
  }
  const user: UserInfo | undefined = provider.CurrentUser;
  if (!user || typeof entityInfo.GetUserPermisions !== 'function') {
    return true;
  }
  try {
    return entityInfo.GetUserPermisions(user)?.CanRead === true;
  } catch {
    return false;
  }
}

/** Resolves the MJ Entity ID for a named entity on the active provider, or `null` when unavailable. */
export function resolveSecureMessagingEntityId(  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  provider: IMetadataProvider | null | undefined,
  entityName: string,
): string | null {
  if (!provider) {
    return null;
  }
  const entityInfo: EntityInfo | undefined =
    typeof provider.EntityByName === 'function'
      ? provider.EntityByName(entityName)
      : provider.Entities?.find((entry) => entry.Name === entityName);
  return entityInfo?.ID ? String(entityInfo.ID) : null;
}

/** Strips Markdown syntax into clean single-line plain text for widget summaries and previews. */
export function stripWidgetMarkdown(raw: string | null | undefined): string {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  if (!raw) {
    return '';
  }
  return raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Formats a date or ISO timestamp into a compact relative age label (`Just now`, `12m ago`, `3h ago`, `2d ago`). */
export function formatWidgetRelativeTime(  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  value: Date | string | null | undefined,
  now: Date = new Date(),
): string {
  if (!value) {
    return '';
  }
  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }
  const diffMs = Math.max(0, now.getTime() - parsed.getTime());
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) {
    return 'Just now';
  }
  if (minutes < 60) {
    return `${minutes}m ago`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours}h ago`;
  }
  const days = Math.floor(hours / 24);
  if (days < 14) {
    return `${days}d ago`;
  }
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/** Reads an optional nested `panel.config.props` map using MJ's `IsJsonObject` type guard. */
export function readPanelConfigProps(config: PanelConfig | null | undefined): JsonObject | null {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  if (!config) {
    return null;
  }
  const props = config['props'];
  if (typeof props !== 'object' || props === null || Array.isArray(props)) {
    return null;
  }
  return IsJsonObject(props) ? props : null;
}

/** Clamps an integer configuration setting into `[min, max]`, returning `fallback` when invalid. */
export function clampWidgetInt(  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  value: JsonValue | undefined,
  fallback: number,
  min: number,
  max: number,
): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  const rounded = Math.trunc(value);
  if (rounded < min) {
    return min;
  }
  if (rounded > max) {
    return max;
  }
  return rounded;
}

/** Resolves an integer widget setting with precedence: `WidgetHostProps.userSettings` -> `Panel.config.props` -> input fallback. */
export function resolveWidgetIntSetting(  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  widgetHostProps: WidgetHostProps | null | undefined,
  panelProps: JsonObject | null,
  key: string,
  fallback: number,
  min: number,
  max: number,
): number {
  const fromUser = widgetHostProps?.userSettings?.[key];
  if (typeof fromUser === 'number' && Number.isFinite(fromUser)) {
    return clampWidgetInt(fromUser, fallback, min, max);
  }
  const fromPanel = panelProps?.[key];
  if (typeof fromPanel === 'number' && Number.isFinite(fromPanel)) {
    return clampWidgetInt(fromPanel, fallback, min, max);
  }
  return clampWidgetInt(fallback, fallback, min, max);
}

/** Resolves a boolean widget setting with precedence: `WidgetHostProps.userSettings` -> `Panel.config.props` -> input fallback. */
export function resolveWidgetBooleanSetting(  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  widgetHostProps: WidgetHostProps | null | undefined,
  panelProps: JsonObject | null,
  key: string,
  fallback: boolean,
): boolean {
  const fromUser = widgetHostProps?.userSettings?.[key];
  if (typeof fromUser === 'boolean') {
    return fromUser;
  }
  const fromPanel = panelProps?.[key];
  if (typeof fromPanel === 'boolean') {
    return fromPanel;
  }
  return fallback;
}

/** Resolves a string-enum widget setting with precedence: `WidgetHostProps.userSettings` -> `Panel.config.props` -> input fallback. */
export function resolveWidgetEnumSetting<T extends string>(  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  widgetHostProps: WidgetHostProps | null | undefined,
  panelProps: JsonObject | null,
  key: string,
  allowed: readonly T[],
  fallback: T,
): T {
  const fromUser = widgetHostProps?.userSettings?.[key];
  if (typeof fromUser === 'string') {
    const matched = allowed.find((item) => item === fromUser);
    if (matched) {
      return matched;
    }
  }
  const fromPanel = panelProps?.[key];
  if (typeof fromPanel === 'string') {
    const matched = allowed.find((item) => item === fromPanel);
    if (matched) {
      return matched;
    }
  }
  return fallback;
}

/** Returns `true` when the widget is rendered on a compact surface (`tray`, `desktop-widget`, `companion`, `mobile`, or `hostContext.isCompact`). */
export function isCompactWidgetSurface(widgetHostProps: WidgetHostProps | null | undefined): boolean {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  if (!widgetHostProps) {
    return false;
  }
  if (widgetHostProps.hostContext?.isCompact) {
    return true;
  }
  const surface: string = widgetHostProps.surface;
  return surface === 'tray' || surface === 'desktop-widget' || surface === 'companion' || surface === 'mobile';
}

/**
 * Persists widget preference changes through the host's `onSaveUserSettings` bridge and
 * `UserInfoEngine.Instance` (`MJ: User Settings`), never browser storage.
 */
export function persistWidgetSettings(  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  widgetHostProps: WidgetHostProps | null | undefined,
  userStateScope: string | null | undefined,
  fallbackSettingKey: string,
  nextSettings: JsonObject,
  settingsEmitter: EventEmitter<JsonObject>,
): WidgetHostProps | null {
  settingsEmitter.emit(nextSettings);

  let updatedHostProps: WidgetHostProps | null = widgetHostProps ?? null;
  if (widgetHostProps) {
    updatedHostProps = {
      ...widgetHostProps,
      userSettings: nextSettings,
    };
    if (typeof widgetHostProps.onSaveUserSettings === 'function') {
      void widgetHostProps.onSaveUserSettings(nextSettings);
      return updatedHostProps;
    }
  }

  const settingKey = userStateScope && userStateScope.trim().length > 0
    ? `${userStateScope.trim()}/${fallbackSettingKey}`
    : fallbackSettingKey;
  try {
    UserInfoEngine.Instance.SetSettingDebounced(settingKey, JSON.stringify(nextSettings));
  } catch {
    // Non-fatal in stripped unit-test environments without a loaded UserInfoEngine user context.
  }

  return updatedHostProps;
}

/** Routes record-open requests cleanly across dashboard panel events, `WidgetHostProps.onOpenRecord`, and `NavigationService`. */
export function openWidgetEntityRecord(options: {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
  entityName: string;
  recordId: string;
  hasPanelNavListener: boolean;
  requestPanelOpen: (entityName: string, recordId: string) => void;
  widgetHostProps: WidgetHostProps | null | undefined;
  navigationService: NavigationService | null;
}): void {
  if (!options.recordId) {
    return;
  }
  if (options.hasPanelNavListener) {
    options.requestPanelOpen(options.entityName, options.recordId);
    return;
  }
  if (options.widgetHostProps?.onOpenRecord) {
    void options.widgetHostProps.onOpenRecord({
      entityName: options.entityName,
      primaryKey: [{ fieldName: 'ID', value: options.recordId }],
      openMode: 'default',
    });
    return;
  }
  if (options.navigationService) {
    options.navigationService.OpenEntityRecord(options.entityName, CompositeKey.FromID(options.recordId));
  }
}
