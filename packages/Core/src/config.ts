/**
 * Runtime configuration for the Secure Messaging app.
 *
 * The app is designed to be **app-agnostic** — its core runs in any MemberJunction
 * instance using only core entities (MJ: Files, MJ: Artifacts) plus the configured
 * contact entity. The message backend is pluggable: by default messages live in the
 * self-contained __mj_BizAppsSecureMessaging.SecureMessage table; when running inside an instance
 * that has the Channel Messages entity (e.g. Izzy), the 'channel' backend mirrors
 * messages there so they flow through the AI pipeline.
 */
export type MessageBackend = 'owned' | 'channel';

export interface SecureMessagingConfig {  // case-violation-ok-legacy-back-compat: Legacy exported type contract (>14d) — renaming breaks consumers
    /**
     * Which message store to use.
     * - 'owned'   — self-contained __mj_BizAppsSecureMessaging.SecureMessage (default; no external deps)
     * - 'channel' — mirror into the 'Channel Messages' entity (requires that entity to exist)
     */
    messageBackend: MessageBackend;

    /**
     * Shared signing secret for the server-to-server **promote** endpoint (PRD §10). When set,
     * inbound promote calls (Izzy / the Outlook add-in backend) must present a valid
     * HMAC-SHA256 signature over `${timestamp}:${rawBody}` in the `x-sm-signature` header
     * (mirroring MJ's Slack signing-secret pattern). When empty, the promote REST route is
     * **disabled** (returns 503) — promotion is then only reachable via the authenticated
     * GraphQL RunAction surface. There is no insecure default.
     */
    promoteSecret: string;

    /**
     * Notify hook (PRD §9). When a message is sent, the app can email the other party a nudge
     * (with a fresh magic link for the contact). Delivery uses MJ's CommunicationEngine.
     */
    notify: {
        /** MJ CommunicationEngine provider name, e.g. 'SendGrid' or 'MS-Graph'. Empty ⇒ notifications no-op. */
        emailProvider: string;
        /** The From address for nudge emails. Empty ⇒ notifications no-op (providers require a From). */
        fromEmail: string;
        /** Optional From display name. */
        fromName: string;
        /**
         * Base URL of the contact-facing widget; the contact nudge links to `${this}/?ml=<token>`.
         * Must be the widget's public origin (NOT the staff app). Defaults to the dev widget on :4400.
         */
        portalBaseUrl: string;
    };
}

/**
 * Reads config from environment variables with app-agnostic defaults.
 *   SECURE_MESSAGING_MESSAGE_BACKEND = 'owned' | 'channel'   (default 'owned')
 *   SECURE_MESSAGING_PROMOTE_SECRET  = <shared signing secret> (default '' → promote REST disabled)
 *   SECURE_MESSAGING_EMAIL_PROVIDER  = 'SendGrid' | 'MS-Graph' (default '' → notify no-ops)
 *   SECURE_MESSAGING_FROM_EMAIL      = <from address>          (default '' → notify no-ops)
 *   SECURE_MESSAGING_FROM_NAME       = <from display name>     (default 'Secure Messaging')
 *   SECURE_MESSAGING_PORTAL_URL      = <widget public origin>  (default 'http://localhost:4400')
 */
export function loadSecureMessagingConfig(): SecureMessagingConfig {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    const backend = (process.env.SECURE_MESSAGING_MESSAGE_BACKEND || '').toLowerCase();
    return {
        messageBackend: backend === 'channel' ? 'channel' : 'owned',
        promoteSecret: process.env.SECURE_MESSAGING_PROMOTE_SECRET || '',
        notify: {
            emailProvider: process.env.SECURE_MESSAGING_EMAIL_PROVIDER || '',
            fromEmail: process.env.SECURE_MESSAGING_FROM_EMAIL || '',
            fromName: process.env.SECURE_MESSAGING_FROM_NAME || 'Secure Messaging',
            portalBaseUrl: (process.env.SECURE_MESSAGING_PORTAL_URL || 'http://localhost:4400').replace(/\/+$/, ''),
        },
    };
}

let _config: SecureMessagingConfig | null = null;

/** Returns the singleton config, loading it from the environment on first use. */
export function getSecureMessagingConfig(): SecureMessagingConfig {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    if (!_config) {
        _config = loadSecureMessagingConfig();
    }
    return _config;
}

/** Overrides config (primarily for tests or programmatic bootstrap). */
export function setSecureMessagingConfig(config: Partial<SecureMessagingConfig>): void {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    _config = { ...getSecureMessagingConfig(), ...config };
}
