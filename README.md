# Lukulu HQ — Android

Native Kotlin & Jetpack Compose rewrite of **Lukulu — Full Automation HQ** (`DjNastor/Lukulu-office`), the operating workspace for **Lukulu Recordings / Phushi Plan Music**.

## Features Ported
- **Automation HQ Dashboard**: Hero metrics (`REVIEW TASKS`, `PLANNED RATE`, `DEADLINE`), label photography mosaic, Backlog Automation Scheduler (`14-day sprint` / `30-day plan`, `Daily` / `Weekdays`, `SAMRO Work`, `CAPASSO`, `SAMPRA`, `Sheer / Downtown`), Rights & Form Desk, Open Queue Preview, and quick workflow launchers.
- **Catalog & Release Management**: Room-backed 1,336-track catalog seeded offline from `assets/lukulu_hq_backup.json` with search, PRO/distributor filters, add/edit/delete release dialogs, and track detail editing.
- **Calendar & Task Queue**: Full 4,016+ review task queue with status filtering (`Open`, `Blocked`, `Done`), completion toggles, custom task creation, and `.ics` calendar export via Android `FileProvider` share sheet.
- **Rights & Form Desk**: Publishing splits validator (must sum to 100%) and PRO registration evidence & ISRC checklist editor.
- **Digital Retro Release Planner**: 10-track rollout readiness tracker, single readiness matrix, and Global Improvement Score (`62/100`) with interactive checklist actions.
- **Social Copy Desk**: Automated IG/FB post copy blueprints with live copy-to-clipboard and system share actions.
- **Invite Follow-Up CRM**: Fan/industry invite tracker with KPIs, 4-day `DUE` nudge detection, status cycling, search/platform filters, personalized DM copy templates, and CSV/JSON export.
- **Royalties & Brand Deals**: Content Connect revenue tracking (`MTN Zambia`, `MTN Uganda`, `Telkom CRBT` vs R1,000 payout threshold), one-tap invoice template (`sakhile@contentca.co.za`), and Expand brand partnership pipeline (`Hollard`, `FNB`, `Hollywoodbets`, `SPAR`).
- **Contacts, Ecosystem & Backup**: Label directory, OSINT ecosystem overview, and full JSON backup export/restore via Storage Access Framework (`OpenDocument`).

## Tech Stack
- **UI**: Jetpack Compose + Material Design 3 (`#0A0A0A` Obsidian, `#C6FF00` Neon Lime, bundled `Syne` & `JetBrains Mono` fonts)
- **Navigation**: Type-safe Jetpack Navigation Compose (`@Serializable` routes)
- **Persistence**: Room (`LukuluDatabase`) + `kotlinx.serialization` JSON backup/restore

## Setup: The Office, Android & PC

### 1. The Office (Lukulu HQ Workspace)
- **Cloud Project**: Firebase (`lukulu-group`) with Google Sign-In, Cloud Firestore sync, and Gemini AI Logic + App Check.
- **Web Office & Drive**: `https://lukulu-recordings.vercel.app`, `https://lar-main-self.vercel.app`, and the shared Google Drive HQ folder.
- **Offline Backup Schema**: `app/src/main/assets/lukulu_hq_backup.json` and `public/assets/aistudio/Lukulu_Label_Ops_Interactive_Prototype_94c3b8bc.html`.

### 2. Android Setup
- Sign in on device with your linked Google account (`googlepushplaymusic@gmail.com`, `phushiplan@gmail.com`, or `nastor@expand.co.za`) to sync Firestore and unlock Gemini AI workflows.
- Export APK/AAB from AI Studio or build locally:
```bash
./gradlew :app:assembleDebug
```
APK output: `app/build/outputs/apk/debug/app-debug.apk`

### 3. PC Setup (Windows / macOS / Linux)
- **Option A — Browser Office**: Open `https://lukulu-recordings.vercel.app` or `public/assets/aistudio/Lukulu_Label_Ops_Interactive_Prototype_94c3b8bc.html` in any desktop browser and exchange JSON backups (`Export JSON` / `Restore JSON`) with Android.
- **Option B — Android Studio / ADB from PC**:
```bash
git clone https://github.com/DjNastor/Lukulu-office.git
cd Lukulu-office
./gradlew :app:assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

