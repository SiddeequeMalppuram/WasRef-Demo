# WasRef-Demo — Architecture

A two-package application: a Hono API over SQLite and an Ionic React client.

```text
Browser (http://localhost:7777)
   │  Vite dev server  ── proxy /api ──▶  Hono API (http://localhost:5555)
   │                                          │
   └─ React 19 + Ionic 9 + Tailwind 4        ├─ src/slices/*  (Hono routers + handlers, raw SQL via @libsql/client)
      -- runs in a normal browser tab         ├─ src/db/dbcontext.ts (SQLite file or Cloudflare D1)
                                               └─ apps/api/data/local.db
                                                    │
                                                    └─ 142 tables · ~200 triggers · 11 views
                                                       (business totals maintained in SQL)
```

## Packages

| Path | Purpose |
| ---- | ------- |
| `apps/` | pnpm package with the API dependencies and the shared scripts (`demo:setup`, `dev`, `test`) |
| `apps/web/` | Second pnpm package: the Vite + React client. Installed separately |

Run scripts from `apps/`. `pnpm dev` uses `concurrently` to start the API (`node --watch --import tsx api/src/index.ts`)
and the web dev server (`vite` on port 7777, proxy `/api` → `http://localhost:5555`).

## API (`apps/api/src`)

- **`app.ts`** — shared Hono app: middleware (logger, CORS, cache, metrics/tracing) and all route
  groups mounted under `/api/...`.
- **`index.ts`** — Node dev entry: loads `apps/.env` (if present), runs SQLite optimisations and
  runtime "ensure" steps, serves on `PORT` (default 5555).
- **`worker.ts`** — Cloudflare Worker entry (D1 binding) kept for parity; not used by the demo.
- **`slices/<Domain>/`** — one folder per domain; each has a router (`index.ts` / `*.router.ts`),
  handlers (`*.handlers.ts`, raw SQL with `@libsql/client`) and types (`*.types.ts`):

  | Slice | Routes | Notes |
  | ----- | ------ | ----- |
  | `Auth` | `/api/auth/*` | login (JWT), user CRUD (admin) |
  | `Switchboard` | `/api/swmenu/*` | 3-level menu groups → items → sub-items |
  | `Com` | `/api/com-customers`, `/api/com-suppliers`, `/api/com-resources`, `/api/com-customer-map` | customers, suppliers, resources, saved map locations; Google Contacts routes are optional |
  | `Work` | `/api/work-*` | work orders + sub-items, products, expenses, payments, lookups |
  | `Exp` | `/api/exp/*` | daily / monthly / yearly / employee expenses |
  | `Cap` | `/api/cap/*` | asset, expense, income, deposit, credit, debit, stake |
  | `Prod`, `Bulk_Prod` | `/api/prod-products`, `/api/bulk-prod` | product catalogues |
  | `Quotation` | `/api/quotation/*` | quotations, items, settings, statuses |
  | `Total`, `Total_Cash` | `/api/total/*`, `/api/total-cash/*` | hierarchy aggregation + drill-downs |
  | `Chat` | `/api/chat/*` | staff conversations, messages, WebRTC call signalling |
  | `Bot`, `Opencode` | `/api/bot/*`, `/api/opencode/*` | AI assistant slices (optional integrations) |

  Responses use a consistent envelope: `{ success: boolean, data?: T, error?: string }`.

- **`db/`** — `dbcontext.ts` creates the `@libsql/client` connection (`TURSO_URL`, default
  `file:api/data/local.db`) and exposes `db`/`client`; schemas live in `db/schema/` (Drizzle,
  used by `db:generate`); `demo-setup.ts` builds the demo database.
- **`middleware/`** — HTTP cache headers + in-memory response cache.
- **`telemetry/`** — optional OpenTelemetry tracing, Prometheus metrics, Loki writer and an
  error log.
- **`utils/`** — JWT signing/verification, auth middleware, `.env` loader.

## Database design

The schema and triggers intentionally encode the business rules in SQL so that every screen sees
consistent totals:

