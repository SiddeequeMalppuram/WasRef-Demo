# WasRef-Demo — Guided Tour

A walkthrough for a first-time user: from a fresh clone to clicking around every module.

---

## 1. Get it running

From the repository root:

```bash
cd apps
pnpm install
cd web && pnpm install && cd ..
pnpm demo:setup     # creates apps/api/data/local.db with synthetic demo data
pnpm dev            # API on http://localhost:5555 and web on http://localhost:7777
```

Open <http://localhost:7777>.

> The first `pnpm demo:setup` run prints the counts of tables, triggers and demo rows it created.
> Re-run it any time you want a clean demo database — it deletes and rebuilds `api/data/local.db`.

## 2. Sign in

| Username | Password   | What you see |
| -------- | ---------- | ------------ |
| `admin`  | `demo1234` | The full menu (all modules, admin pages) |
| `staff`  | `demo1234` | The work menu only (limited role) |

Both accounts land on the **Dashboard**, which links to the main sections.

The **left rail** is the switchboard: groups of menu items populated from the `sw_menu-*` tables.
On narrow screens (or phone-sized browser windows) the app switches to the mobile shell with
cards and bottom sheets instead of tables.

## 3. Tour of the modules

### Work orders

- **Active Work Orders** (`/order-work-order`): open orders only. On desktop it is a table; on a
  phone-sized window it becomes cards with tap targets — tap a card to expand, tap a value
  (date, status, stage, customer, executor, helper) to change it inline, tap **Amount** for
  sub-items and **Paid** for payments.
- **Work Orders (Main)** (`/work-main-orders`): the full list including finalized orders, with
  status/stage filters and reload.
- Each order has:
  - **Sub items** — service lines with category, description, qty, rate, VAT, discount.
  - **Products** — spare parts taken from stock (updates product stock on save).
  - **Expenses** — costs for the job, paid from the cash box.
  - **Payments** — customer payments (`Cash`, `Bank Transfer`, `Card`, `Cheque`).
- Totals (`Work_Amount`, `Vat_Amount`, `Work_Paid`, …) are **computed by the database triggers**
  from the sub/expense/payment rows — you never type them directly.
- Lookups (statuses, stages, categories, descriptions) are editable from the Work lookup screens.

### Customers, suppliers and resources

- **Customers** (`/customer-edit`) — search, sort, edit. Each customer has group, mark,
  director, phones (UAE format `+971 5X XXX XXXX`), flags (Sale / Work / Parts / Bulk).
- On the mobile shell the toolbar phone button opens the **quick-call dialer**: search by name,
  city or phone, filter by group/mark, tap a phone number to call.
- **Suppliers** (`/supplier-edit`) — supplier list with contact persons.
- **Resources** (`/dashboard/resources-edit`) — staff and placeholder resources used as
  producer / director / executor / helper / cashier across the modules.

### Expenses

Open **Expenses** (`/expenses`):

- **Daily** — day-by-day expense entries (category, supplier, sub-lines, VAT, paid). The top bar
  navigates days; shortcuts: `Alt+S` save, `Alt+N` new, `Alt+W` focus sub-line, `Alt+C`
  category sheet, `Alt+F` description sheet, `Alt+D` close, `F9`.
- **Employee** — per-day staff aggregates from the employee master + salary / overtime / paid
  sub-panels.
- **Monthly / Yearly** — month or year expense masters with line items; `Alt+M` opens the
  monthly model from the daily screen.

### Capital

`/capital` groups the capital ledgers: **Asset, Expense, Deposit, Income, Credit, Debit, Stake**.
Each ledger has category lookups, a master list, sub-items and payments.

### Products

`/prod-product-edit` — product catalogue with categories, items, purchase/selling rates, stock
counters and supplier link. Values update when stock moves through work orders, sales or
purchases.

### Totals

- **Total** (`/total-year`) — hierarchy view (Year → Month → Day) over the `Com_Main` summary
  table, plus drill-down sheets per group (Work, Sales, Bulk Sale, Expenses, Capital, Purchase,
  Product, …).
- **Total Cash** (`/total-cash`) — the cash-based view over `Com_MainCash`.

The demo transactions are dated **01/12/2026**, **10/12/2026** and **20/12/2026**; navigate to
December 2026 to see them. Calendar rows exist for the whole of 2026, so any date in 2026 can be
selected.

### Quotation

`/quotation` — build quotations with items, statuses (Draft → Sent → Accepted/Rejected/Expired)
and a print view. Company header comes from `Quotation_Settings`.

### Chat & assistant (optional)

The **Chat** slice (staff messaging with 1:1 WebRTC audio calls) and the **Bot / Opencode**
assistant slices are included in the code. Chat works between two signed-in users (for example
`admin` in a normal window and `staff` in a private window). The AI assistant requires an
external model/service configuration and is not wired for the demo.

## 4. Where the demo data lives

`pnpm demo:setup` applies:

| File | Contents |
| ---- | -------- |
| `apps/api/migrations/0001_tables.sql` | Tables, indexes and ~200 triggers |
| `apps/api/migrations/0002_seed_data.sql` | Demo users, lookups, resources, 30 customers, 6 suppliers, 16 products, sample transactions |
| `apps/api/migrations/0003_views_triggers.sql` | Reporting views |

The resulting SQLite file is `apps/api/data/local.db` (git-ignored).

## 5. Resetting the demo

```bash
cd apps
pnpm demo:setup   # wipe + rebuild the demo database
```

Stop and restart `pnpm dev` if it was running while you reset the database.

## 6. Troubleshooting

| Symptom | Fix |
| ------- | --- |
| `pnpm: command not found` | Install pnpm 10: `npm i -g pnpm` |
| Web page loads but data is empty / errors | Make sure `pnpm demo:setup` was run and the API (`pnpm dev:api`) is running on port 5555 |
| `EADDRINUSE` on 5555 or 7777 | Another process uses the port — stop it, or set `PORT` in `apps/.env` and update `apps/web/vite.config.ts` proxy target |
| Signed out after restarting the API | The dev JWT secret is random per start unless you set `JWT_SECRET` in `apps/.env` — sign in again |
| Windows: firewall prompt | Allow Node.js on private networks for `localhost` access |

Next: see [ARCHITECTURE.md](ARCHITECTURE.md) for how the app is built.
