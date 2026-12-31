# mah

Offline-first Android app built with **Tauri 2**, **React + TypeScript + Vite**, **Tailwind CSS v4**, and a local **SQLite** database accessed through Rust Tauri commands.

The app works fully offline. All writes go to SQLite and are recorded in a `sync_outbox` table; the remote synchronization seam is defined but intentionally not implemented yet.

## Onboarding & profile

On first launch, the app requires:
- **Language selection** (English / Persian / Korean). This sets the UI language and **locks the date format** for the app: Gregorian for English/Korean, Solar Hijri (Jalaali) for Persian. The UI language can be changed later in Settings, but the date format remains the one chosen at first launch.
- **Account setup**: username and password (required), profile picture (optional).

Profile details (username, password, photo) can be edited later from **Personal Profile**. Data is stored locally on the device (`mah.profile.v1`).

## Localization

The UI supports three languages (selectable in **Settings → Language**): **English**, **Persian (فارسی)**, and **Korean (한국어)**. Locale is persisted in `localStorage` (`mah.locale.v1`), the document `lang`/`dir` are updated at runtime (Persian renders RTL), and the initial locale is detected from the device language.

- Dates: **Gregorian** for English and Korean; **Solar Hijri (Jalaali)** for Persian, with Persian digits and month names (`src/lib/i18n/dates.ts`). The calendar/date format is locked to the language chosen during first-launch onboarding (`mah.profile.v1`), even if the UI language is changed later.
- Amounts follow the active locale's number formatting.
- Strings live in `src/lib/i18n/translations/{en,fa,ko}.ts`; `useI18n()` provides `t()`, `formatDate()`, `formatCents()`.

## Navigation & pages

- **Bottom navigation** (fixed): **Settings**, a central **Features** button (active by default on launch), and **Personal Profile**.
- **Features**: grid of available features; **Installments** is the first implemented feature. More features appear here over time.
- **Settings**: language selection, appearance mode (Auto/Light/Dark), and the 16 color themes (plus a reserved area for future preferences).
- **Personal Profile**: view/edit username, password, and optional profile photo (stored on-device).

## Feature 2 — Debts

- Open **Features → Debts** to track individual debts: **amount**, **payment (due) date**, and **the person/place owed**.
- **Add Debt** uses the same locked locale rules: Tomans + Solar Hijri date picker for Persian first-launch setup; currency/native date input for Gregorian setups.
- Each debt card shows the creditor, amount, due date, and status, with **Mark as Paid** and delete (with confirmation), plus an outstanding total.

## Feature 1 — Installments

- Tap **Add** to open the liquid-glass **Add Installment** bottom sheet.
- Enter the **title**, **total debt amount**, **number of installments**, **amount per individual installment**, and **first installment due date**. The per-installment amount auto-fills from the total and count, and can be edited (tap **Auto-fill** to restore). A schedule preview shows the first, last, and omitted count of entries before saving.
- Monthly schedule: the first due date plus the same day of each following month (e.g. the 8th of each month; short months clamp to their last day, e.g. the 31st → Feb 28/29). If the entered installment amount does not divide the total evenly, the final installment absorbs the remainder so the schedule sums exactly to the total debt. Amounts are stored as integer cents (`i64`) on both sides to avoid floating-point drift.
- Each plan card shows a summary box with **total outstanding debt**, **next upcoming installment date**, and **per-installment amount**, plus a progress indicator. By default only the **next upcoming installment** is listed; tap **Show all installments (N)** to slide down the full schedule, and **Hide installments** to collapse it again. Every unpaid installment row has a **Mark as Paid** button: paying it records `paid_at` and reduces the plan's outstanding debt by that installment's amount. Paid rows show a check mark; plans can also be deleted with confirmation.

## Project layout

```text
├── index.html
├── package.json
├── vite.config.ts            # React + Tailwind v4 plugin, Tauri dev server settings
├── src/
│   ├── App.tsx                # Bottom-nav routing (Features/Settings/Profile) + store wiring
│   ├── index.css              # Tailwind v4 + design-token bindings + feature styles
│   ├── theme.css              # Liquid-glass design system (from Informational-Map)
│   ├── assets/fonts/          # IBM Plex Sans Arabic (Regular/Medium/SemiBold/Bold)
│   ├── components/
│   │   ├── OnboardingPage.tsx # First-launch language + account setup
│   │   ├── BottomNav.tsx      # Fixed bottom navigation
│   │   ├── FeaturesPage.tsx   # Feature grid (entry point)
│   │   ├── SettingsPage.tsx   # Language + appearance settings
│   │   ├── ProfilePage.tsx    # Personal profile (view/edit)
│   │   ├── Sheet.tsx          # Reusable glass bottom sheet
│   │   ├── AddInstallmentSheet.tsx
│   │   └── InstallmentsPage.tsx
│   └── lib/
│       ├── profile.ts         # Onboarding/profile state (localStorage)
│       ├── i18n/              # Locales, translations (en/fa/ko), date/calendar formatting
│       ├── theme/             # Palettes, theme mode, persistence (localStorage)
│       ├── db/                # LocalStore interface, Tauri/browser implementations, types
│       ├── installments/      # Amount/date helpers and schedule preview
│       └── sync/              # RemoteApiClient contract + disabled syncConfig
└── src-tauri/
    ├── Cargo.toml             # Tauri 2, rusqlite (bundled), serde, chrono, uuid
    ├── tauri.conf.json        # Android-oriented config (com.mah.app)
    ├── capabilities/          # Android-only capability
    └── src/
        ├── lib.rs             # SQLite init in .setup(), command registration
        ├── commands.rs        # Typed #[tauri::command] data API
        └── db/
            ├── mod.rs         # LocalDatabase: queries, schedule generation, migrations
            ├── models.rs      # Serde models shared with TypeScript
            ├── error.rs       # DbError
            └── migrations/
                └── 0001_installments.sql
```