- **Day → Cash → Log triggers.** Each transaction table (e.g. `Work_Work`, `Sale_Sale`,
  `Exp_Daily`, `Cap_Asset`) has insert/update/delete triggers that:
  1. roll its day totals into **`Com_Main`** (keyed by `IDDate`),
  2. roll its paid totals into **`Com_MainCash`** (keyed by `IDPaid`),
  3. append an audit row to its cash/expense log table (`Work_Cash`, `Work_ExpCash`,
     `Exp_DailyCash`, …).
- **Line → header triggers.** Sub-item tables (`Work_WorkSub`, `Sale_SaleSub`,
  `Sale_PurchaseSub`, `Exp_DailySub`, …) roll amounts, discounts and VAT into their master rows.
- **Derived date columns.** `Com_Main` / `Com_MainCash` derive week, month, quarter, year and
  formatted date columns from `IDDate` / `IDPaid` via triggers, with a Sat-start week.
- **Reporting views.** `0003_views_triggers.sql` adds month/year aggregation views
  (`Com_Main_Year`, `Com_Main_Month`, cash equivalents, IDD lookups) used by the Total pages.

Because of this, seeded or API-created transactions automatically appear in the Totals screens —
and direct edits to those summary columns would be overwritten by the triggers.

### Migrations

Three canonical SQL files in `apps/api/migrations/` are applied in order by `pnpm demo:setup`:

1. `0001_tables.sql` — tables, indexes, triggers
2. `0002_seed_data.sql` — synthetic demo data (users, lookups, contacts, products, sample transactions)
3. `0003_views_triggers.sql` — views

## Web client (`apps/web/src`)

- **`core/`** — shared plumbing:
  - `AibComponents/` — custom UI primitives (`AibButton`, `AibCard`, `AibTable`, `AibCombobox`, `AibNavigation`, …)
    built on Radix/shadcn primitives.
  - `AibIcons/` — text-based menu icons (`AibIconSale`, `AibIconWork`, …).
  - `routes/` — per-domain route files composed by `layouts/AppLayout.tsx` (Ionic `IonRouterOutlet`, split pane, menu).
  - `hooks/` — `useIsTab` (switch between the desktop **Lap** and mobile **Tab** shells),
    `useAndroidBackClose`.
  - `lib/` — `Aib.api.ts` (shared `fetchAPI` with JWT + response unwrap), utils, types, env helpers.
  - `offline/` — Dexie/IndexedDB stores and a sync queue for offline-friendly lookups.
- **`features/`** — one folder per domain mirroring the API slices (`Auth`, `Sw`, `Com`, `Work`,
  `Exp`, `Cap`, `Prod`, `Bulk_Prod`, `Quotation`, `Total`, `Total_Cash`, `Chat`, `Bot`,
  `Opencode`, `Dashboard`). Most features ship a desktop (`Lap/`) and a mobile (`Tab/`)
  implementation.
- **`components/ui/`** — shadcn/Radix primitives.
- **State:** Zustand stores for session/UI state, TanStack Query for server data; auth token in
  `localStorage` (`auth-storage`) and sent as `Authorization: Bearer …`.

### Layouts

- **Lap** (desktop): data tables, keyboard-first batch entry, right-side detail sheets.
- **Tab** (mobile/tablet): card lists, bottom sheets, touch pickers; selected automatically when
  the viewport is narrow (`useIsTab`).

## Authentication

`POST /api/auth/login` checks `Auth_User.username` / `password` (plain text in this demo) and
returns a JWT valid for 24 hours. Requests to protected routes need
`Authorization: Bearer <token>`. User records carry role (`admin` / `user`), default resource ids
(producer, director, cashier, …) and a menu group that controls the switchboard.

## Tests

| Location | Scope |
| -------- | ----- |
| `apps/api/src/**/*.test.ts` | API unit/handler tests via `app.request()` (no server needed) |
| `apps/web/src/**/*.test.ts` | Pure web helpers (no DOM) |

Run with `pnpm test` in `apps/` and in `apps/web/`.
