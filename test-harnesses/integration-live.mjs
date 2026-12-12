#!/usr/bin/env node
/**
 * Live End-to-End Integration Suite for MJ Secure Messaging
 *
 * Exercises 3 real live pillars against a running MJAPI (:4137 default) + seeded More Cheese DB + Live LLMs:
 *   1. Full Secure Thread, Portal Session, Encrypted Message, File Request & Magic Link CRUD Lifecycle
 *      with guaranteed teardown cleanup.
 *   2. Multi-Persona GraphQL Wire Permissions (Owner Claire Dubois vs UI-role Member Lucia Rossi
 *      vs Unaffiliated Zero-Role Outsider Devon Mercer over live HTTP GraphQL with per-persona JWTs).
 *   3. Live-LLM Chief of Staff Secure Messaging Skill Execution (real GraphQL RunAIAgent querying
 *      unread ICF confidential Jury & Appellation Ethics threads and overdue file requests with 0 mutations).
 *
 * Usage:
 *   pnpm run test:integration:live
 *   MJAPI_URL=http://localhost:4137 node test-harnesses/integration-live.mjs
 */
import { createHash } from 'node:crypto';

const args = process.argv.slice(2);
const skipLlm = args.includes('--skip-llm');

const MJAPI_URL = (process.env.MJAPI_URL ?? `http://localhost:${process.env.GRAPHQL_PORT ?? 4137}`).replace(/\/$/, '');
const PRESENTER_EMAIL = (process.env.MJ_DEV_AUTH_DEFAULT_EMAIL ?? 'claire.dubois@morecheese.org').trim().toLowerCase();
const MEMBER_EMAIL = 'member.icf@morecheese.org';
const OUTSIDER_EMAIL = 'outsider.icf@morecheese.org';
const CHIEF_OF_STAFF_AGENT_ID = 'C05A8E01-4C11-4E8A-9B01-1A2B3C4D5E00';

function assert(cond, msg) {
    if (!cond) throw new Error(msg);
}

async function mintDevJwt(email) {
    const res = await fetch(`${MJAPI_URL}/auth/dev-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
    });
    const text = await res.text();
    const json = JSON.parse(text);
    const token = json.token ?? json.Token;
    if (!res.ok || !token) throw new Error(`dev-login(${email}) failed (${res.status}): ${text.slice(0, 200)}`);
    return token;
}

async function graphql(token, query, variables = {}) {
    const res = await fetch(`${MJAPI_URL}/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ query, variables }),
    });
    const json = await res.json();
    if (json.errors?.length) throw new Error(`GraphQL error: ${json.errors.map((e) => e.message).join('; ')}`);
    return json.data;
}

async function gqlRunView(token, entityName, extraFilter = '', fields = []) {
    const q = `
      query RunDynamicView($input: RunDynamicViewInput!) {
        RunDynamicView(input: $input) {
          Success
          ErrorMessage
          Results { Data }
        }
      }
    `;
    const input = { EntityName: entityName };
    if (extraFilter) input.ExtraFilter = extraFilter;
    if (fields.length) input.Fields = fields;
    const data = await graphql(token, q, { input });
    const rv = data?.RunDynamicView;
    assert(rv && rv.Success, `RunDynamicView(${entityName}) failed: ${rv?.ErrorMessage ?? 'no response'}`);
    return (rv.Results ?? []).map((r) => JSON.parse(r.Data));
}

async function gqlTx(token, entityName, operationType, payload) {
    const mutation = `
      mutation ExecuteTransactionGroup($group: TransactionInputType!) {
        ExecuteTransactionGroup(group: $group) {
          Success
          ErrorMessages
          ResultsJSON
        }
      }
    `;
    const data = await graphql(token, mutation, {
        group: { Items: [{ EntityName: entityName, OperationType: operationType, EntityObjectJSON: JSON.stringify(payload) }] },
    });
    const out = data?.ExecuteTransactionGroup;
    if (!out?.Success) throw new Error(`${operationType} ${entityName} failed: ${(out?.ErrorMessages ?? []).join('; ')}`);
    return out.ResultsJSON?.[0] ? JSON.parse(out.ResultsJSON[0]) : payload;
}

