import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Metadata, RunView } from '@memberjunction/core';
import { UserCache } from '@memberjunction/sqlserver-dataprovider';
import { CommunicationEngine } from '@memberjunction/communication-engine';
import { NotificationEngine } from '@memberjunction/notifications';
import {
    PortalAuthService,
    getFileStore,
    setSecureMessagingConfig,
} from '@mj-biz-apps/secure-messaging-core';
import {
    SECURE_MESSAGING_NOTIFICATION_TYPES,
    SECURE_MESSAGING_NOTIFICATION_TYPE_IDS,
    SECURE_MESSAGING_APPLICATION_ID,
    secureMessagingNotifier,
    notifyInboundSecureMessage,
    notifyFileRequestFulfilled,
    buildInboundMessageNotificationParams,
    buildFileRequestFulfilledNotificationParams,
    stampNotificationsActionCompleted,
    acknowledgeThreadInboundNotifications,
    acknowledgeFileRequestFulfilledNotifications,
    clearNotificationDedupCache,
    formatOpaqueReference,
    acknowledgeFileRequest,
    SecureMessageServerEntity,
    FileRequestServerEntity,
    SecureThreadServerEntity,
} from '../../dist/index.js';
import { fulfillFileRequest } from '../../dist/handlers/fileRequests.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../../..');

const THREAD_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_THREAD_ID = '11111111-1111-4111-8111-222222222222';
const MESSAGE_ID = '22222222-2222-4222-8222-222222222222';
const FILE_REQUEST_ID = '33333333-3333-4333-8333-333333333333';
const STAFF_OWNER_ID = '44444444-4444-4444-8444-444444444444';
const STAFF_CO_OWNER_ID = '55555555-5555-4555-8555-555555555555';
const OUTSIDER_USER_ID = '66666666-6666-4666-8666-666666666666';
const SESSION_ID = '77777777-7777-4777-8777-777777777777';
const CONTACT_ID = '88888888-8888-4888-8888-888888888888';
const SYSTEM_USER = { ID: '99999999-9999-4999-8999-999999999999', Email: 'system@example.com' };

// Adversarial secret canaries that MUST NEVER appear in any notification field.
const CANARY_SECRETS = [
    'CONFIDENTIAL_MERGER_OFFER_$420M',
    'SECRET_BOARD_INVESTIGATION_2026',
    'CEO_SSN_123-45-6789_TaxReturn.pdf',
    'Upload unredacted whistleblower memo',
    'sm_ml_TOPSECRET_MAGIC_LINK_9999',
    'sm_SESSION_SECRET_TOKEN_8888',
    'whistleblower@secretcorp.com',
    'Jane Whistleblower',
];

function assertNoPlaintextLeakage(params) {
    const serialized = JSON.stringify(params);
    for (const secret of CANARY_SECRETS) {
        assert.equal(
            serialized.includes(secret),
            false,
            `SECURITY VIOLATION: secret "${secret}" leaked into notification payload: ${serialized}`
        );
    }
    // Check explicit forbidden keys across templateData and resourceConfiguration
    const forbiddenKeys = [
        'content', 'body', 'messageBody', 'plaintext', 'subject',
        'filename', 'originalFilename', 'originalname', 'instructions',
        'fileRequestTitle', 'contactEmail', 'contactName', 'sender',
        'senderEmail', 'rawToken', 'magicLinkToken', 'portalUrl', 'token',
    ];
    for (const container of [params.templateData ?? {}, params.resourceConfiguration ?? {}]) {
        for (const key of Object.keys(container)) {
            assert.equal(
                forbiddenKeys.includes(key),
                false,
                `SECURITY VIOLATION: forbidden key "${key}" present in notification payload`
            );
        }
    }
}

function createMockRes() {
    const state = { statusCode: 200, body: null };
    return {
        state,
        status(code) {
            state.statusCode = code;
            return this;
        },
        json(payload) {
            state.body = payload;
            return this;
        },
    };
}

function createMockNotificationRow(initial = {}) {
    const data = { ActionCompletedAt: null, ...initial };
    let saveCalls = 0;
    return {
        data,
        get saveCalls() { return saveCalls; },
        Get(field) { return data[field]; },
        Set(field, value) { data[field] = value; },
        async Save() {
            saveCalls++;
            return true;
        },
        LatestResult: { CompleteMessage: '' },
    };
}

