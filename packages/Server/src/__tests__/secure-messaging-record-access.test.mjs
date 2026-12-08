import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
    CanCallerAccessPortalMagicLink,
    CanCallerAccessPortalSession,
    CanCallerAccessSecureThread,
} from '@mj-biz-apps/secure-messaging-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../../..');

const THREAD_1 = '10000000-0000-4000-8000-000000000001';
const CREATOR_USER = '20000000-0000-4000-8000-000000000001';
const CONTACT_PERSON = '30000000-0000-4000-8000-000000000001';
const CONTACT_USER = '20000000-0000-4000-8000-000000000002';
const MSG_STAFF_PERSON = '30000000-0000-4000-8000-000000000002';
const MSG_STAFF_USER = '20000000-0000-4000-8000-000000000003';
const FILEREQ_STAFF_USER = '20000000-0000-4000-8000-000000000004';
const MANAGER_USER = '20000000-0000-4000-8000-000000000099';
const OUTSIDER_USER = '20000000-0000-4000-8000-000000000088';
const OUTSIDER_PERSON = '30000000-0000-4000-8000-000000000088';
const SESSION_1 = '40000000-0000-4000-8000-000000000001';
const LINK_1 = '50000000-0000-4000-8000-000000000001';

describe('bizapps-secure-messaging — Strict Participant-Only Record Access Isolation', () => {
    const activeThread = {
        ID: THREAD_1,
        ContactID: CONTACT_PERSON,
        CreatedByUserID: CREATOR_USER,
        IsDeleted: false,
        MessageParticipantPersonIds: [MSG_STAFF_PERSON],
        FileRequestStaffUserIds: [FILEREQ_STAFF_USER],
    };

    it('allows direct thread participants (creator, contact, message author, file-request requester)', () => {
        assert.equal(CanCallerAccessSecureThread(activeThread, { UserID: CREATOR_USER }), true);
        assert.equal(CanCallerAccessSecureThread(activeThread, { UserID: CONTACT_USER, PersonID: CONTACT_PERSON }), true);
        assert.equal(CanCallerAccessSecureThread(activeThread, { UserID: MSG_STAFF_USER, PersonID: MSG_STAFF_PERSON }), true);
        assert.equal(CanCallerAccessSecureThread(activeThread, { UserID: FILEREQ_STAFF_USER }), true);
    });

    it('denies non-participants, anonymous callers, and reporting-chain managers (InheritUpHierarchy = false)', () => {
        assert.equal(CanCallerAccessSecureThread(activeThread, { UserID: OUTSIDER_USER, PersonID: OUTSIDER_PERSON }), false);
        assert.equal(
            CanCallerAccessSecureThread(activeThread, {
                UserID: CREATOR_USER,
                IsAnonymous: true,
            }),
            false
        );
        assert.equal(
            CanCallerAccessSecureThread(activeThread, {
                UserID: MANAGER_USER,
                SubordinateUserIds: [CREATOR_USER, FILEREQ_STAFF_USER],
                SubordinatePersonIds: [MSG_STAFF_PERSON],
            }),
            false
        );
    });

    it('revokes access immediately when a thread is soft-deleted (IsDeleted = true)', () => {
        const deletedThread = { ...activeThread, IsDeleted: true };
        assert.equal(CanCallerAccessSecureThread(deletedThread, { UserID: CREATOR_USER }), false);
        assert.equal(CanCallerAccessSecureThread(deletedThread, { UserID: CONTACT_USER, PersonID: CONTACT_PERSON }), false);
        assert.equal(CanCallerAccessSecureThread(deletedThread, { UserID: MSG_STAFF_USER, PersonID: MSG_STAFF_PERSON }), false);
        assert.equal(CanCallerAccessSecureThread(deletedThread, { UserID: FILEREQ_STAFF_USER }), false);
    });

    it('isolates PortalSession strictly to Active status and PortalMagicLink strictly to Pending + Active session', () => {
        const activeSession = { ID: SESSION_1, ContactID: CONTACT_PERSON, Status: 'Active' };
        const revokedSession = { ...activeSession, Status: 'Revoked' };
        const expiredSession = { ...activeSession, Status: 'Expired' };
        const pendingLink = { ID: LINK_1, PortalSessionID: SESSION_1, Status: 'Pending' };
        const usedLink = { ...pendingLink, Status: 'Used' };

        const contactCaller = { UserID: CONTACT_USER, PersonID: CONTACT_PERSON };
        const outsiderCaller = { UserID: OUTSIDER_USER, PersonID: OUTSIDER_PERSON };

        assert.equal(CanCallerAccessPortalSession(activeSession, contactCaller), true);
        assert.equal(CanCallerAccessPortalSession(activeSession, outsiderCaller), false);
        assert.equal(CanCallerAccessPortalSession(revokedSession, contactCaller), false);
        assert.equal(CanCallerAccessPortalSession(expiredSession, contactCaller), false);

        assert.equal(CanCallerAccessPortalMagicLink(pendingLink, activeSession, contactCaller), true);
        assert.equal(CanCallerAccessPortalMagicLink(pendingLink, activeSession, outsiderCaller), false);
        assert.equal(CanCallerAccessPortalMagicLink(usedLink, activeSession, contactCaller), false);
        assert.equal(CanCallerAccessPortalMagicLink(pendingLink, revokedSession, contactCaller), false);
    });

    it('enforces Tier-0, InheritUpHierarchy=false, zero broadcast policies, and dual-DB soft-delete RLS guards in metadata & migrations', () => {
        const policies = JSON.parse(
            fs.readFileSync(path.join(REPO_ROOT, 'metadata/entity-access-policies/.entity-access-policies.json'), 'utf8')
        );
        assert.equal(policies.length, 11);
        for (const p of policies) {
            assert.equal(p.fields.DefaultMaxVisibilityTier, 0);
            assert.equal(p.fields.InheritUpHierarchy, false);
            assert.notEqual(p.fields.PrincipalSourceType, 'Public');
            assert.notEqual(p.fields.PrincipalSourceType, 'Company');
            assert.notEqual(p.fields.PrincipalSourceType, 'Organization');
        }

        const filters = JSON.parse(
            fs.readFileSync(path.join(REPO_ROOT, 'metadata/row-level-security-filters/.record-access-rls-filters.json'), 'utf8')
        );
        assert.equal(filters.length, 6);
        const threadFilter = filters.find((f) => f.fields.Name.includes('Secure Threads'));
        assert.ok(threadFilter);
        assert.ok(threadFilter.fields.FilterText.includes('[IsDeleted] = 0'));
        assert.ok(JSON.parse(threadFilter.fields.PlatformVariants).FilterText.postgresql.includes('"IsDeleted" = FALSE'));

        const ss = fs.readFileSync(
            path.join(REPO_ROOT, 'migrations/V202612081500__v2.2.x__RecordAccess_RLS.sql'),
            'utf8'
        );
        const pg = fs.readFileSync(
            path.join(REPO_ROOT, 'migrations-pg/V202612081500__v2.2.x__RecordAccess_RLS.pg.sql'),
            'utf8'
        );
        assert.ok(ss.indexOf('INSERT INTO [${mjSchema}].[RecordAccessGrant]') < ss.indexOf("SET [RecordAccessModel] = N'RecordGrant'"));
        assert.ok(pg.indexOf('INSERT INTO "${mjSchema}"."RecordAccessGrant"') < pg.indexOf(`SET "RecordAccessModel" = 'RecordGrant'`));
    });
});