## Design system & color themes

The visual language matches `../Informational-Map/`: a **liquid-glass material system** (translucent tint, broad specular sheen, lit top rim, shaded bottom lip) with **IBM Plex Sans Arabic** typography, soft radii, quiet hairlines, and bottom-sheet/segmented-control/theme-option surfaces. Android touch devices use `data-perf="lite"` (denser tints, no backdrop blur or continuous animation).

- Style/tokens: `src/theme.css` (`:root` dark defaults, `:root[data-theme="light"]` daylight glass, `data-perf="lite"` overrides), imported by `src/index.css` alongside Tailwind v4; key tokens are exposed to Tailwind via `@theme inline`.
- Theme state: `src/lib/theme/theme.ts` — modes `auto` | `light` | `dark` (default `auto`, following the system preference; first paint is dark tomorrow-night-burns via `index.html`), persisted in `localStorage` under `mah.theme.v1` / `mah.palette.v1`.
- Palettes: `src/lib/theme/palettes.ts` — 16 dark color themes applied as CSS-variable overrides; selecting a palette switches to dark mode, while light mode uses the daylight glass theme.

**Default color theme:** `Tomorrow Night Burns` (`tomorrow-night-burns`: primary `#fc595f`, secondary `#832e31`, background `#151515`, surface `#252525`).

**Available color themes:**
1. Tomorrow Night Burns *(default)*
2. Crimson Eclipse
3. Obsidian Ember
4. Blood Moon
5. Ashen Rose
6. Iron Orchid
7. Velvet Dusk
8. Solar Ash
9. Midnight Copper
10. Carbon Bloom
11. Frozen Ember
12. Dark Amethyst
13. Neon Cinder
14. Monochrome Static
15. Sable Horizon
16. Deep Garnet

## Local data & future backend

SQLite database stored at `<app_data_dir>/mah.sqlite` (WAL mode, foreign keys enabled), with an ordered `schema_migrations` table and migration `0001_installments.sql`:

- `installments` — plan metadata, total debt and per-installment amounts in cents, count, first due date, timestamps.
- `installment_entries` — one row per monthly installment (`sequence`, `due_date`, `amount_cents`, `paid_at`), cascading on plan delete.
- `sync_outbox` — append-only journal recording `create` / `pay` / `delete` operations with retry metadata for future replication.

Tauri commands (`src-tauri/src/commands.rs`), invoked from `src/lib/db/tauriStore.ts`:

| Command | Arguments | Returns |
| --- | --- | --- |
| `list_installments` | — | `InstallmentPlan[]` (with derived `paid_cents`, `outstanding_cents`, `next_due_date`, `next_amount_cents`) |
| `create_installment` | `input: CreateInstallmentInput` | `InstallmentPlan` |
| `mark_installment_paid` | `entry_id: string` | updated `InstallmentPlan` |
| `delete_installment` | `plan_id: string` | `boolean` |

`src/lib/db/index.ts` selects `tauriLocalStore` when running inside the Tauri WebView (`window.__TAURI_INTERNALS__.invoke` present) and falls back to `browserLocalStore` (localStorage) when previewing the frontend in a regular browser via `npm run dev` / `npm run preview`, since Tauri IPC commands are unavailable there. Both implement the same `LocalStore` contract and schedule math.

Frontend code only depends on `LocalStore` (`src/lib/db/store.ts`), so a sync engine can be introduced without rewriting UI code. `RemoteApiClient` (`src/lib/sync/types.ts`) describes the intended contract for the future standalone **Axum + PostgreSQL** REST backend. No remote backend or HTTP client exists yet.

## Android prerequisites

Install the [Tauri 2 Android prerequisites](https://v2.tauri.app/start/prerequisites/android/):

1. Rust via [rustup](https://rustup.rs/)
2. Android Studio with Android SDK Platform (API 24+) and NDK + CMake, or standalone `ANDROID_HOME` / `ANDROID_NDK_HOME`
3. JDK 17+
4. `npm install` in the repository root

Then initialize the Android project and run/build:

```bash
npm run android:init     # generates src-tauri/gen/android (one time)
npm run android:dev      # debug app on a connected device/emulator
npm run android:apk      # release APK
npm run android:build    # release APK + AAB
```

Nothing has been built yet in this environment (Rust, JDK, and the Android SDK/NDK are not installed here).