describe('Secure Messaging — Unified Inbox Metadata & Static Guards', () => {
    it('ships both MJ: User Notification Types records with required Edge 10 Unified Inbox fields and directoryOrder entry', () => {
        const rootSync = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'metadata/.mj-sync.json'), 'utf8'));
        assert.ok(Array.isArray(rootSync.directoryOrder), 'metadata/.mj-sync.json must define directoryOrder');
        assert.ok(
            rootSync.directoryOrder.includes('notification-types'),
            'metadata/.mj-sync.json directoryOrder must include "notification-types"'
        );

        const dirSync = JSON.parse(
            fs.readFileSync(path.join(REPO_ROOT, 'metadata/notification-types/.mj-sync.json'), 'utf8')
        );
        assert.equal(dirSync.entity, 'MJ: User Notification Types');

        const records = JSON.parse(
            fs.readFileSync(
                path.join(REPO_ROOT, 'metadata/notification-types/.secure-messaging-notification-types.json'),
                'utf8'
            )
        );
        assert.equal(records.length, 2);

        const inbound = records.find(r => r.fields.Name === SECURE_MESSAGING_NOTIFICATION_TYPES.NEW_INBOUND_MESSAGE);
        assert.ok(inbound, 'Missing Secure Messaging: New Inbound Message metadata record');
        assert.equal(inbound.primaryKey.ID, SECURE_MESSAGING_NOTIFICATION_TYPE_IDS.NEW_INBOUND_MESSAGE);
        assert.equal(inbound.fields.DefaultPriority, 'High');
        assert.equal(inbound.fields.Priority, 5);
        assert.equal(inbound.fields.DefaultNeedsAction, true);
        assert.equal(inbound.fields.DefaultInApp, true);
        assert.equal(inbound.fields.DefaultEmail, true);
        assert.equal(inbound.fields.DefaultSMS, false);
        assert.equal(inbound.fields.Icon, 'fa-lock');
        assert.equal(inbound.fields.Color, '#1F5F99');
        assert.equal(inbound.fields.WrapInBrandKit, true);

        const fileReq = records.find(r => r.fields.Name === SECURE_MESSAGING_NOTIFICATION_TYPES.FILE_REQUEST_FULFILLED);
        assert.ok(fileReq, 'Missing Secure Messaging: File Request Fulfilled metadata record');
        assert.equal(fileReq.primaryKey.ID, SECURE_MESSAGING_NOTIFICATION_TYPE_IDS.FILE_REQUEST_FULFILLED);
        assert.equal(fileReq.fields.DefaultPriority, 'Normal');
        assert.equal(fileReq.fields.Priority, 10);
        assert.equal(fileReq.fields.DefaultNeedsAction, true);
        assert.equal(fileReq.fields.DefaultInApp, true);
        assert.equal(fileReq.fields.DefaultEmail, true);
        assert.equal(fileReq.fields.DefaultSMS, false);
        assert.equal(fileReq.fields.Icon, 'fa-file-shield');
        assert.equal(fileReq.fields.Color, '#2E7D32');
        assert.equal(fileReq.fields.WrapInBrandKit, true);
    });

    it('has ZERO direct writes to MJ: User Notifications via GetEntityObject or NewEntity in production source code', () => {
        const packagesDir = path.join(REPO_ROOT, 'packages');
        const violations = [];
        const walk = (dir) => {
            for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
                if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '__tests__') continue;
                const full = path.join(dir, entry.name);
                if (entry.isDirectory()) {
                    walk(full);
                } else if (/\.(ts|js|mjs)$/.test(entry.name) && !/\.(spec|test)\./.test(entry.name)) {
                    const src = fs.readFileSync(full, 'utf8');
                    if (/(GetEntityObject|NewEntity)\s*(<[^>]*>)?\s*\(\s*['"`]MJ: User Notifications['"`]/.test(src)) {
                        violations.push(path.relative(REPO_ROOT, full));
                    }
                }
            }
        };
        walk(packagesDir);
        assert.deepEqual(violations, [], `Direct writes to MJ: User Notifications found in: ${violations.join(', ')}`);
    });
});

