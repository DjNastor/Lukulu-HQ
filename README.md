# Lukulu HQ — Web Workspace

React + TypeScript + Vite web application rewrite of **Lukulu — Full Automation HQ** (`DjNastor/Lukulu-office`), the operating workspace for **Lukulu Recordings / Phushi Plan Music**.

## Features Ported
- **Automation HQ Dashboard**: Hero overview with vinyl graphic, workspace account switcher, KPI tiles, label analytics summary, portal connectivity checks, priority task queue preview, 10-card Label Launchpad, Backlog Automation Scheduler (`14-day` / `30-day` sprints, `Daily` / `Weekdays`, PRO orgs), and Studio & Artist visual mosaic.
- **Catalog & Release Management**: IndexedDB-backed 1,336+ track catalog seeded offline from `public/data/lukulu_hq_backup.json` and `public/data/symphonic_catalog.csv` with search, stage & missing-metadata filters, add/edit/delete release dialogs, 12-char ISRC validation & duplicate detection, and Symphonic CSV import/export.
- **Calendar & Task Queue**: Full 4,016+ review task queue with status/organization filters, bulk completion (`Mark Next 25 Done`), custom task creation, and `.ics` calendar downloads.
- **Forms & Rights Desk**: Today's Automated Checklist, composition/master writer split editor (enforcing 100% total), and PRO registration evidence cycler (`SAMRO Work`, `CAPASSO`, `SAMPRA`, `Sheer / Downtown`).
- **Analytics Dashboard**: Interactive Recharts visualizations for monthly royalty trends (`MTN Zambia`, `MTN Uganda`, `Telkom / Vodacom CRBT` vs R1,000 payout threshold), distribution cadence, genre breakdown, and campaign reach with CSV export.
- **Platform Access Vault**: Browser Web Crypto API (`AES-256-GCM` + `PBKDF2-HMAC-SHA256`) encrypted credential vault with master passcode lock/unlock, auto-lock timer, 30s clipboard auto-clear countdown, role selector (`Admin` / `Operator` / `Viewer`), password generator & strength/reuse checks, audit logs, and `.lvault` encrypted backup export/import.
- **Release Planner, Radio Plug Desk, Social Desk & Approvals**: Digital Retro 2026 rollout tracker, Global Improvement Score (`62/100`), radio pitch workflow with AI drafts & `mailto:`, IG/FB blueprint desk with AI rewrites, and sign-off approval gates.
- **Invite Follow-Up CRM & Royalties/Deals**: 4-day overdue detection, DM templates, vCard export, Content Connect invoice template, and Expand brand deal tracking (`Hollard`, `FNB`, `Hollywoodbets`, `SPAR`).
- **Ecosystem Hub & Intelligence Suite**: GitHub repository sync (`DjNastor/Lukulu-office`), 23 portal connectivity probes, JSON backup import/export, plus the 3-mode Intelligence Suite (`Smart Match`, `Deep Research`, `Score & Decide`).

## Tech Stack
- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS v4 (`#0A0A0A` Obsidian, `#C6FF00` Neon Lime, bundled `Syne` & `JetBrains Mono` fonts) + Recharts
- **Storage**: Browser IndexedDB (`lukulu_hq_db`) + Web Crypto API (`crypto.subtle`)
- **Backend Proxy**: Express (`server.ts`) hosting Vite dev/static assets, safe URL endpoint probing (`/api/probe`), GitHub sync proxy (`/api/github`), and server-side Gemini API endpoints (`/api/ai/*` via `GEMINI_API_KEY`).

## Scripts
```bash
npm run dev      # Start Express + Vite dev server on http://0.0.0.0:3000
npm run lint     # TypeScript type-check (tsc --noEmit)
npm run build    # Build Vite client (dist/) & server (dist-server/)
npm run start    # Run compiled production server
```
