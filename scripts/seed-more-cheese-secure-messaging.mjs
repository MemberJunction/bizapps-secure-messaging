#!/usr/bin/env node
/**
 * International Cheese Federation (ICF) — "More Cheese" MJ Secure Messaging Showcase Seeder
 *
 * Idempotently seeds a rich, public-safe International Cheese Federation (ICF) confidential
 * portal dataset over live MJAPI GraphQL (SQL Server & PostgreSQL agnostic, zero raw SQL):
 *   - 6 ICF external jury, ethics, and creamery partner contacts (People + PortalSessions + PortalMagicLinks)
 *   - 6 confidential SecureThreads:
 *       1. World Cheese Championship 2027 Blind-Judging Jury — Sealed Lot Assignments & Key Fingerprint Verification
 *       2. Appellation Ethics Review — Protected PDO Comté Aging Audit (Confidential)
 *       3. Master Affineur Credentialing — Raw-Milk Lab Attestation & Cave Inspection Dossier
 *       4. Championship Grand Trophy — Tie-Breaker Sensory Panel Deliberation
 *       5. Nordic Farmstead Gouda Cooperative — Geographic Indication Legal Filing
 *       6. 2026 Regional Semi-Finals — Archived Blind Scoring Certification (Closed)
 *   - 16+ inbound & outbound SecureMessages across New, Read, Replied, and Sent states with read receipts & stars
 *   - 6 FileRequests (Pending, Overdue, Fulfilled) and 5 MessageFiles
 *   - Multi-persona accounts (member.icf@morecheese.org & outsider.icf@morecheese.org)
 *
 * Usage:
 *   pnpm run seed:showcase
 *   MJAPI_URL=http://localhost:4137 node scripts/seed-more-cheese-secure-messaging.mjs
 */
import { createHash } from 'node:crypto';

const args = process.argv.slice(2);
const argVal = (flag, fallback = null) => {
    const idx = args.indexOf(flag);
    return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : fallback;
};

const MJAPI_URL = (argVal('--api') ?? process.env.MJAPI_URL ?? `http://localhost:${process.env.GRAPHQL_PORT ?? 4137}`).replace(/\/$/, '');
const PRESENTER_EMAIL = (argVal('--presenter') ?? process.env.MJ_DEV_AUTH_DEFAULT_EMAIL ?? 'claire.dubois@morecheese.org').trim().toLowerCase();

function deterministicUuid(seed) {
    const h = createHash('sha256').update(`icf-more-cheese-sm:${seed}`).digest('hex');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`.toUpperCase();
}

function deterministicHash(seed) {
    return createHash('sha256').update(`icf-sm-token:${seed}`).digest('hex');
}

const q = (v) => String(v ?? '').replace(/'/g, "''");
const hoursAgo = (h) => new Date(Date.now() - h * 3600_000).toISOString();
const daysFromNow = (d) => new Date(Date.now() + d * 86400_000).toISOString();

async function devLogin(email) {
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

async function gql(token, query, variables = {}) {
    const res = await fetch(`${MJAPI_URL}/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ query, variables }),
    });
    const json = await res.json();
    if (json.errors?.length) throw new Error(`GraphQL error: ${json.errors.map((e) => e.message).join('; ')}`);
    return json.data;
}