describe('Secure Messaging — Adversarial Zero Plaintext Leakage Security Tests', () => {
    beforeEach(() => {
        clearNotificationDedupCache();
    });

    it('inbound message notification strips ALL plaintext bodies, subjects, PII, and tokens from every field', async () => {
        const origGetSystemUser = UserCache.Instance.GetSystemUser;
        const origRunViews = RunView.prototype.RunViews;
        const origConfig = NotificationEngine.Instance.Config;
        const origSend = NotificationEngine.Instance.SendNotification;
        const sentPayloads = [];

        UserCache.Instance.GetSystemUser = () => SYSTEM_USER;
        RunView.prototype.RunViews = async function () {
            return [
                {
                    Success: true,
                    Results: [{
                        ID: THREAD_ID,
                        CreatedByUserID: STAFF_OWNER_ID,
                        IsDeleted: false,
                        Status: 'Active',
                        Subject: 'SECRET_BOARD_INVESTIGATION_2026',
                    }],
                },
                {
                    Success: true,
                    Results: [
                        { RequestedByUserID: STAFF_CO_OWNER_ID },
                        { RequestedByUserID: STAFF_OWNER_ID.toUpperCase() }, // duplicate case variant
                    ],
                },
            ];
        };
        NotificationEngine.Instance.Config = async () => {};
        NotificationEngine.Instance.SendNotification = async (params) => {
            sentPayloads.push(params);
            return { success: true, deliveryChannels: { inApp: true, email: true, sms: false } };
        };

        try {
            // Hostile event object carrying every possible confidential field
            const hostileEvent = {
                threadId: THREAD_ID,
                messageId: MESSAGE_ID,
                direction: 'Inbound',
                sessionId: SESSION_ID,
                contactEmail: 'whistleblower@secretcorp.com',
                contactName: 'Jane Whistleblower',
                subject: 'SECRET_BOARD_INVESTIGATION_2026',
                content: 'CONFIDENTIAL_MERGER_OFFER_$420M',
                body: 'CONFIDENTIAL_MERGER_OFFER_$420M',
                filename: 'CEO_SSN_123-45-6789_TaxReturn.pdf',
                rawToken: 'sm_ml_TOPSECRET_MAGIC_LINK_9999',
                sessionToken: 'sm_SESSION_SECRET_TOKEN_8888',
            };

            await secureMessagingNotifier(hostileEvent);

            // Deduplicated to 2 distinct staff owners
            assert.equal(sentPayloads.length, 2);
            const recipients = sentPayloads.map(p => p.userId).sort();
            assert.deepEqual(recipients, [STAFF_OWNER_ID, STAFF_CO_OWNER_ID].sort());

            for (const params of sentPayloads) {
                assertNoPlaintextLeakage(params);
                assert.equal(params.typeNameOrId, SECURE_MESSAGING_NOTIFICATION_TYPES.NEW_INBOUND_MESSAGE);
                assert.equal(params.title, 'New encrypted message in secure thread');
                assert.equal(params.priority, 'High');
                assert.equal(params.needsAction, true);
                assert.equal(params.resourceRecordId, THREAD_ID);
                assert.equal(params.sourceApplicationId, SECURE_MESSAGING_APPLICATION_ID);
                assert.equal(params.templateData.threadId, THREAD_ID);
                assert.equal(params.templateData.threadReference, formatOpaqueReference('THR', THREAD_ID));
                assert.equal(params.templateData.messageId, MESSAGE_ID);
                assert.equal(params.resourceConfiguration.threadId, THREAD_ID);
                assert.equal(params.resourceConfiguration.recordId, THREAD_ID);
            }
        } finally {
            UserCache.Instance.GetSystemUser = origGetSystemUser;
            RunView.prototype.RunViews = origRunViews;
            NotificationEngine.Instance.Config = origConfig;
            NotificationEngine.Instance.SendNotification = origSend;
        }
    });

    it('file request fulfillment HTTP handler strips original filename, request title, and instructions from NotificationEngine', async () => {
        const origGetSystemUser = UserCache.Instance.GetSystemUser;
        const origStatus = PortalAuthService.Instance.contactThreadStatus;
        const origGetEntity = Metadata.prototype.GetEntityObject;
        const origStore = getFileStore().store;
        const origRunView = RunView.prototype.RunView;
        const origConfig = NotificationEngine.Instance.Config;
        const origSend = NotificationEngine.Instance.SendNotification;
        const sentPayloads = [];

        UserCache.Instance.GetSystemUser = () => SYSTEM_USER;
        PortalAuthService.Instance.contactThreadStatus = async () => 'Active';
        getFileStore().store = async () => ({
            messageFileId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
            artifactId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
            fileId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
            filename: 'CEO_SSN_123-45-6789_TaxReturn.pdf',
            contentType: 'application/pdf',
            size: 4096,
        });
        Metadata.prototype.GetEntityObject = async () => ({
            ID: FILE_REQUEST_ID,
            ThreadID: THREAD_ID,
            Title: 'Upload unredacted whistleblower memo',
            Instructions: 'CONFIDENTIAL_MERGER_OFFER_$420M',
            Status: 'Pending',
            RequestedByUserID: STAFF_OWNER_ID,
            FulfilledAt: null,
            async InnerLoad() { return true; },
            async Save() { return true; },
        });
        RunView.prototype.RunView = async function (params) {
            if (params.EntityName === 'MJ_BizApps_SecureMessaging: Secure Threads') {
                return {
                    Success: true,
                    Results: [{
                        ID: THREAD_ID,
                        CreatedByUserID: STAFF_CO_OWNER_ID,
                        IsDeleted: false,
                        Status: 'Active',
                        Subject: 'SECRET_BOARD_INVESTIGATION_2026',
                    }],
                };
            }
            return { Success: true, Results: [] };
        };
        NotificationEngine.Instance.Config = async () => {};
        NotificationEngine.Instance.SendNotification = async (params) => {
            sentPayloads.push(params);
            return { success: true, deliveryChannels: { inApp: true, email: true, sms: false } };
        };

        try {
            const req = {
                params: { threadId: THREAD_ID, requestId: FILE_REQUEST_ID },
                body: { complete: 'true' },
                portalSession: {
                    sessionId: SESSION_ID,
                    contactId: CONTACT_ID,
                    contactEmail: 'whistleblower@secretcorp.com',
                },
                file: {
                    originalname: 'CEO_SSN_123-45-6789_TaxReturn.pdf',
                    mimetype: 'application/pdf',
                    buffer: Buffer.from('CONFIDENTIAL_MERGER_OFFER_$420M'),
                },
            };
            const res = createMockRes();
            await fulfillFileRequest(req, res);

            assert.equal(res.state.statusCode, 201);
            assert.equal(sentPayloads.length, 1);

            const params = sentPayloads[0];
            assertNoPlaintextLeakage(params);
            assert.equal(params.userId, STAFF_OWNER_ID);
            assert.equal(params.typeNameOrId, SECURE_MESSAGING_NOTIFICATION_TYPES.FILE_REQUEST_FULFILLED);
            assert.equal(params.title, 'Secure file request fulfilled');
            assert.equal(params.priority, 'Normal');
            assert.equal(params.needsAction, true);
            assert.equal(params.resourceRecordId, FILE_REQUEST_ID);
            assert.equal(params.templateData.fileRequestId, FILE_REQUEST_ID);
            assert.equal(params.templateData.requestReference, formatOpaqueReference('FRQ', FILE_REQUEST_ID));
            assert.equal(params.templateData.threadId, THREAD_ID);
            assert.equal(params.templateData.fileCount, 1);
            assert.equal(params.resourceConfiguration.fileRequestId, FILE_REQUEST_ID);
            assert.equal(params.resourceConfiguration.fileCount, 1);
        } finally {
            UserCache.Instance.GetSystemUser = origGetSystemUser;
            PortalAuthService.Instance.contactThreadStatus = origStatus;
            Metadata.prototype.GetEntityObject = origGetEntity;
            getFileStore().store = origStore;
            RunView.prototype.RunView = origRunView;
            NotificationEngine.Instance.Config = origConfig;
            NotificationEngine.Instance.SendNotification = origSend;
        }
    });

    it('rejects plaintext smuggling via malformed non-UUID IDs in payload builders and senders', async () => {
        assert.throws(() => buildInboundMessageNotificationParams({
            recipientUserId: STAFF_OWNER_ID,
            threadId: 'CONFIDENTIAL_MERGER_OFFER_$420M',
        }));
        assert.throws(() => buildFileRequestFulfilledNotificationParams({
            recipientUserId: STAFF_OWNER_ID,
            fileRequestId: 'CEO_SSN_123-45-6789_TaxReturn.pdf',
            threadId: THREAD_ID,
        }));

        const origSend = NotificationEngine.Instance.SendNotification;
        let sendCalls = 0;
        NotificationEngine.Instance.SendNotification = async () => {
            sendCalls++;
            return { success: true, deliveryChannels: { inApp: true, email: true, sms: false } };
        };
        try {
            const r1 = await notifyInboundSecureMessage({
                threadId: 'CONFIDENTIAL_MERGER_OFFER_$420M',
                messageId: MESSAGE_ID,
                direction: 'Inbound',
            }, SYSTEM_USER);
            const r2 = await notifyFileRequestFulfilled({
                fileRequestId: 'CEO_SSN_123-45-6789_TaxReturn.pdf',
                threadId: THREAD_ID,
                requestedByUserId: STAFF_OWNER_ID,
                contextUser: SYSTEM_USER,
            });
            assert.deepEqual(r1, []);
            assert.equal(r2, null);
            assert.equal(sendCalls, 0);
        } finally {
            NotificationEngine.Instance.SendNotification = origSend;
        }
    });

    it('does NOT notify on intermediate multi-file uploads (complete=false) or on soft-deleted threads', async () => {
        const origGetSystemUser = UserCache.Instance.GetSystemUser;
        const origStatus = PortalAuthService.Instance.contactThreadStatus;
        const origGetEntity = Metadata.prototype.GetEntityObject;
        const origStore = getFileStore().store;
        const origRunViews = RunView.prototype.RunViews;
        const origRunView = RunView.prototype.RunView;
        const origSend = NotificationEngine.Instance.SendNotification;
        let sendCalls = 0;

        UserCache.Instance.GetSystemUser = () => SYSTEM_USER;
        PortalAuthService.Instance.contactThreadStatus = async () => 'Active';
        getFileStore().store = async () => ({
            messageFileId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
            artifactId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
            fileId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
            filename: 'part1.pdf',
            contentType: 'application/pdf',
            size: 1024,
        });
        Metadata.prototype.GetEntityObject = async () => ({
            ID: FILE_REQUEST_ID,
            ThreadID: THREAD_ID,
            Title: 'Multi-file packet',
            Status: 'Pending',
            RequestedByUserID: STAFF_OWNER_ID,
            async InnerLoad() { return true; },
            async Save() { return true; },
        });
        RunView.prototype.RunViews = async () => [
            { Success: true, Results: [{ ID: THREAD_ID, CreatedByUserID: STAFF_OWNER_ID, IsDeleted: true, Status: 'Active' }] },
            { Success: true, Results: [{ RequestedByUserID: STAFF_CO_OWNER_ID }] },
        ];
        RunView.prototype.RunView = async () => ({
            Success: true,
            Results: [{ ID: THREAD_ID, CreatedByUserID: STAFF_OWNER_ID, IsDeleted: true, Status: 'Active' }],
        });
        NotificationEngine.Instance.SendNotification = async () => {
            sendCalls++;
            return { success: true, deliveryChannels: { inApp: true, email: true, sms: false } };
        };

        try {
            // Intermediate multi-file upload (complete=false) must NOT trigger fulfillment notification
            const resPartial = createMockRes();
            await fulfillFileRequest(
                {
                    params: { threadId: THREAD_ID, requestId: FILE_REQUEST_ID },
                    body: { complete: 'false' },
                    portalSession: { sessionId: SESSION_ID, contactId: CONTACT_ID, contactEmail: 'c@example.com' },
                    file: { originalname: 'part1.pdf', mimetype: 'application/pdf', buffer: Buffer.from('abc') },
                },
                resPartial
            );
            assert.equal(resPartial.state.statusCode, 201);
            assert.equal(resPartial.state.body.status, 'pending');
            assert.equal(sendCalls, 0, 'Intermediate complete=false upload must not send File Request Fulfilled');

            await notifyInboundSecureMessage({ threadId: THREAD_ID, messageId: MESSAGE_ID, direction: 'Inbound' }, SYSTEM_USER);
            await notifyFileRequestFulfilled({ fileRequestId: FILE_REQUEST_ID, threadId: THREAD_ID, requestedByUserId: STAFF_OWNER_ID, contextUser: SYSTEM_USER });
            assert.equal(sendCalls, 0, 'Soft-deleted thread must emit zero notifications');
        } finally {
            UserCache.Instance.GetSystemUser = origGetSystemUser;
            PortalAuthService.Instance.contactThreadStatus = origStatus;
            Metadata.prototype.GetEntityObject = origGetEntity;
            getFileStore().store = origStore;
            RunView.prototype.RunViews = origRunViews;
            RunView.prototype.RunView = origRunView;
            NotificationEngine.Instance.SendNotification = origSend;
        }
    });
});

