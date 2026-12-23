# WasRef-Demo

A self-contained **demo** of **WasRef**, a business management application for service companies
(refrigeration / A/C workshops and trading): work orders, sales, purchases, expenses, capital,
customers & suppliers, quotations, totals and staff chat — built with **Ionic React 19** on the
front end and a **Hono** API backed by **SQLite**.

Everything in this repository is demo/sample: the database is created from synthetic data
(a few demo customers, suppliers, products and sample transactions) — **no real customer,
supplier or financial data is included**.

---

## Quick start

Requirements: **Node.js 18+** and **pnpm 10+** (`npm i -g pnpm`).

```bash
git clone https://github.com/SiddeequeMalppuram/WasRef-Demo.git
cd WasRef-Demo/apps

# 1. install dependencies (API package + web package are two pnpm folders)
pnpm install
cd web && pnpm install && cd ..

# 2. build the demo database (apps/api/data/local.db)
pnpm demo:setup

# 3. start the API (:5555) and the web app (:7777) together
pnpm dev
```

Open <http://localhost:7777> and sign in with one of the demo accounts:

| Username | Password   | Role                             |
| -------- | ---------- | -------------------------------- |
| `admin`  | `demo1234` | admin — full menu (all modules)  |
| `staff`  | `demo1234` | user — work menu                 |

> No `.env` file is needed for local use. See
> [`apps/.env.example`](apps/.env.example) for optional settings (JWT secret, ports, Google
> Contacts OAuth).

A guided tour of the app is in **[docs/DEMO-GUIDE.md](docs/DEMO-GUIDE.md)**.

---

## What is inside

| Area | Modules |
| ---- | ------- |
| **Work** | Work orders (active + full views), sub-items, products, expenses, payments, lookups |
| **Sales / Purchases** | Sales orders, purchase orders, sub-items, payments, expenses |
| **Bulk trade** | Bulk products, bulk sales, bulk purchases |
| **Expenses** | Daily, monthly, yearly and employee expenses (salary / overtime / paid / commission) |
| **Capital** | Assets, expenses, income, deposits, credits, debits, stakes |
| **Contacts** | Customers (desktop table + mobile card view + quick-call dialer), suppliers, resources, groups |
| **Quotation** | Quotation builder with print view and settings |
| **Totals** | Day / month / year hierarchy and cash-based totals with drill-down sheets |
| **Dashboard & shell** | Ionic switchboard navigation (3-level menu), roles & auth, responsive desktop/mobile layouts (Lap / Tab shells) |
| **Chat & assistant** | Staff messaging + WebRTC calls, AI assistant / Bot slice (optional services) |

### Screens & layouts

- Desktop/laptop shell (`Lap`) for tables and keyboard-heavy entry.
- Mobile/tablet shell (`Tab`) with cards, bottom sheets and touch pickers (auto-selected on
  small screens or native builds).
- Dark/light styling via Tailwind 4; shared `Aib*` UI primitives live in
  `apps/web/src/core/AibComponents`.

---

## Project structure

