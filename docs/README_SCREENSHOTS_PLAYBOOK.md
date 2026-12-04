# README Screenshots Playbook — MJ Secure Messaging (More Cheese Showcase Standard)

This playbook documents the repeatable, public-safe, marketing-grade README screenshot pipeline for **`MemberJunction/bizapps-secure-messaging`** using the **International Cheese Federation (ICF) / More Cheese** showcase dataset.

---

## Pipeline Architecture

```mermaid
flowchart LR
    A["1. Isolated DB + Live Stack (MJAPI + MJExplorer)"] --> B["2. Seed More Cheese ICF Portal (pnpm run seed:showcase)"]
    B --> C["3. Live Integration Suite (pnpm run test:integration:live)"]
    C --> D["4. Playwright HiDPI Capture (pnpm run screenshots:refresh)"]
    D --> E{"5. 7-Point Visual QA (0 errors, <500KB)"}
    E -- "Polish Needed" --> F["Fix Angular / Server / Seed & Rebuild"]
    F --> D
    E -- "All Frames Spotless" --> G["6. Commit docs/images/readme/ + README.md + SHOWCASE_GUIDE.md"]
```

---

## Quick Runbook

1. Boot isolated `MJAPI` (`MJ_DEV_AUTH_ENABLED=true`, `MJ_DEV_AUTH_DEFAULT_EMAIL=claire.dubois@morecheese.org`) and `MJExplorer` (`AUTH_TYPE: 'local'`).
2. Seed the ICF Blind-Judging Jury & Appellation Ethics channels: `pnpm run seed:showcase`.
3. Verify live CRUD, GraphQL permissions, and Chief of Staff skill: `pnpm run test:integration:live`.
4. Capture & optimize 7 HiDPI PNGs (`1440x900 @2x`, `< 500 KB`, `0` console errors):
   ```bash
   pnpm run screenshots:refresh -- --url http://localhost:4209 --out docs/images/readme
   ```
5. Visually inspect every PNG against the 7-point rubric (zero console errors, zero raw UUIDs/placeholders, zero clipping, public-safe ICF data, accurate read receipts & attachments, grounded AI response, `< 500 KB`).