describe('Secure Messaging — External Boundary, Dedup & ActionCompletedAt Hooks', () => {
    beforeEach(() => {
        clearNotificationDedupCache();
    });

    it('keeps outbound staff->contact magic-link nudges strictly on CommunicationEngine and stamps ActionCompletedAt on open inbound notifications', async () => {
        const origGetSystemUser = UserCache.Instance.GetSystemUser;
        const origRunView = RunView.prototype.RunView;
        const origNotifySend = NotificationEngine.Instance.SendNotification;
        const origCommConfig = CommunicationEngine.Instance.Config;
        const origCommSend = CommunicationEngine.Instance.SendSingleMessage;
        const origGenMagic = PortalAuthService.Instance.generateMagicLink;

        let notificationEngineCalls = 0;
        let commEngineCalls = 0;
        const openRow = createMockNotificationRow({ ID: 'notif-1', ResourceRecordID: THREAD_ID });

        setSecureMessagingConfig({
            notify: {
                emailProvider: 'SendGrid',
                fromEmail: 'secure@example.com',
                fromName: 'Secure Portal',
                portalBaseUrl: 'https://portal.example.com',
            },
        });
        UserCache.Instance.GetSystemUser = () => SYSTEM_USER;
        PortalAuthService.Instance.generateMagicLink = async () => ({
            success: true,
            rawToken: 'sm_ml_fresh_token',
        });
        RunView.prototype.RunView = async function (params) {
            if (params.EntityName === 'MJ: User Notifications') {
                return { Success: true, Results: [openRow] };
            }
            return { Success: true, Results: [] };
        };
        NotificationEngine.Instance.SendNotification = async () => {
            notificationEngineCalls++;
            return { success: true, deliveryChannels: { inApp: true, email: true, sms: false } };
        };
        CommunicationEngine.Instance.Config = async () => {};
        CommunicationEngine.Instance.SendSingleMessage = async (provider, channel, msg) => {
            commEngineCalls++;
            assert.equal(provider, 'SendGrid');
            assert.equal(channel, 'Email');
            assert.equal(msg.To, 'contact@external.example');
            assert.ok(msg.Body.includes('sm_ml_fresh_token'));
            return { Success: true };
        };

        try {
            await secureMessagingNotifier({
                threadId: THREAD_ID,
                messageId: MESSAGE_ID,
                direction: 'Outbound',
                sessionId: SESSION_ID,
                contactEmail: 'contact@external.example',
                actorUserId: STAFF_OWNER_ID,
            });

            assert.equal(notificationEngineCalls, 0, 'External contact outbound nudge must NEVER call NotificationEngine');
            assert.equal(commEngineCalls, 1, 'External contact outbound nudge must stay on CommunicationEngine');
            assert.equal(openRow.saveCalls, 1, 'Staff reply must stamp ActionCompletedAt on open inbound notification');
            assert.ok(openRow.data.ActionCompletedAt instanceof Date);
        } finally {
            UserCache.Instance.GetSystemUser = origGetSystemUser;
            RunView.prototype.RunView = origRunView;
            NotificationEngine.Instance.SendNotification = origNotifySend;
            CommunicationEngine.Instance.Config = origCommConfig;
            CommunicationEngine.Instance.SendSingleMessage = origCommSend;
            PortalAuthService.Instance.generateMagicLink = origGenMagic;
        }
    });

    it('deduplicates repeated sends for the same messageId/recipient and allows retry after failure', async () => {
        const origGetSystemUser = UserCache.Instance.GetSystemUser;
        const origRunViews = RunView.prototype.RunViews;
        const origConfig = NotificationEngine.Instance.Config;
        const origSend = NotificationEngine.Instance.SendNotification;
        let attempt = 0;

        UserCache.Instance.GetSystemUser = () => SYSTEM_USER;
        RunView.prototype.RunViews = async () => [
            { Success: true, Results: [{ ID: THREAD_ID, CreatedByUserID: STAFF_OWNER_ID, IsDeleted: false, Status: 'Active' }] },
            { Success: true, Results: [] },
        ];
        NotificationEngine.Instance.Config = async () => {};
        NotificationEngine.Instance.SendNotification = async () => {
            attempt++;
            if (attempt === 1) {
                return { success: false, deliveryChannels: { inApp: false, email: false, sms: false }, errors: ['transient'] };
            }
            return { success: true, deliveryChannels: { inApp: true, email: true, sms: false } };
        };

        try {
            // 1st attempt fails -> dedup key is released
            await notifyInboundSecureMessage({ threadId: THREAD_ID, messageId: MESSAGE_ID, direction: 'Inbound' }, SYSTEM_USER);
            // 2nd attempt retries and succeeds -> dedup key is claimed
            await notifyInboundSecureMessage({ threadId: THREAD_ID, messageId: MESSAGE_ID, direction: 'Inbound' }, SYSTEM_USER);
            // 3rd attempt is deduplicated
            await notifyInboundSecureMessage({ threadId: THREAD_ID, messageId: MESSAGE_ID, direction: 'Inbound' }, SYSTEM_USER);

            assert.equal(attempt, 2);
        } finally {
            UserCache.Instance.GetSystemUser = origGetSystemUser;
            RunView.prototype.RunViews = origRunViews;
            NotificationEngine.Instance.Config = origConfig;
            NotificationEngine.Instance.SendNotification = origSend;
        }
    });

    it('stampNotificationsActionCompleted stamps open rows idempotently and degrades gracefully on pre-Edge-10 schemas', async () => {
        const origGetSystemUser = UserCache.Instance.GetSystemUser;
        const origRunView = RunView.prototype.RunView;
        const capturedFilters = [];
        const openRow = createMockNotificationRow({ ID: 'n-open' });
        const alreadyStampedRow = createMockNotificationRow({ ID: 'n-done', ActionCompletedAt: new Date('2026-01-01T00:00:00Z') });

        UserCache.Instance.GetSystemUser = () => SYSTEM_USER;
        RunView.prototype.RunView = async function (params) {
            if (params.EntityName === 'MJ: User Notification Types') {
                return { Success: true, Results: [{ ID: SECURE_MESSAGING_NOTIFICATION_TYPE_IDS.NEW_INBOUND_MESSAGE }] };
            }
            if (params.EntityName === 'MJ: User Notifications') {
                capturedFilters.push(params);
                return { Success: true, Results: [openRow, alreadyStampedRow] };
            }
            return { Success: true, Results: [] };
        };

        try {
            const fixedNow = new Date('2026-12-31T12:00:00Z');
            const res = await stampNotificationsActionCompleted({
                resourceRecordId: THREAD_ID,
                notificationTypeNameOrId: SECURE_MESSAGING_NOTIFICATION_TYPES.NEW_INBOUND_MESSAGE,
                userId: STAFF_OWNER_ID,
                completedAt: fixedNow,
            }, SYSTEM_USER);

            assert.equal(res.stampedCount, 1);
            assert.equal(res.failedCount, 0);
            assert.equal(openRow.data.ActionCompletedAt, fixedNow);
            assert.equal(openRow.saveCalls, 1);
            assert.equal(alreadyStampedRow.saveCalls, 0);
            assert.equal(capturedFilters[0].ResultType, 'entity_object');
            assert.ok(capturedFilters[0].ExtraFilter.includes(`ResourceRecordID = '${THREAD_ID}'`));
            assert.ok(capturedFilters[0].ExtraFilter.includes('ActionCompletedAt IS NULL'));
            assert.ok(capturedFilters[0].ExtraFilter.includes(`NotificationTypeID = '${SECURE_MESSAGING_NOTIFICATION_TYPE_IDS.NEW_INBOUND_MESSAGE}'`));
            assert.ok(capturedFilters[0].ExtraFilter.includes(`UserID = '${STAFF_OWNER_ID}'`));

            // Pre-Edge-10 schema: ActionCompletedAt column does not exist yet
            RunView.prototype.RunView = async function (params) {
                if (params.EntityName === 'MJ: User Notifications') {
                    return { Success: false, ErrorMessage: "Invalid column name 'ActionCompletedAt'." };
                }
                return { Success: true, Results: [] };
            };
            const preEdgeRes = await stampNotificationsActionCompleted({
                resourceRecordId: THREAD_ID,
                notificationTypeNameOrId: SECURE_MESSAGING_NOTIFICATION_TYPES.NEW_INBOUND_MESSAGE,
            }, SYSTEM_USER);
            assert.deepEqual(preEdgeRes, { stampedCount: 0, failedCount: 0 });
        } finally {
            UserCache.Instance.GetSystemUser = origGetSystemUser;
            RunView.prototype.RunView = origRunView;
        }
    });

    it('enforces participant authorization on acknowledgeThreadInboundNotifications, acknowledgeFileRequestFulfilledNotifications, and acknowledgeFileRequest handler', async () => {
        const origGetSystemUser = UserCache.Instance.GetSystemUser;
        const origRunViews = RunView.prototype.RunViews;
        const origRunView = RunView.prototype.RunView;
        const openThreadRow = createMockNotificationRow({ ID: 'n-thr' });
        const openFileReqRow = createMockNotificationRow({ ID: 'n-fr' });

        UserCache.Instance.GetSystemUser = () => SYSTEM_USER;
        RunView.prototype.RunViews = async () => [
            { Success: true, Results: [{ ID: THREAD_ID, CreatedByUserID: STAFF_OWNER_ID, IsDeleted: false, Status: 'Active' }] },
            { Success: true, Results: [] },
        ];
        RunView.prototype.RunView = async function (params) {
            if (params.EntityName === 'MJ_BizApps_SecureMessaging: File Requests') {
                return {
                    Success: true,
                    Results: [{ ID: FILE_REQUEST_ID, ThreadID: THREAD_ID, RequestedByUserID: STAFF_OWNER_ID }],
                };
            }
            if (params.EntityName === 'MJ: User Notifications') {
                if (params.ExtraFilter.includes(FILE_REQUEST_ID)) {
                    return { Success: true, Results: [openFileReqRow] };
                }
                return { Success: true, Results: [openThreadRow] };
            }
            return { Success: true, Results: [] };
        };

        try {
            // Outsider is rejected on thread acknowledge
            const outsiderThread = await acknowledgeThreadInboundNotifications(THREAD_ID, { ID: OUTSIDER_USER_ID });
            assert.equal(outsiderThread.authorized, false);
            assert.equal(outsiderThread.stampedCount, 0);
            assert.equal(openThreadRow.saveCalls, 0);

            // Authorized owner succeeds on thread acknowledge
            const ownerThread = await acknowledgeThreadInboundNotifications(THREAD_ID, { ID: STAFF_OWNER_ID });
            assert.equal(ownerThread.authorized, true);
            assert.equal(ownerThread.stampedCount, 1);

            // Outsider is rejected with 403 on acknowledgeFileRequest HTTP handler
            const resDenied = createMockRes();
            await acknowledgeFileRequest(
                { params: { threadId: THREAD_ID, requestId: FILE_REQUEST_ID }, body: { accept: true }, staffUser: { ID: OUTSIDER_USER_ID } },
                resDenied
            );
            assert.equal(resDenied.state.statusCode, 403);
            assert.equal(openFileReqRow.saveCalls, 0);

            // Cross-thread mismatch is rejected with 403
            const resMismatch = createMockRes();
            await acknowledgeFileRequest(
                { params: { threadId: OTHER_THREAD_ID, requestId: FILE_REQUEST_ID }, body: { accept: true }, staffUser: { ID: STAFF_OWNER_ID } },
                resMismatch
            );
            assert.equal(resMismatch.state.statusCode, 403);
            assert.equal(openFileReqRow.saveCalls, 0);

            // Authorized requester succeeds with 200 and stamps ActionCompletedAt
            const resOk = createMockRes();
            await acknowledgeFileRequest(
                { params: { threadId: THREAD_ID, requestId: FILE_REQUEST_ID }, body: { accept: true }, staffUser: { ID: STAFF_OWNER_ID } },
                resOk
            );
            assert.equal(resOk.state.statusCode, 200);
            assert.equal(resOk.state.body.stampedCount, 1);
            assert.equal(openFileReqRow.saveCalls, 1);

            // Direct helper also enforces authz
            const outsiderFr = await acknowledgeFileRequestFulfilledNotifications(FILE_REQUEST_ID, { ID: OUTSIDER_USER_ID });
            assert.equal(outsiderFr.authorized, false);
        } finally {
            UserCache.Instance.GetSystemUser = origGetSystemUser;
            RunView.prototype.RunViews = origRunViews;
            RunView.prototype.RunView = origRunView;
        }
    });

    it('server entity subclasses stamp ActionCompletedAt on staff read/reply/accept/cancel/soft-delete and NOT on Pending->Fulfilled', async () => {
        const origGetSystemUser = UserCache.Instance.GetSystemUser;
        const origRunView = RunView.prototype.RunView;
        const stampedFilters = [];

        UserCache.Instance.GetSystemUser = () => SYSTEM_USER;
        RunView.prototype.RunView = async function (params) {
            if (params.EntityName === 'MJ: User Notifications') {
                stampedFilters.push(params.ExtraFilter);
                return { Success: true, Results: [createMockNotificationRow()] };
            }
            if (params.EntityName === 'MJ_BizApps_SecureMessaging: File Requests') {
                return { Success: true, Results: [{ ID: FILE_REQUEST_ID }] };
            }
            return { Success: true, Results: [] };
        };

        // Helper to invoke subclass Save() with mocked BaseEntity state & super.Save
        const runEntitySave = async (SubClass, { isSaved, fields, oldValues, contextUser }) => {
            const protoParent = Object.getPrototypeOf(SubClass.prototype);
            const origParentSave = protoParent.Save;
            protoParent.Save = async () => true;
            try {
                const inst = Object.create(SubClass.prototype);
                Object.defineProperty(inst, 'IsSaved', { get: () => isSaved });
                Object.defineProperty(inst, 'ContextCurrentUser', { get: () => contextUser });
                inst.Get = (name) => fields[name];
                inst.GetFieldByName = (name) => ({ OldValue: oldValues[name] });
                return await inst.Save();
            } finally {
                protoParent.Save = origParentSave;
            }
        };

        try {
            // 1. SecureMessage: New -> Read stamps ONLY the reading staff user
            await runEntitySave(SecureMessageServerEntity, {
                isSaved: true,
                fields: { Direction: 'Inbound', Status: 'Read', ThreadID: THREAD_ID },
                oldValues: { Status: 'New' },
                contextUser: { ID: STAFF_OWNER_ID },
            });
            assert.equal(stampedFilters.length, 1);
            assert.ok(stampedFilters[0].includes(`UserID = '${STAFF_OWNER_ID}'`));

            // 2. SecureMessage: New insert (isSaved=false) does NOT stamp
            await runEntitySave(SecureMessageServerEntity, {
                isSaved: false,
                fields: { Direction: 'Inbound', Status: 'New', ThreadID: THREAD_ID },
                oldValues: { Status: null },
                contextUser: SYSTEM_USER,
            });
            assert.equal(stampedFilters.length, 1);

            // 3. FileRequest: Pending -> Fulfilled (contact upload) does NOT stamp
            await runEntitySave(FileRequestServerEntity, {
                isSaved: true,
                fields: { ID: FILE_REQUEST_ID, Status: 'Fulfilled' },
                oldValues: { Status: 'Pending' },
                contextUser: SYSTEM_USER,
            });
            assert.equal(stampedFilters.length, 1);

            // 4. FileRequest: Fulfilled -> Fulfilled (staff accepts/reviews) DOES stamp
            await runEntitySave(FileRequestServerEntity, {
                isSaved: true,
                fields: { ID: FILE_REQUEST_ID, Status: 'Fulfilled' },
                oldValues: { Status: 'Fulfilled' },
                contextUser: { ID: STAFF_OWNER_ID },
            });
            assert.equal(stampedFilters.length, 2);
            assert.ok(stampedFilters[1].includes(`ResourceRecordID = '${FILE_REQUEST_ID}'`));

            // 5. FileRequest: Pending -> Cancelled DOES stamp
            await runEntitySave(FileRequestServerEntity, {
                isSaved: true,
                fields: { ID: FILE_REQUEST_ID, Status: 'Cancelled' },
                oldValues: { Status: 'Pending' },
                contextUser: { ID: STAFF_OWNER_ID },
            });
            assert.equal(stampedFilters.length, 3);

            // 6. SecureThread: soft-delete stamps BOTH thread inbound notifications AND child file-request notifications
            await runEntitySave(SecureThreadServerEntity, {
                isSaved: true,
                fields: { ID: THREAD_ID, Status: 'Active', IsDeleted: true },
                oldValues: { Status: 'Active', IsDeleted: false },
                contextUser: { ID: STAFF_OWNER_ID },
            });
            assert.equal(stampedFilters.length, 5);
            assert.ok(stampedFilters[3].includes(`ResourceRecordID = '${THREAD_ID}'`));
            assert.ok(stampedFilters[4].includes(`ResourceRecordID = '${FILE_REQUEST_ID}'`));
        } finally {
            UserCache.Instance.GetSystemUser = origGetSystemUser;
            RunView.prototype.RunView = origRunView;
        }
    });
});