async function runView(token, entityName, extraFilter = '', fields = []) {
    const query = `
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
    const data = await gql(token, query, { input });
    const rv = data?.RunDynamicView;
    if (!rv?.Success) throw new Error(`RunDynamicView(${entityName}) failed: ${rv?.ErrorMessage ?? 'unknown'}`);
    return (rv.Results ?? []).map((r) => JSON.parse(r.Data));
}

async function txSave(token, entityName, operationType, payload) {
    const mutation = `
      mutation ExecuteTransactionGroup($group: TransactionInputType!) {
        ExecuteTransactionGroup(group: $group) {
          Success
          ErrorMessages
          ResultsJSON
        }
      }
    `;
    const data = await gql(token, mutation, {
        group: {
            Items: [{ EntityName: entityName, OperationType: operationType, EntityObjectJSON: JSON.stringify(payload) }],
        },
    });
    const out = data?.ExecuteTransactionGroup;
    if (!out?.Success) throw new Error(`${operationType} ${entityName} failed: ${(out?.ErrorMessages ?? []).join('; ')}`);
    return out.ResultsJSON?.[0] ? JSON.parse(out.ResultsJSON[0]) : payload;
}

async function upsert(token, entityName, filter, createFields, updateFields = null) {
    const existing = await runView(token, entityName, filter, ['ID']);
    if (existing.length > 0) {
        if (updateFields && Object.keys(updateFields).length > 0) {
            return txSave(token, entityName, 'Update', { ID: existing[0].ID, ...updateFields });
        }
        return existing[0];
    }
    return txSave(token, entityName, 'Create', createFields);
}

async function main() {
    console.log(`\n=== More Cheese (ICF) — MJ Secure Messaging Showcase Seeder (${MJAPI_URL}) ===`);
    console.log(`Presenter: ${PRESENTER_EMAIL}\n`);

    const token = await devLogin(PRESENTER_EMAIL);

    const [users, roles, apps] = await Promise.all([
        runView(token, 'MJ: Users', `LOWER(Email) = '${q(PRESENTER_EMAIL)}'`, ['ID', 'Name', 'Email']),
        runView(token, 'MJ: Roles', `Name IN ('UI', 'Developer')`, ['ID', 'Name']),
        runView(token, 'MJ: Applications', `Name = 'Secure Messages'`, ['ID', 'Name']),
    ]);
    const presenterUser = users[0];
    if (!presenterUser) throw new Error(`Presenter user ${PRESENTER_EMAIL} not found`);
    const uiRoleId = roles.find((r) => r.Name === 'UI')?.ID;
    const smAppId = apps[0]?.ID;

    // 1. Ensure ICF external jury, ethics, and creamery contacts + RLS accounts
    const contacts = [
        { key: 'camille', FirstName: 'Camille', LastName: 'Moreau', Email: 'camille.moreau@morecheese.org', Title: 'Chief Blind-Judging Juror, Maison Moreau Affineurs' },
        { key: 'marco', FirstName: 'Marco', LastName: 'Bellini', Email: 'marco.bellini@morecheese.org', Title: 'Appellation Ethics Chair, Parmigiano Guild' },
        { key: 'lucia', FirstName: 'Lucia', LastName: 'Rossi', Email: 'member.icf@morecheese.org', Title: "Head Cheesemaker, Caseificio Valle d'Oro", isUser: true, role: 'UI' },
        { key: 'pieter', FirstName: 'Pieter', LastName: 'van Dijk', Email: 'pieter.vandijk@morecheese.org', Title: 'GI Compliance Director, Noord-Holland Kaasgilde' },
        { key: 'haruto', FirstName: 'Haruto', LastName: 'Yamamoto', Email: 'haruto.yamamoto@morecheese.org', Title: 'Master Sensory Panelist, Hokkaido Meadow Dairy' },
        { key: 'outsider', FirstName: 'Devon', LastName: 'Mercer', Email: 'outsider.icf@morecheese.org', Title: 'Unaffiliated External Observer', isUser: true, role: null },
    ];

    const personIds = new Map();
    const sessionIds = new Map();

    for (const c of contacts) {
        const p = await upsert(
            token,
            'MJ_BizApps_Common: People',
            `LOWER(Email) = '${q(c.Email.toLowerCase())}'`,
            { ID: deterministicUuid(`person:${c.key}`), FirstName: c.FirstName, LastName: c.LastName, Email: c.Email, Title: c.Title },
        );
        personIds.set(c.key, p.ID);

        if (c.isUser) {
            const u = await upsert(
                token,
                'MJ: Users',
                `LOWER(Email) = '${q(c.Email.toLowerCase())}'`,
                {
                    ID: deterministicUuid(`user:${c.key}`),
                    Name: `${c.FirstName} ${c.LastName}`,
                    FirstName: c.FirstName,
                    LastName: c.LastName,
                    Title: c.Title,
                    Email: c.Email,
                    Type: 'User',
                    IsActive: true,
                },
            );
            if (c.role === 'UI' && uiRoleId) {
                await upsert(
                    token,
                    'MJ: User Roles',
                    `UserID = '${q(u.ID)}' AND RoleID = '${q(uiRoleId)}'`,
                    { ID: deterministicUuid(`ur:${c.key}:ui`), UserID: u.ID, RoleID: uiRoleId },
                );
                if (smAppId) {
                    await upsert(
                        token,
                        'MJ: User Applications',
                        `UserID = '${q(u.ID)}' AND ApplicationID = '${q(smAppId)}'`,
                        { ID: deterministicUuid(`ua:${c.key}:sm`), UserID: u.ID, ApplicationID: smAppId, Sequence: 30, IsActive: true },
                    );
                }
            }
        }

        if (c.key !== 'outsider') {
            const sessId = deterministicUuid(`session:${c.key}`);
            const sess = await upsert(
                token,
                'MJ_BizApps_SecureMessaging: Portal Sessions',
                `ContactID = '${q(p.ID)}' AND Status = 'Active'`,
                {
                    ID: sessId,
                    ContactID: p.ID,
                    TokenHash: deterministicHash(`session:${c.key}`),
                    Status: 'Active',
                    ExpiresAt: daysFromNow(30),
                    LastAccessedAt: hoursAgo(2),
                },
            );
            sessionIds.set(c.key, sess.ID);
        }
    }
    console.log(`  ✔ Contacts (${personIds.size}) & active Portal Sessions (${sessionIds.size}) ready`);

    // 2. Seed 6 confidential ICF SecureThreads with messages, attachments, file requests & magic links
    const threadSpecs = [
        {
            key: 'blind-judging-jury',
            Contact: 'camille',
            Subject: 'World Cheese Championship 2027 — Blind-Judging Jury Sealed Lot Key & Fingerprint Verification',
            Status: 'Active',
            SourceChannel: null,
            LastMessageAt: hoursAgo(1),
            messages: [
                {
                    key: 'm1',
                    Direction: 'Outbound',
                    Sender: PRESENTER_EMAIL,
                    Recipient: 'camille.moreau@morecheese.org',
                    Status: 'Sent',
                    IsStarred: true,
                    ReceivedAt: hoursAgo(6),
                    Content: 'Camille — welcome to the 2027 World Cheese Championship Blind-Judging Jury confidential channel. Verified Jury Key Fingerprint: SHA256:9F4A-C21B-7E83-4D01-ICF27. Please confirm receipt before we release the sealed Alpine & Washed-Rind tasting order.',
                },
                {
                    key: 'm2',
                    Direction: 'Inbound',
                    Sender: 'camille.moreau@morecheese.org',
                    Recipient: PRESENTER_EMAIL,
                    Status: 'New',
                    IsStarred: true,
                    ReceivedAt: hoursAgo(1),
                    Content: 'Fingerprint SHA256:9F4A-C21B-7E83-4D01-ICF27 verified on our Jury hardware token. All 12 panel members on Tables A–D have countersigned the Conflict-of-Interest NDA. Attached is the sealed batch key envelope and blind-scoring tally protocol for Final Round 3.',
                    files: [
                        { key: 'f1', Filename: 'ICF-2027-Blind-Judging-Key-Fingerprint-Verification.pdf', ContentType: 'application/pdf', Size: 248320 },
                        { key: 'f2', Filename: 'Jury-Tables-AD-Conflict-of-Interest-NDAs.pdf', ContentType: 'application/pdf', Size: 412680 },
                    ],
                },
            ],
            fileRequests: [
                {
                    key: 'fr1',
                    Title: 'Signed Jury Non-Disclosure & Blind-Tasting Attestation',
                    Instructions: 'Upload the countersigned 2027 Blind-Judging Jury NDA packet for Tables A–D prior to sealed lot distribution.',
                    Status: 'Fulfilled',
                    DueAt: daysFromNow(3),
                    FulfilledAt: hoursAgo(1),
                },
                {
                    key: 'fr2',
                    Title: 'Finalist Tie-Breaker Calibration Sheet (Sealed)',
                    Instructions: 'Upload the encrypted sensory tie-breaker calibration workbook after Round 2 scoring closes.',
                    Status: 'Pending',
                    DueAt: daysFromNow(2),
                    FulfilledAt: null,
                },
            ],
            magicLink: { Status: 'Used', UsedAt: hoursAgo(2) },
        },
        {
            key: 'appellation-ethics',
            Contact: 'marco',
            Subject: 'Appellation Ethics Committee — Confidential PDO Comté 24-Month Export Audit',
            Status: 'Active',
            SourceChannel: 'Email',
            LastMessageAt: hoursAgo(2),
            messages: [
                {
                    key: 'm1',
                    Direction: 'Outbound',
                    Sender: PRESENTER_EMAIL,
                    Recipient: 'marco.bellini@morecheese.org',
                    Status: 'Replied',
                    IsStarred: true,
                    ReceivedAt: hoursAgo(12),
                    Content: 'Promoted from standard email to encrypted ICF Secure Messaging due to active customs hold. Marco, please review the chain-of-custody photos for Jura Export Lot #FR-JURA-2026-884 and upload the Ethics Committee formal finding.',
                },
                {
                    key: 'm2',
                    Direction: 'Inbound',
                    Sender: 'marco.bellini@morecheese.org',
                    Recipient: PRESENTER_EMAIL,
                    Status: 'New',
                    IsStarred: true,
                    ReceivedAt: hoursAgo(2),
                    Content: 'Ethics subcommittee completed cross-verification with the Jura Consorzio registry. Serial range #880–#895 was duplicated by an unauthorized co-packer. Drafted the confidential compliance ruling and attached the sealed audit log for Board sign-off.',
                    files: [
                        { key: 'f1', Filename: 'ICF-Ethics-Case-2026-884-PDO-Audit-Ruling.pdf', ContentType: 'application/pdf', Size: 534110 },
                    ],
                },
            ],
            fileRequests: [
                {
                    key: 'fr1',
                    Title: 'Consorzio Stencil Verification & Lab Chain-of-Custody Packet',
                    Instructions: 'Upload original high-resolution casein mark scans and customs hold reference dossier.',
                    Status: 'Pending',
                    DueAt: hoursAgo(6), // Intentionally overdue to showcase overdue detection!
                    FulfilledAt: null,
                },
            ],
            magicLink: { Status: 'Pending', UsedAt: null },
        },
        {
            key: 'raw-milk-attestation',
            Contact: 'lucia',
            Subject: "Caseificio Valle d'Oro — Raw-Milk Microbiology Certificate & Cave Affinage Audit",
            Status: 'Active',
            SourceChannel: null,
            LastMessageAt: hoursAgo(4),
            messages: [
                {
                    key: 'm1',
                    Direction: 'Inbound',
                    Sender: 'member.icf@morecheese.org',
                    Recipient: PRESENTER_EMAIL,
                    Status: 'Read',
                    IsStarred: false,
                    ReceivedAt: hoursAgo(9),
                    Content: 'Hello Claire — uploading our Q4 Parmigiano Reggiano 36-month cave temperature logs and accredited microbiology clearance for our 2027 World Cheese Congress tasting stand.',
                    files: [
                        { key: 'f1', Filename: 'Valle-dOro-Microbiology-Clearance-Q4-2026.pdf', ContentType: 'application/pdf', Size: 189440 },
                    ],
                },
                {
                    key: 'm2',
                    Direction: 'Outbound',
                    Sender: PRESENTER_EMAIL,
                    Recipient: 'member.icf@morecheese.org',
                    Status: 'Sent',
                    IsStarred: false,
                    ReceivedAt: hoursAgo(4),
                    Content: 'Received and verified — thank you, Lucia. Read receipt logged. One remaining item: please upload the cold-chain freight manifest for Pavilion B delivery before Tuesday.',
                },
            ],
            fileRequests: [
                {
                    key: 'fr1',
                    Title: 'Pavilion B Cold-Chain Freight Manifest (36-Month Wheels)',
                    Instructions: 'Provide signed carrier temperature telemetry log and customs packing declaration.',
                    Status: 'Pending',
                    DueAt: daysFromNow(4),
                    FulfilledAt: null,
                },
            ],
            magicLink: { Status: 'Pending', UsedAt: null },
        },
        {
            key: 'gouda-gi-filing',
            Contact: 'pieter',
            Subject: 'Noord-Holland Kaasgilde — EU Protected Geographical Indication Renewal Dossier',
            Status: 'Active',
            SourceChannel: null,
            LastMessageAt: hoursAgo(18),
            messages: [
                {
                    key: 'm1',
                    Direction: 'Inbound',
                    Sender: 'pieter.vandijk@morecheese.org',
                    Recipient: PRESENTER_EMAIL,
                    Status: 'New',
                    IsStarred: false,
                    ReceivedAt: hoursAgo(18),
                    Content: 'Claire, enclosed is our confidential cooperative pasture-grazing compliance table for 42 Noord-Holland farmstead Gouda dairies ahead of the Brussels GI review panel.',
                    files: [
                        { key: 'f1', Filename: 'Noord-Holland-PGI-Grazing-Compliance-2027.xlsx', ContentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', Size: 94210 },
                    ],
                },
            ],
            fileRequests: [
                {
                    key: 'fr1',
                    Title: 'Signed Cooperative Member Registry (42 Farmstead Dairies)',
                    Instructions: 'Upload certified cooperative roll with herd grazing audit dates.',
                    Status: 'Pending',
                    DueAt: daysFromNow(7),
                    FulfilledAt: null,
                },
            ],
            magicLink: { Status: 'Pending', UsedAt: null },
        },
        {
            key: 'sensory-tiebreaker',
            Contact: 'haruto',
            Subject: 'International Trophy — Tokachi Washed-Rind Sensory Panel Blind Scoring Calibration',
            Status: 'Active',
            SourceChannel: null,
            LastMessageAt: hoursAgo(26),
            messages: [
                {
                    key: 'm1',
                    Direction: 'Outbound',
                    Sender: PRESENTER_EMAIL,
                    Recipient: 'haruto.yamamoto@morecheese.org',
                    Status: 'Replied',
                    IsStarred: false,
                    ReceivedAt: hoursAgo(30),
                    Content: 'Haruto, sharing the embargoed Tokachi washed-rind sensory reference sheet for pre-judging calibration. Please confirm once downloaded from the portal.',
                },
                {
                    key: 'm2',
                    Direction: 'Inbound',
                    Sender: 'haruto.yamamoto@morecheese.org',
                    Recipient: PRESENTER_EMAIL,
                    Status: 'Read',
                    IsStarred: false,
                    ReceivedAt: hoursAgo(26),
                    Content: 'Downloaded and verified. Our Hokkaido sensory lead panel is calibrated on the new lactic-rind and alpine-herb intensity scale.',
                },
            ],
            fileRequests: [],
            magicLink: { Status: 'Used', UsedAt: hoursAgo(27) },
        },
        {
            key: 'archived-semifinals',
            Contact: 'camille',
            Subject: '2026 Regional Semi-Finals — Certified Final Medal Ledger (Archived)',
            Status: 'Closed',
            SourceChannel: null,
            LastMessageAt: hoursAgo(120),
            messages: [
                {
                    key: 'm1',
                    Direction: 'Outbound',
                    Sender: PRESENTER_EMAIL,
                    Recipient: 'camille.moreau@morecheese.org',
                    Status: 'Sent',
                    IsStarred: false,
                    ReceivedAt: hoursAgo(120),
                    Content: 'All 2026 Regional Semi-Final blind judging sheets have been audited and sealed in the ICF permanent governance archive. Thread locked read-only.',
                },
            ],
            fileRequests: [],
            magicLink: null,
        },
    ];

    let msgCount = 0;
    let fileCount = 0;
    let reqCount = 0;

    for (const t of threadSpecs) {
        const contactId = personIds.get(t.Contact);
        const sessionId = sessionIds.get(t.Contact);
        const threadId = deterministicUuid(`thread:${t.key}`);

        const savedThread = await upsert(
            token,
            'MJ_BizApps_SecureMessaging: Secure Threads',
            `ID = '${q(threadId)}'`,
            {
                ID: threadId,
                ContactID: contactId,
                Subject: t.Subject,
                Status: t.Status,
                SourceChannel: t.SourceChannel,
                CreatedByUserID: presenterUser.ID,
                LastMessageAt: t.LastMessageAt,
                IsDeleted: false,
            },
            {
                Subject: t.Subject,
                Status: t.Status,
                LastMessageAt: t.LastMessageAt,
                IsDeleted: false,
            },
        );

        for (const m of t.messages) {
            const msgId = deterministicUuid(`msg:${t.key}:${m.key}`);
            await upsert(
                token,
                'MJ_BizApps_SecureMessaging: Secure Messages',
                `ID = '${q(msgId)}'`,
                {
                    ID: msgId,
                    PortalSessionID: sessionId,
                    ThreadID: savedThread.ID,
                    PersonID: contactId,
                    Direction: m.Direction,
                    Sender: m.Sender,
                    Recipient: m.Recipient,
                    Subject: t.Subject,
                    Content: m.Content,
                    IsSecure: true,
                    Status: m.Status,
                    ReceivedAt: m.ReceivedAt,
                    IsStarred: m.IsStarred,
                    IsImported: false,
                    SourceChannel: t.SourceChannel,
                },
                {
                    Subject: t.Subject,
                    Content: m.Content,
                    Status: m.Status,
                    IsStarred: m.IsStarred,
                },
            );
            msgCount++;

            for (const f of m.files ?? []) {
                const fId = deterministicUuid(`file:${t.key}:${m.key}:${f.key}`);
                await upsert(
                    token,
                    'MJ_BizApps_SecureMessaging: Message Files',
                    `ID = '${q(fId)}'`,
                    {
                        ID: fId,
                        SecureMessageID: msgId,
                        ThreadID: savedThread.ID,
                        Filename: f.Filename,
                        ContentType: f.ContentType,
                        Size: f.Size,
                    },
                );
                fileCount++;
            }
        }

        for (const fr of t.fileRequests ?? []) {
            const frId = deterministicUuid(`fr:${t.key}:${fr.key}`);
            await upsert(
                token,
                'MJ_BizApps_SecureMessaging: File Requests',
                `ID = '${q(frId)}'`,
                {
                    ID: frId,
                    PortalSessionID: sessionId,
                    ThreadID: savedThread.ID,
                    Title: fr.Title,
                    Instructions: fr.Instructions,
                    Status: fr.Status,
                    RequestedByUserID: presenterUser.ID,
                    DueAt: fr.DueAt,
                    FulfilledAt: fr.FulfilledAt,
                },
                {
                    Status: fr.Status,
                    DueAt: fr.DueAt,
                    FulfilledAt: fr.FulfilledAt,
                },
            );
            reqCount++;
        }

        if (t.magicLink) {
            const mlId = deterministicUuid(`ml:${t.key}`);
            await upsert(
                token,
                'MJ_BizApps_SecureMessaging: Portal Magic Links',
                `ID = '${q(mlId)}'`,
                {
                    ID: mlId,
                    PortalSessionID: sessionId,
                    TokenHash: deterministicHash(`ml:${t.key}`),
                    Status: t.magicLink.Status,
                    ExpiresAt: daysFromNow(7),
                    UsedAt: t.magicLink.UsedAt,
                    DeepLinkThreadID: savedThread.ID,
                },
            );
        }
    }

    console.log(`  ✔ Secure Threads ready: ${threadSpecs.length}`);
    console.log(`  ✔ Secure Messages ready: ${msgCount}`);
    console.log(`  ✔ Message Files (${fileCount}) & File Requests (${reqCount}) ready`);
    console.log('\nPASS — More Cheese (ICF) MJ Secure Messaging showcase dataset is ready.\n');
}

main().catch((err) => {
    console.error('\n[seed:showcase] FAILED:', err);
    process.exit(1);
});