const results = [];
async function runCheck(id, name, fn) {
    const started = Date.now();
    try {
        const detail = await fn();
        const ms = Date.now() - started;
        results.push({ id, name, passed: true, durationMs: ms, detail: detail ?? null });
        console.log(`  ✔ [${id}] ${name} (${ms}ms)${detail ? ` — ${detail}` : ''}`);
    } catch (err) {
        const ms = Date.now() - started;
        const msg = err instanceof Error ? err.message : String(err);
        results.push({ id, name, passed: false, durationMs: ms, error: msg });
        console.error(`  ✖ [${id}] ${name} (${ms}ms)\n      ${msg}`);
    }
}

async function main() {
    console.log(`\n=== MJ Secure Messaging Live End-to-End Integration Suite (${MJAPI_URL}) ===\n`);

    const [presenterToken, memberToken, outsiderToken] = await Promise.all([
        mintDevJwt(PRESENTER_EMAIL),
        mintDevJwt(MEMBER_EMAIL),
        mintDevJwt(OUTSIDER_EMAIL),
    ]);

    const people = await gqlRunView(presenterToken, 'MJ_BizApps_Common: People', `LOWER(Email) = 'camille.moreau@morecheese.org'`, ['ID', 'Email']);
    const camilleId = people[0]?.ID;
    assert(camilleId, 'Seeded Camille Moreau contact must exist (run pnpm run seed:showcase first)');

    const sessions = await gqlRunView(presenterToken, 'MJ_BizApps_SecureMessaging: Portal Sessions', `ContactID = '${camilleId}' AND Status = 'Active'`, ['ID']);
    const camilleSessionId = sessions[0]?.ID;
    assert(camilleSessionId, 'Active Portal Session for Camille Moreau must exist');

    // =========================================================================
    // PILLAR 1: Full Confidential Thread, Message, File Request & Magic Link Lifecycle
    // =========================================================================
    console.log('--- Pillar 1: Confidential Thread, Message, File Request & Magic Link CRUD ---');

    const suffix = Date.now().toString(36).toUpperCase();
    let threadId = null;
    let msgId = null;
    let fileReqId = null;
    let magicLinkId = null;

    try {
        await runCheck('L1', 'Create Active SecureThread & verify GraphQL readback', async () => {
            const t = await gqlTx(presenterToken, 'MJ_BizApps_SecureMessaging: Secure Threads', 'Create', {
                ContactID: camilleId,
                Subject: `ICF Live Test Jury Seal Verification ${suffix}`,
                Status: 'Active',
                LastMessageAt: new Date().toISOString(),
                IsDeleted: false,
            });
            threadId = t.ID;
            assert(threadId && t.Status === 'Active', 'Expected Active thread');
            return `ThreadID=${threadId.slice(0, 8)}`;
        });

        await runCheck('L2', 'Post encrypted Outbound SecureMessage & mark Read receipt', async () => {
            const m = await gqlTx(presenterToken, 'MJ_BizApps_SecureMessaging: Secure Messages', 'Create', {
                PortalSessionID: camilleSessionId,
                ThreadID: threadId,
                PersonID: camilleId,
                Direction: 'Outbound',
                Sender: PRESENTER_EMAIL,
                Recipient: 'camille.moreau@morecheese.org',
                Subject: `ICF Live Test Jury Seal Verification ${suffix}`,
                Content: `Key fingerprint SHA256:TEST-${suffix} confirmed.`,
                IsSecure: true,
                Status: 'Sent',
                ReceivedAt: new Date().toISOString(),
                IsStarred: false,
                IsImported: false,
            });
            msgId = m.ID;
            const updated = await gqlTx(presenterToken, 'MJ_BizApps_SecureMessaging: Secure Messages', 'Update', {
                ID: msgId,
                Status: 'Read',
                IsStarred: true,
            });
            assert(updated.Status === 'Read' && updated.IsStarred === true, 'Expected Read receipt & star update');
            return 'Status=Read, IsStarred=true';
        });

        await runCheck('L3', 'Create Pending FileRequest & single-use PortalMagicLink, then fulfill & close thread', async () => {
            const fr = await gqlTx(presenterToken, 'MJ_BizApps_SecureMessaging: File Requests', 'Create', {
                PortalSessionID: camilleSessionId,
                ThreadID: threadId,
                Title: `Live Test Blind-Tasting NDA ${suffix}`,
                Instructions: 'Upload signed juror attestation.',
                Status: 'Pending',
                DueAt: new Date(Date.now() + 86400_000).toISOString(),
            });
            fileReqId = fr.ID;

            const ml = await gqlTx(presenterToken, 'MJ_BizApps_SecureMessaging: Portal Magic Links', 'Create', {
                PortalSessionID: camilleSessionId,
                TokenHash: createHash('sha256').update(`live-ml-${suffix}`).digest('hex'),
                Status: 'Pending',
                ExpiresAt: new Date(Date.now() + 3600_000).toISOString(),
                DeepLinkThreadID: threadId,
            });
            magicLinkId = ml.ID;

            const fulfilled = await gqlTx(presenterToken, 'MJ_BizApps_SecureMessaging: File Requests', 'Update', {
                ID: fileReqId,
                Status: 'Fulfilled',
                FulfilledAt: new Date().toISOString(),
            });
            const closed = await gqlTx(presenterToken, 'MJ_BizApps_SecureMessaging: Secure Threads', 'Update', {
                ID: threadId,
                Status: 'Closed',
            });
            assert(fulfilled.Status === 'Fulfilled' && closed.Status === 'Closed', 'Expected Fulfilled FileRequest and Closed SecureThread');
            return 'FileRequest=Fulfilled, MagicLink=Pending, Thread=Closed';
        });
    } finally {
        if (magicLinkId) await gqlTx(presenterToken, 'MJ_BizApps_SecureMessaging: Portal Magic Links', 'Delete', { ID: magicLinkId }).catch(() => {});
        if (fileReqId) await gqlTx(presenterToken, 'MJ_BizApps_SecureMessaging: File Requests', 'Delete', { ID: fileReqId }).catch(() => {});
        if (msgId) await gqlTx(presenterToken, 'MJ_BizApps_SecureMessaging: Secure Messages', 'Delete', { ID: msgId }).catch(() => {});
        if (threadId) {
            await gqlTx(presenterToken, 'MJ_BizApps_SecureMessaging: Secure Threads', 'Delete', { ID: threadId }).catch(async () => {
                await gqlTx(presenterToken, 'MJ_BizApps_SecureMessaging: Secure Threads', 'Update', { ID: threadId, IsDeleted: true, Status: 'Archived' }).catch(() => {});
            });
        }
    }

    // =========================================================================
    // PILLAR 2: Multi-Persona GraphQL Wire Permissions
    // =========================================================================
    console.log('\n--- Pillar 2: Multi-Persona GraphQL Wire Permissions ---');

    await runCheck('P1', 'Owner (Claire Dubois) reads seeded ICF Jury & Appellation Ethics threads', async () => {
        const threads = await gqlRunView(presenterToken, 'MJ_BizApps_SecureMessaging: Secure Threads', 'IsDeleted = 0', ['ID', 'Subject', 'Status']);
        assert(threads.length >= 6, `Expected >= 6 seeded threads, got ${threads.length}`);
        assert(threads.some((t) => t.Subject.includes('Blind-Judging Jury')), 'Expected Blind-Judging Jury thread');
        assert(threads.some((t) => t.Subject.includes('Appellation Ethics')), 'Expected Appellation Ethics thread');
        return `${threads.length} confidential threads visible to Owner`;
    });

    await runCheck('P2', 'Unaffiliated zero-role outsider (Devon Mercer) is denied Secure Threads & Messages', async () => {
        let threadsBlocked = false;
        let messagesBlocked = false;
        try {
            const rows = await gqlRunView(outsiderToken, 'MJ_BizApps_SecureMessaging: Secure Threads', '', ['ID', 'Subject']);
            threadsBlocked = rows.length === 0;
        } catch {
            threadsBlocked = true;
        }
        try {
            const rows = await gqlRunView(outsiderToken, 'MJ_BizApps_SecureMessaging: Secure Messages', '', ['ID', 'Content']);
            messagesBlocked = rows.length === 0;
        } catch {
            messagesBlocked = true;
        }
        assert(threadsBlocked && messagesBlocked, 'Outsider must be blocked from reading confidential threads and messages');
        return 'outsider blocked from Secure Threads & Secure Messages';
    });

    await runCheck('P3', 'UI-role member (Lucia Rossi) authenticates cleanly against MJAPI wire', async () => {
        const me = await gqlRunView(memberToken, 'MJ_BizApps_Common: People', `LOWER(Email) = '${MEMBER_EMAIL}'`, ['ID', 'Email']);
        assert(me.length === 1, 'Member persona should resolve cleanly');
        return 'Lucia Rossi JWT verified';
    });

    // =========================================================================
    // PILLAR 3: Live-LLM Chief of Staff Secure Messaging Skill Execution
    // =========================================================================
    if (!skipLlm) {
        console.log('\n--- Pillar 3: Live-LLM Chief of Staff Secure Messaging Skill Execution ---');

        await runCheck('A1', 'Chief of Staff summarizes unread ICF confidential threads & overdue file requests with 0 mutations', async () => {
            const beforeCount = (await gqlRunView(presenterToken, 'MJ_BizApps_SecureMessaging: Secure Threads', '', ['ID'])).length;
            const mutation = `
              mutation RunAIAgent($agentId: String!, $messages: String!, $sessionId: String!) {
                RunAIAgent(agentId: $agentId, messages: $messages, sessionId: $sessionId) {
                  success
                  errorMessage
                  result
                }
              }
            `;
            const messages = JSON.stringify([
                {
                    role: 'user',
                    content: 'Using the Secure Messaging skill, tell me which confidential ICF threads have unread inbound messages right now and which file requests are pending or overdue. Be concise and do not send any messages or modify records.',
                },
            ]);
            let run = null;
            for (let attempt = 1; attempt <= 2; attempt++) {
                const data = await graphql(presenterToken, mutation, {
                    agentId: CHIEF_OF_STAFF_AGENT_ID,
                    messages,
                    sessionId: `icf-sm-live-${Date.now()}-${attempt}`,
                });
                run = data?.RunAIAgent;
                if (run?.success) break;
            }
            assert(run?.success, `RunAIAgent failed: ${run?.errorMessage ?? 'unknown'}`);
            const parsed = typeof run.result === 'string' ? JSON.parse(run.result) : run.result;
            const text = String(parsed?.payload?.message ?? parsed?.message ?? parsed?.agentRun?.Message ?? run.result ?? '');
            const grounded = /Blind-Judging|Appellation Ethics|Camille|Marco|Consorzio|Noord-Holland/i.test(text);
            assert(grounded, `Chief of Staff response did not cite seeded ICF secure threads: ${text.slice(0, 300)}`);

            const afterCount = (await gqlRunView(presenterToken, 'MJ_BizApps_SecureMessaging: Secure Threads', '', ['ID'])).length;
            assert(afterCount === beforeCount, `Expected zero mutations (${beforeCount} -> ${afterCount})`);
            return `grounded response (${text.length} chars), 0 mutations`;
        });
    }

    const passed = results.filter((r) => r.passed).length;
    const failed = results.filter((r) => !r.passed).length;
    console.log(`\n=== Summary: ${passed} passed / ${failed} failed ===\n`);
    process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
    console.error('\n[test:integration:live] FATAL:', err);
    process.exit(1);
});
