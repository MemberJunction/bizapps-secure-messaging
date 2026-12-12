#!/usr/bin/env node
/**
 * Deterministic Marketing Screenshot Capture for MJ Secure Messaging (`README.md` & `docs/SHOWCASE_GUIDE.md`)
 *
 * Drives `playwright-cli` at 1440x900 HiDPI against a live seeded More Cheese (ICF)
 * MJExplorer instance, asserts 0 console errors on every shot, optimizes PNGs (< 500 KB),
 * and writes curated screenshots to `docs/images/readme/`.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const argVal = (flag, fallback = null) => {
    const idx = args.indexOf(flag);
    return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : fallback;
};

const BASE_URL = argVal('--url', 'http://localhost:4209').replace(/\/$/, '');
const OUT_DIR = resolve(argVal('--out', 'docs/images/readme'));
const MIRROR_DIR = argVal('--mirror') ? resolve(argVal('--mirror')) : null;
const SESSION = argVal('--session', 'pod4-pw');
const SKIP_CHAT_LLM = args.includes('--skip-chat') || args.includes('--skip-chat-llm');
const ONLY_SHOTS = argVal('--only')
    ? new Set(argVal('--only').split(',').map((s) => Number(s.trim())).filter(Boolean))
    : null;
const shouldRun = (n) => !ONLY_SHOTS || ONLY_SHOTS.has(n);
const WORK_DIR = join(tmpdir(), `pw-sm-work-${process.pid}`);

mkdirSync(OUT_DIR, { recursive: true });
mkdirSync(WORK_DIR, { recursive: true });
if (MIRROR_DIR) mkdirSync(MIRROR_DIR, { recursive: true });

function resolvePlaywrightCli() {
    const which = spawnSync('which', ['playwright-cli'], { encoding: 'utf8' });
    if (which.status === 0 && which.stdout.trim()) return which.stdout.trim();
    const nvmDir = join(homedir(), '.nvm', 'versions', 'node');
    if (existsSync(nvmDir)) {
        for (const ver of readdirSync(nvmDir).sort().reverse()) {
            const candidate = join(nvmDir, ver, 'bin', 'playwright-cli');
            if (existsSync(candidate)) return candidate;
        }
    }
    throw new Error('playwright-cli not found in PATH or ~/.nvm.');
}

const PW = resolvePlaywrightCli();

function pw(...cmdArgs) {
    return execFileSync(PW, [`-s=${SESSION}`, ...cmdArgs], {
        cwd: WORK_DIR,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
        timeout: 120_000,
    });
}

function assertZeroConsoleErrors(label) {
    const out = pw('console', 'error');
    const m = out.match(/Returning (\d+) messages for level "error"/);
    const count = m ? Number(m[1]) : 0;
    if (count > 0) throw new Error(`[${label}] Expected 0 console errors, found ${count}:\n${out}`);
}

async function optimizePng(filePath) {
    const maxBytes = 490 * 1024;
    let size = statSync(filePath).size;
    if (size <= maxBytes) return size;
    try {
        const req = createRequire(import.meta.url);
        let sharp;
        try { sharp = req('sharp'); } catch { sharp = req(resolve(process.cwd(), '../node_modules/sharp')); }
        const buf = await sharp(filePath).resize({ width: 2160, withoutEnlargement: true }).png({ compressionLevel: 9, palette: true, quality: 90, effort: 8 }).toBuffer();
        if (buf.length < size) { writeFileSync(filePath, buf); size = buf.length; }
        if (size > maxBytes) {
            const buf2 = await sharp(filePath).resize({ width: 1440, withoutEnlargement: true }).png({ compressionLevel: 9, palette: true, quality: 88, effort: 8 }).toBuffer();
            writeFileSync(filePath, buf2);
            size = buf2.length;
        }
    } catch {
        if (process.platform === 'darwin') {
            spawnSync('sips', ['--resampleWidth', '1440', filePath], { stdio: 'ignore' });
            size = statSync(filePath).size;
        }
    }
    return size;
}

const configPath = join(WORK_DIR, 'pw-config.json');
writeFileSync(configPath, JSON.stringify({ browser: { contextOptions: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 } } }));

const shots = [];
async function recordShot(filename, description) {
    const outPath = join(OUT_DIR, filename);
    const bytes = await optimizePng(outPath);
    if (MIRROR_DIR) copyFileSync(outPath, join(MIRROR_DIR, filename));
    const kb = Math.round(bytes / 1024);
    shots.push({ filename, description, kb });
    console.log(`  ✔ ${filename} (${kb} KB) — ${description}`);
}

async function main() {
    console.log(`\n=== MJ Secure Messaging README Screenshot Capture (${BASE_URL}) ===`);
    console.log(`Output: ${OUT_DIR}\n`);

    try {
        try { pw('close'); } catch { /* ignore */ }

        // 1. Secure Messaging Executive Inbox (/app/secure-messages)
        pw('open', `${BASE_URL}/app/secure-messages`, `--config=${configPath}`);
        pw('run-code', `async page => {
            await page.waitForSelector('.sm-layout, mj-secure-messaging-executive', { timeout: 35000 }).catch(() => {});
            await page.waitForTimeout(4500);
            const firstMsg = page.locator('.msg-item').first();
            if (await firstMsg.isVisible().catch(() => false)) {
                await firstMsg.click().catch(() => {});
                await page.waitForTimeout(2000);
            }
            ${shouldRun(1) ? `await page.screenshot({ path: '${join(OUT_DIR, '01-secure-messaging-inbox.png')}', scale: 'device', type: 'png' });` : ''}
        }`);
        if (shouldRun(1)) {
            assertZeroConsoleErrors('01-secure-messaging-inbox');
            await recordShot('01-secure-messaging-inbox.png', 'Secure Messaging Executive Inbox — Encrypted ICF Threads & Workspaces');
        }

        // 2. Appellation Ethics Confidential Thread (Marco Bellini)
        if (shouldRun(2)) {
            pw('run-code', `async page => {
                const marco = page.locator('.msg-item').filter({ hasText: /Marco|Appellation|Ethics|Consorzio/i }).first();
                if (await marco.isVisible().catch(() => false)) {
                    await marco.click();
                    await page.waitForTimeout(2000);
                }
                await page.screenshot({ path: '${join(OUT_DIR, '02-appellation-ethics-thread.png')}', scale: 'device', type: 'png' });
            }`);
            assertZeroConsoleErrors('02-appellation-ethics-thread');
            await recordShot('02-appellation-ethics-thread.png', 'Appellation Ethics Confidential Thread — Audit Ruling & Encrypted Attachments');
        }

        // 3. Request Files Action Panel
        if (shouldRun(3)) {
            pw('run-code', `async page => {
                const btn = page.locator('button[title="Request files"]').first();
                if (await btn.isVisible().catch(() => false)) {
                    await btn.click();
                    await page.waitForTimeout(2000);
                }
                await page.screenshot({ path: '${join(OUT_DIR, '03-file-request-panel.png')}', scale: 'device', type: 'png' });
                await page.keyboard.press('Escape').catch(() => {});
                const cancelBtn = page.getByRole('button', { name: /Cancel|Close/i }).first();
                if (await cancelBtn.isVisible().catch(() => false)) {
                    await cancelBtn.click().catch(() => {});
                    await page.waitForTimeout(600);
                }
            }`);
            assertZeroConsoleErrors('03-file-request-panel');
            await recordShot('03-file-request-panel.png', 'File Request Workflow — Structured Document Checklists with Due Dates');
        }

        // 4. Contact-Scoped Workspace (Camille Moreau — Blind-Judging Jury)
        if (shouldRun(4)) {
            pw('run-code', `async page => {
                const ws = page.locator('.sidebar-item').filter({ hasText: /Camille/i }).first();
                if (await ws.isVisible().catch(() => false)) {
                    await ws.click();
                    await page.waitForTimeout(2000);
                    const msg = page.locator('.msg-item').first();
                    if (await msg.isVisible().catch(() => false)) {
                        await msg.click().catch(() => {});
                        await page.waitForTimeout(1500);
                    }
                }
                await page.screenshot({ path: '${join(OUT_DIR, '04-contact-workspace-jury.png')}', scale: 'device', type: 'png' });
                // Return from full-page contact workspace back to the 3-pane executive inbox
                const backBtn = page.locator('button:has(i.fa-arrow-left), .back-btn').first();
                if (await backBtn.isVisible().catch(() => false)) {
                    await backBtn.click().catch(() => {});
                    await page.waitForTimeout(1500);
                }
                const allWs = page.locator('.sidebar-item').filter({ hasText: /All contacts/i }).first();
                if (await allWs.isVisible().catch(() => false)) {
                    await allWs.click().catch(() => {});
                    await page.waitForTimeout(1000);
                }
            }`);
            assertZeroConsoleErrors('04-contact-workspace-jury');
            await recordShot('04-contact-workspace-jury.png', 'Contact Workspace — World Cheese Championship Blind-Judging Jury Channel');
        }

        // 5. Starred & Sent Executive Audit Views
        if (shouldRun(5)) {
            pw('run-code', `async page => {
                const sentNav = page.locator('.sidebar-item').filter({ hasText: /^Sent/i }).first();
                if (await sentNav.isVisible().catch(() => false)) {
                    await sentNav.click();
                    await page.waitForTimeout(2000);
                    const first = page.locator('.msg-item').first();
                    if (await first.isVisible().catch(() => false)) {
                        await first.click().catch(() => {});
                        await page.waitForTimeout(1500);
                    }
                }
                await page.screenshot({ path: '${join(OUT_DIR, '05-sent-read-receipts-audit.png')}', scale: 'device', type: 'png' });
            }`);
            assertZeroConsoleErrors('05-sent-read-receipts-audit');
            await recordShot('05-sent-read-receipts-audit.png', 'Sent & Read Receipts Audit — Outbound Key Verification & Jury Directives');
        }

        // 6. Compose Confidential Thread Dialog
        if (shouldRun(6)) {
            pw('run-code', `async page => {
                const inboxNav = page.locator('.sidebar-item').filter({ hasText: /^Inbox/i }).first();
                if (await inboxNav.isVisible().catch(() => false)) {
                    await inboxNav.click().catch(() => {});
                    await page.waitForTimeout(1200);
                }
                const composeBtn = page.locator('.compose-btn').first();
                if (await composeBtn.isVisible().catch(() => false)) {
                    await composeBtn.click();
                    await page.waitForTimeout(2000);
                }
                await page.screenshot({ path: '${join(OUT_DIR, '06-compose-secure-thread.png')}', scale: 'device', type: 'png' });
            }`);
            assertZeroConsoleErrors('06-compose-secure-thread');
            await recordShot('06-compose-secure-thread.png', 'Compose Secure Thread — Passwordless Portal Dispatch & Magic Link Delivery');
        }

        // 7. Chief of Staff AI Copilot (/app/chat)
        if (!SKIP_CHAT_LLM && shouldRun(7)) {
            pw('goto', `${BASE_URL}/app/chat`);
            pw('run-code', `async page => {
                await page.waitForSelector('textarea, [contenteditable="true"]', { timeout: 35000 }).catch(() => {});
                await page.waitForTimeout(3500);
                // Always start a fresh conversation so we capture Secure Messaging cleanly
                const newBtn = page.locator('button[title*="New" i], button:has-text("New Conversation"), button:has(i.fa-plus)').first();
                if (await newBtn.isVisible().catch(() => false)) {
                    await newBtn.click().catch(() => {});
                    await page.waitForTimeout(1000);
                }
                const textarea = page.locator('textarea, [contenteditable="true"]').first();
                if (await textarea.isVisible().catch(() => false)) {
                    await textarea.click();
                    await textarea.fill('Using the Secure Messaging skill, summarize our unread confidential ICF threads (Blind-Judging Jury, Appellation Ethics, and GI filings) and flag any pending or overdue file requests.');
                    await page.waitForTimeout(400);
                    await textarea.press('Enter');
                    await page.waitForTimeout(4000);
                    await page.waitForFunction(() => {
                        const txt = document.body.innerText || '';
                        const working = txt.includes('The agent is working') || txt.includes('thinking through');
                        const grounded = /Blind-Judging|Appellation Ethics|Consorzio|Noord-Holland/i.test(txt);
                        return !working && grounded && txt.length > 500;
                    }, undefined, { timeout: 110000 }).catch(() => {});
                    await page.waitForTimeout(2500);
                }
                await page.screenshot({ path: '${join(OUT_DIR, '07-chief-of-staff-secure-messaging.png')}', scale: 'device', type: 'png' });
            }`);
            assertZeroConsoleErrors('07-chief-of-staff-secure-messaging');
            await recordShot('07-chief-of-staff-secure-messaging.png', 'Chief of Staff AI Copilot — Live Unread Thread & Overdue File Request Briefing');
        }

        console.log(`\nPASS — Captured ${shots.length} marketing screenshots (0 console errors).\n`);
    } finally {
        try { pw('close'); } catch { /* ignore */ }
    }
}

main().catch((err) => {
    console.error('\n[screenshots:refresh] FAILED:', err);
    process.exit(1);
});