```text
WasRef-Demo/
├── apps/
│   ├── api/                     # Hono API (Node entry + Cloudflare Worker entry)
│   │   ├── src/
│   │   │   ├── app.ts           # Routes + middleware
│   │   │   ├── index.ts         # Node dev entry (port 5555)
│   │   │   ├── slices/          # Feature routers (Auth, Com, Work, Exp, Cap, Total, …)
│   │   │   ├── db/              # Drizzle schemas, db context, demo-setup.ts
│   │   │   ├── middleware/      # Cache helpers
│   │   │   ├── telemetry/       # Optional OpenTelemetry / metrics
│   │   │   └── utils/           # JWT, auth middleware, env loader
│   │   ├── migrations/
│   │   │   ├── 0001_tables.sql        # 142 tables, indexes and ~200 triggers
│   │   │   ├── 0002_seed_data.sql     # synthetic demo data
│   │   │   └── 0003_views_triggers.sql # reporting views
│   │   └── package.json         # run scripts from apps/ (shared with web)
│   ├── web/                     # Ionic React 19 + Vite + Tailwind 4 client
│   │   └── src/
│   │       ├── core/            # AibComponents, AibIcons, routes, layouts, offline (Dexie)
│   │       ├── features/        # Feature modules mirroring the API slices
│   │       └── components/ui/   # shadcn/Radix primitives
│   ├── package.json             # Root scripts: demo:setup, dev, test, build:frontend
│   └── .env.example
├── docs/
│   ├── DEMO-GUIDE.md            # Guided tour for a new user
│   ├── ARCHITECTURE.md          # How the app is put together
│   ├── index.css.md             # Stylesheet conventions
│   ├── Sw/SwitchboardEdit.md    # Navigation editor
│   ├── Roots/IonicRoute.md      # Ionic routing wrapper
│   └── Triggers/                # Database trigger relationship diagrams
└── README.md
```

`apps/` and `apps/web/` are separate pnpm packages (no workspace file). Both must be installed.

---

## Useful commands

Run from `apps/` unless noted:

| Command | What it does |
| ------- | ------------ |
| `pnpm demo:setup` | Rebuild `api/data/local.db` from the three migrations (fresh synthetic demo data) |
| `pnpm dev` | Start API (`:5555`) and web (`:7777`) together |
| `pnpm dev:api` | API only (Node + tsx, auto-reload) |
| `pnpm dev:web` | Web only (Vite dev server on `:7777`, proxies `/api` → `:5555`) |
| `pnpm test` | API tests (Vitest) |
| `cd web && pnpm test` | Web unit tests (Vitest) |
| `pnpm build:frontend` | Production build of the web app (`web/dist`) |
| `cd web && pnpm lint` | ESLint for the web app |

Demo database overrides: `DEMO_DB_PATH` (file path) for `pnpm demo:setup`, `TURSO_URL` for the
API, `PORT` for the API port. See [`apps/.env.example`](apps/.env.example).

---

## Demo data

`pnpm demo:setup` wipes and rebuilds `apps/api/data/local.db`:

- 142 tables, ~200 triggers, 11 views
- 2 users, 30 customers, 6 suppliers, 16 products, resource/employee rows, lookups
- Sample transactions on **01/12/2026**, **10/12/2026** and **20/12/2026** (work orders, sales,
  purchases, daily & monthly expenses) — the triggers roll these up into the `Com_Main` /
  `Com_MainCash` daily summary tables shown on the **Total** pages
- Calendar rows for every day of 2026 so date navigation works everywhere

The demo is dated **December 2026**: pick that month on the date navigators (or press **Today**)
to see the seeded numbers.

---

## Tech stack

- **Web:** React 19, Ionic 9, React Router 6, Vite 7, Tailwind 4, Radix/shadcn, Zustand,
  TanStack Query, Dexie (offline cache)
- **API:** Hono 4, Zod, JWT (jsonwebtoken), Drizzle ORM schemas
- **DB:** SQLite via `@libsql/client` locally (Cloudflare D1-compatible SQL)
- **Tests:** Vitest 5

---

## Notes, limitations & security

This is a **demo snapshot** of an internal application, published for learning and showcase:

- Passwords are stored as plain text and the JWT secret is random per dev-server start —
  **never use this authentication design in production**.
- The demo runs locally on SQLite only. Cloudflare Workers/D1 deployment config and the native
  Android/iOS (`Capacitor`) projects are not part of this repository.
- Optional integrations that need external services (Google Contacts OAuth, AI assistant /
  OpenCode) are included as code but not configured for the demo.
- Some **Total** drill-down sub-sheets (sale / purchase / product detail panels) are known to be
  out of date with the latest schema in this snapshot — the dashboard, work-order, expense,
  capital, customer and product pages are the fully working paths.

## License

MIT — see [LICENSE](LICENSE).
