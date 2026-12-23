# WasRef Web UI Defaults — canonical format reference

Single source of truth for every default format (height, width, padding, margin, radius, font
size, colors, states) the WasRef web app renders: fields, labels, cards, chips, tiles,
comboboxes, buttons, sheets, badges, icon buttons, phone tiles, grids.

**Read this file BEFORE creating or restyling any control in `apps/web`.** The reference
implementation is the **Work Orders Tab surface** (`TabWorkOrder*` + its sub-forms). The Exp Tab
surface (`features/Exp/TabExp/`) follows the same ladder — see the TabExp sections below.

Behavioral rules (what a control saves, auto-save, payload rounding, lookup defaults, etc.) live
in the root `AGENTS.md`, the feature `AGENTS.md` files, and the Hermes skills
(`wasref-web-feature`, `wasref-exp-daily-sheet`, `wasref-web-ui-fix`). This file covers formats
and class strings only.

---

## Source of truth (reference implementations)

| Value set | File (relative to `apps/web/src/`) |
|---|---|
| Full-screen form (fields, labels, actions) | `features/Work/WorkOrder/Tab/TabWorkOrderAddSheet.tsx` + `TabWorkOrderEdit/TabWorkOrderEditSheet.tsx` |
| Card, chips, tiles, meta rows, phones | `features/Work/WorkOrder/Tab/TabWorkOrderCard.tsx` |
| Filters, sticky header, footer buttons | `features/Work/WorkOrder/Tab/TabWorkOrderList.tsx` |
| Bottom picker sheet + tone table | `features/Work/WorkOrder/Tab/TabWorkOrderPickSheet.tsx` |
| Tinted sub-form (inputs, read-only tiles, sub cards) | `features/Work/WorkOrder/Tab/TabWorkOrderEdit/TabWorkOrderWSubContent.tsx` (emerald), `TabWorkOrderPaymentContent.tsx` (violet), `TabWorkOrderWorkExpSheet.tsx` (blue) |
| Lookup editor sheet | `features/Work/WorkOrder/Tab/TabWorkOrderStatusSheet.tsx` / `TabWorkOrderStageSheet.tsx` |
| Due date & time sheet | `features/Work/WorkOrder/Tab/TabWorkOrderDateSheet.tsx` |
| TabExp bottom-sheet field primitives | `features/Exp/TabExp/shared/TabExpField.tsx` (+ `shared/utils.ts`) |
| TabExp Daily master + sub items | `features/Exp/TabExp/TabExpDaily/TabExpDailyForm.tsx` + `TabExpDailyFormSub.tsx` |
| Combobox defaults | `core/AibComponents/AibCombobox.tsx` + `AibTabCombo.tsx` |
| Aib primitives | `core/AibComponents/AibButton.tsx`, `AibInput.tsx`, `AibSelect.tsx`, `Aiblabel.tsx`, `AibCard.tsx` |
| shadcn/Ionic base | `components/ui/{button,input,card,select,sheet}.tsx` |
| Theme tokens + helper classes | `index.css` |

---

## Rule 0 — the height ladder decides, then copy the string

Pick the context first; each context owns one height. Never mix ladders in one surface.

| Context | Height | Text | Radius |
|---|---|---|---|
| Compact Ionic input (lookup editors, dense filters) | `h-8 min-h-0` + `ionic-input-compact` | `text-sm` | native |
| Filter row / sub-form field / AibSelect trigger / default `<Input>` | `h-9` | `text-sm` (tinted sub-form: `text-base`) | `rounded-lg` filter, `rounded-md` sub-form/select |
| TabExp bottom-sheet fields (`TabExpField` primitives) | `h-9` (36px) | `text-base` | `rounded-md` |
| Full-screen form field (Add/Edit Work Order rows) | `h-11` (44px touch) | `text-sm` | `rounded-sm` |
| Primary action buttons (full mobile sheets) | `h-12` | `text-base` | `rounded-lg`/`rounded-md`/`rounded-xl` footer |
| Sub-item form action buttons (TabExp sheets, `TabWorkOrderSubAmount`) | `h-11` (44px touch minimum) | `text-base` | `rounded-lg`/`rounded-md` |
| Touch rows (picker options, card tap zones) | `min-h-[44px]` / `min-h-11` | `text-base` | `rounded-lg` |
| Financial tiles | `min-h-11.5` | caption `text-[10px]`, value `text-[13px]`–`text-[14px]` | square (grid) |
| Small icon buttons | `min-h-7 min-w-7` / `h-6 w-6` / `h-7 w-7` | icon `h-4 w-4` (h-3 call icons, h-3.5 SM ghosts, h-5 in 44px rows) | `rounded-full` |
| AibTabCombo (Tab combobox) | input `min-h-11`, option `min-h-11` | `text-base` (16px so the browser does not zoom on focus) | inherited |

Text ladder: `text-[10px]` uppercase bold captions → `text-[11px]` filter labels/summary rows →
`text-xs` badges → `text-[13px]` card body → `text-sm` compact inputs/table text → `text-base`
mobile buttons/option rows → `text-lg` sheet + page titles.

---

## Shared field primitives own the height — edit them once, combos do not follow

A form family with its own field file sets the control height there; change the base class in
that file, never per form:

- **TabExp bottom sheets** (`features/Exp/TabExp/shared/TabExpField.tsx`) — `TabInput`,
  `TabNumberInput`, `TabSelect` share the field height (`h-9` = 36px; action buttons `h-11` =
  44px; `TabCheckbox` row `min-h-9`). Every TabExp sheet and sub-form follows from those lines.
  All three merge their optional `className` through `cn()` (tailwind-merge), so a call site can
  pass `px-0.5` / `px-1` and it reliably beats the primitive's `px-3`. `TabSection` concatenates
  its `className` as plain strings (no `cn`) — see the merge-card note below.
- **Combos do not follow the input primitive.** On Tab, `AibTabCombo` prepends
  `TAB_INPUT_CLASS = "min-h-11 text-base"` (44px) — shared with the Work Order Tab combos, so
  never edit it for one Exp form; pass `inputClassName="min-h-9 py-1"` instead. `min-h-9` alone
  still renders 40px because the AibCombobox trigger base has `py-2` + `text-base` line-height
  (24 + 16 = 40); the `py-1` is what lands it on 36px (twMerge drops the global
  `min-h-11`/`py-2`).
- **`AibComboSupplier`** (and the other `AibCombo*` in `AibCombobox.tsx`) draws its trigger input
  with a fixed `h-8` (32px); the caller's `className` goes on the wrapper, not the trigger, so its
  height cannot be changed from a form without editing the component.
- **Work-order sub-item form (`TabWorkOrderSubAmount.tsx`)** — classes are local constants, not a
  shared primitive file: `numericInputClass` `h-9` (Rate | Qty | Amount | VAT % | Disc), Category
  + Description `AibTabCombo` `inputClassName="h-auto min-h-9 py-1 text-sm ..."` (same `py-1`
  trick), Cancel / Save Sub Item / Add Sub Item `h-11` (44px). Sibling
  `TabWorkOrderSub/TabWorkOrderSubPaid.tsx` uses the same ladder (fields `h-9`, Cancel / Save
  Payment / Add Payment `h-11`). The other tinted sub-forms (`TabWorkOrderWSubContent.tsx`,
  `TabWorkOrderWorkExpSheet.tsx`) still carry `min-h-12` combos and `h-12` action buttons — the
  sizes deliberately differ per surface until the user asks to align them; do not "normalise" one
  to match the other.
- **Narrow rows of numbers (`TabExpDailyForm` Line-2)** — 5-across `Vat|Disc|Net|Paid|Balance`
  needs inline `style={{ display: 'grid', gridTemplateColumns: '0.8fr 0.8fr 1.2fr 1.2fr 1.1fr' }}`
  (Tailwind `grid-cols-5` is uniform and clips 6-char amounts at ~500px) plus `className="px-0.5"`
  on each `TabNumberInput`. Verify with `scrollWidth <= clientWidth` per input in the probe using
  the largest real values — a screenshot misses the clipped last digit because the input scrolls
  internally.
- **Colored sheet bands (fields pinned under a tinted header)** — `SheetContent` carries the tint
  (`bg-blue-400` / `bg-cyan-800`) + `[&>button]:text-white` for the shadcn close X, `gap-0 px-0`
  so header and field block touch. On a dark band: title `text-white`, labels
  `[&_label]:text-white` on the block wrapper, and the transparent Done button gets `bg-white`
  (its `border-gray-300` button otherwise inherits dark text onto the tint); hint captions switch
  to `text-cyan-100`.
- **Prove heights in the probe** with `getBoundingClientRect().height` per field: TabExp
  inputs/selects **36px**, Category combo **36px**, Supplier combo **32px**, action buttons
  **44px**, folded sub row **30px** — not by eyeballing the screenshot. "check hights" on a TabExp
  sheet = mount `TabExpDailyForm` + `TabExpDailyFormSub` in `ui-probe.html` (see Verify section),
  click Add Sub Item or a row, measure every label's parent control; the ladder above is the pass
  condition.

---

## Tone map

Domain color: `border-X-200 bg-X-50(/40) text-X-700`, `active:bg-X-100`; solid action
`bg-X-600 text-white active:bg-X-700 hover:bg-X-700`.

| Domain | Color |
|---|---|
| Sub items / work subs / Phone 1 / Paid tile | emerald |
| Payments / Stage | violet |
| Work Exp inputs / Amount tile | blue |
| Work Exp tile / Due | amber |
| Phone 2 | sky |
| Credit / Balance unpaid | rose (settled: emerald) |
| Status | sky |
| Date / Director chips, Due sheet | indigo / slate |
| Add Order footer | indigo→blue gradient |
| Save (order form / sub form / date sheet) | blue-600 / emerald-600 / indigo-600 |
| Exp Daily panel chrome (header bar, chips, spinner, selected ring) | sky |
| Exp Monthly panel chrome | emerald |
| Exp Yearly panel chrome | amber |
| Exp Employee panel + Paid/OverTime/Salary sub-panels | violet |

Unpaid-balance semantics are global: every credit/balance value renders `text-rose-600` when > 0
and `text-emerald-600` when settled — tiles, record cards, category summaries, group cards alike;
never `text-red-600` / `text-green-600`.

Alpha tints (`bg-X-500/15`, `bg-muted/40`) are a defect on any mobile surface — the old-WebView
palette is pinned as opaque hex, so replace them with the tone's `bg-X-50` (+ `border-b
border-X-100` where the tint was a header bar).

---

## Theme tokens (index.css @theme — cite these, don't hardcode)

- Font: `Inter Variable` (`--font-sans`), base `line-height 1.5`
- Background `#F8FAFC`, card `#FFFFFF`, border/input `#E5E7EB`, foreground `#1F2937`, muted-foreground `#6B7280`
- Primary `#7C8CF8` (hover `#6366F1`), destructive `#EF4444`, success `#22C55E`, warning `#F59E0B`
- `--radius: 0.75rem`; chips use `var(--radius-md)`; sidebar `#082a78` + accent `#2A63E0`
- Mobile palette tints are pinned as hex in `@theme` for old WebViews (`violet-50`, `sky-50`,
  `amber-50`, `emerald-50`, `rose-*`, `mist-300`…). Use those names only.

---

## Numbers, dates, and data defaults

- Display: every numeric column/tile uses `formatDecimal()`; numeric spans get `tabular-nums`.
- Editable fields: format at the **source** (defaults `'0.00'`, loaded values `formatDecimal(x)`),
  never in the `value` prop; numeric inputs use `type="number" inputMode="decimal" step="0.01"`.
- Save payloads: round money fields to the default 2-decimal format before create/update
  (`round2()` in `features/Exp/TabExp/shared/utils.ts`).
- Dates: `formatIDDDateShortYY` (DD/MM/YY), `formatIDDDateShort`, `getDayNameFromIDD`; phone display
  always `formatPhone()` on change **and** on load.
- Form data defaults are lookup-driven, never hardcoded IDs: `resolveDefaultStageId(stages)`,
  `resolveDefaultDirectorId(user, lookupData)`, executor/helper default `10`.
- Touch affordances on tappable display values: `cursor-pointer touch-manipulation select-none` +
  `truncate min-w-0` + `title` + `aria-label`.

---

## Ionic × Tailwind constraints (non-negotiable)

1. `ion-input` `:host` forces `min-height: 44px` and `padding: 0 !important` (unlayered) — Tailwind
   `px-*/py-*/h-8` alone are dead on `<Input>`. Use `ionic-input-compact h-8 min-h-0 text-sm`.
2. Ionic's `normalize.css` (unlayered) drops `px-*/py-*/rounded-*/border/leading-*` on
   `<button>/<input>/<select>` while `bg-*/text-*/font-*` still apply. Fix with an un-layered class
   in `src/index.css` (the `work-order-chip-rounded` / `work-order-chip-padded` pattern), never
   with `!important` or specificity.
3. Write **full literal class strings** (tone tables as full literals, like `TONE_CLASS`) so
   Tailwind keeps them; conditionals select between literals.
4. The shadcn `Button` wraps `IonButton`, and Ionic applies `text-transform: uppercase` — labels
   render ALL CAPS no matter what the code says. Anywhere casing matters (panel toggles, titles,
   normal-case mobile buttons) use a plain `<button>` with the format classes instead of
   `size="sm"` IonButtons; that is also what keeps 'Add New' from reading as 'ADD NEW' next to a
   Title-Case title.

---

## Exact class strings per element

`X` = tone color from the tone map. Paths relative to `apps/web/src/`.

### Field — full-screen form (Add/Edit Work Order: date, select, text inputs)

```ts
const selectClass = 'w-full h-11 px-1 border border-gray-200 rounded-sm text-sm bg-white'
```
- Label: `<label className="block text-xs font-medium text-gray-500 mb-0.5">`
- Field cell wrapper: plain `<div>`; row grid `grid grid-cols-3 gap-1` or `grid grid-cols-2 gap-1`
- Checkbox row: wrapper `flex items-end`; label `flex items-center gap-2 h-11 px-2`; checkbox
  `w-5 h-5 accent-blue-600`; caption `text-base text-gray-700`
- Form stack: `mt-2 space-y-1` inside the sheet; actions row `flex gap-2 pt-2`

### Field — TabExp bottom sheet (TabExpField primitives)

`features/Exp/TabExp/shared/TabExpField.tsx` — every TabExp sheet and sub-form (Daily, Monthly,
Yearly, Emp) renders these; 36px controls (`h-9`), `text-base` so the browser never zooms on focus:

```ts
// input / select   'w-full h-9 px-3 border border-gray-300 rounded-md text-base bg-white disabled:bg-gray-100'
// number input     'w-full h-9 px-3 border border-gray-300 rounded-md text-base bg-white text-right tabular-nums' + NO_SPIN_CLASS, readOnly||disabled 'bg-gray-100 text-gray-500'
// label            'block text-sm font-medium text-gray-700' (+ <span className="text-red-600"> *</span> when required)
// section card     'bg-white rounded-lg border border-gray-200 shadow-sm p-2.5 space-y-2'
// checkbox row     'inline-flex items-center gap-2 min-h-9 text-base text-gray-800' + checkbox 'w-5 h-5 rounded border-gray-300'
// sheet actions    Cancel 'flex-1 h-11 px-4 border border-gray-300 rounded-md text-base text-gray-700 active:bg-gray-100 transition-colors disabled:opacity-50'
//                  Save   'flex-1 h-11 px-4 bg-blue-600 text-white rounded-md text-base font-semibold shadow-sm active:bg-blue-700 transition-colors disabled:opacity-50'
// sheet Save btn   'w-full h-11 inline-flex items-center justify-center gap-2 bg-blue-600 text-white text-base font-semibold rounded-md shadow-sm active:bg-blue-700 transition-colors disabled:opacity-50'
// sheet Done btn   'w-full h-11 inline-flex items-center justify-center gap-2 border border-gray-300 bg-white text-base font-semibold rounded-md shadow-sm active:bg-gray-100 transition-colors'
```

- `TabNumberInput`, `TabInput` and `TabSelect` all merge `className` through `cn()` → call-site
  overrides work (`px-0.5`, `px-1`, `h-8`). `TabSection` concatenates plain strings (no merge).
- Category combo inside a TabExp sheet: `AibTabCombo` + `inputClassName="min-h-9 py-1"` (lands on
  36px; `min-h-9` alone stays 40px because of the trigger's `py-2`).
- Line-2 amounts row (5-across, ~500px viewport):
  `<div className="grid gap-1" style={{ display: 'grid', gridTemplateColumns: '0.8fr 0.8fr 1.2fr 1.2fr 1.1fr' }}>`
  with `className="px-0.5"` on each `TabNumberInput` — `grid-cols-5` (uniform) clips 6-char amounts
  like `26075.00`; verify `scrollWidth <= clientWidth` per input in the probe.
- Colored top band (`TabExpDailyForm`): `SheetContent`
  `'rounded-t-lg max-h-[92vh] overflow-y-auto gap-0 px-1 pb-1 pt-1 bg-blue-400 [&>button]:text-white'`,
  `SheetHeader` `'w-full px-0 py-0'`, `SheetTitle` `'w-full truncate px-1 text-center text-base text-white'`  (text: `#ID — Supplier name`, no "Daily Expense" prefix); a dark
  band also needs `[&_label]:text-white` on the field block and `text-cyan-100` for the "Save the
  master to enable sub items." hint (`TabExpDailyFormSub`).

### List — collapsible sub-item list (`TabExpDailyFormSub`)

Reference for accordion-style sub lists. **No section title and no TOTAL header bar** — the user
removed the "Sub Items" heading and the sky TOTAL header (the master's blue Vat/Disc/Net/Paid/Balance
row already carries totals), but the list card ends with a **Total footer row** summing every row's
displayed amount (`amountSub + vAmountSub`). No currency symbol and no `ArrowDown` icons.

```ts
// merged pair: master card above        'rounded-t-lg border border-b-0 border-gray-200 bg-white p-1 shadow-sm space-y-1'
// merged sub card wrapper               '-mt-2 space-y-1 rounded-b-lg border border-t-0 border-gray-200 bg-white px-1 pb-1 pt-0.5'
// list card                             'mb-1 overflow-hidden rounded-md border border-sky-300 bg-sky-200 shadow-sm'
// total footer row (bottom of list)     'flex w-full items-center justify-between gap-2 border-t border-sky-300 bg-sky-200 pl-1 pr-1 py-1 min-h-[30px]'
//   Total label + count                 'min-w-0 pl-1 text-xs font-bold uppercase text-gray-700' with inner count span 'text-gray-500' ('· N')
//   Total sum value                     'text-xs font-bold tabular-nums text-red-500'
// row button (folded)                   'flex w-full items-center justify-between gap-2 border-t border-sky-300 bg-sky-200 pl-1 pr-1 py-1 min-h-[30px] text-left transition-colors active:bg-sky-300'
//   description                         'min-w-0 pl-1 truncate text-xs font-bold uppercase text-gray-700'
//   Rate / Qty value span               'text-xs font-semibold text-gray-600' with inner prefix 'text-sky-600' ('Rate ' / 'Qty ')
//   amount (sub total)                  'text-xs font-bold text-red-500'
//   chevron                             ChevronRight 'h-4 w-4 shrink-0 text-gray-700'
// inline edit wrapper (replaces row)    'border-t border-sky-300 bg-sky-100 p-0.5'
// inline sub form card                  'relative rounded-xl border border-sky-300 bg-sky-100 p-1 shadow-sm space-y-1'
// one-line field grid                   'grid gap-1 items-end' + style={{ gridTemplateColumns: '1.8fr 1fr 0.7fr 1.2fr' }}  (Description | Rate | Qty | Amount; full width — the pinned X overlays the card corner)
//   inline fields                       className="px-0.5" on TabSelect + all three TabNumberInputs
// close icon (both modes, top-right)    'absolute right-0.5 top-0.5 z-10 inline-flex h-5 w-5 items-center justify-center rounded bg-transparent text-gray-600 active:bg-gray-300/50 transition-colors disabled:opacity-50'   // X h-3 w-3
// Add Sub Item button (always shown)    'w-full h-11 inline-flex items-center justify-center gap-1 border border-blue-300 bg-blue-50 text-blue-600 text-base font-semibold rounded-md active:bg-blue-100 transition-colors disabled:opacity-50'
```

Rules:

- Rows start FOLDED. A folded row is a `<button>`; tapping it SWAPS that row in place for the inline
  edit form (Description | Rate | Qty | Amount) — not a form card under a
  still-visible summary button. One row open at a time; the small top-right X folds it back to its
  summary. Both modes auto-save (no Cancel / Save Sub Item buttons): existing rows PATCH on change,
  new rows POST once Description + a rate/amount value are present, then the form swaps to a fresh
  blank row for continuous entry. Other rows stay clickable so
  tapping another row moves the edit to it.
- Never `return null` for the row being edited — the list looks like it lost rows. The row being
  replaced by the form is fine; all other rows stay mounted.
- `Add Sub Item` stays visible at all times, also while the inline edit form is open.
- No title line in the inline sub form (removed "Edit Sub #n" / "New Sub Item").
- Description | Rate | Qty | Amount in one grid `1.8fr 1fr 0.7fr 1.2fr` (Qty narrowed, Amount
  widened), `gap-1`, every field `px-0.5`, card `p-1 space-y-1.5`, wrapper `p-0.5`. The user
  iterates ratios (`1fr → 0.7fr` Qty, Amount `→ 1.2fr`) — rebalance the fr ratios, not classes.
- Merging two stacked white cards across an 8px `space-y-2` gap (blue sheet shows through): upper
  card `rounded-t-lg border-b-0` (gated on `savedId !== null`; `rounded-lg` when the sub card
  renders only a text hint), lower card `-mt-2 border-t-0 rounded-b-lg` with no shadow. Replace the
  lower `TabSection` with a plain `<div>` because `TabSection` concatenates classes without `cn()`,
  so `rounded-t-none` overrides lose.
- Row height `min-h-[30px]` lowers the touch target below the 44px sheet-row minimum — use it only
  for these dense value rows inside the list, not for primary taps.
- Master lines 3-4 card (IDDate | Category | Bill No + Supplier) is tinted `bg-blue-700`:
  `border border-blue-600 bg-blue-700 p-1 shadow-sm space-y-1 [&_label]:text-white` (white labels on
  the dark blue card; inputs stay white).
- Master fields above use the same compaction: master card `p-1 space-y-1`, Line-3 grid `gap-1`,
  IDDate/Bill No/Cashier/Paid Date/VAT% `px-1` (Description cell `px-0.5` in the sub form); leave
  the Supplier combobox (`AibComboSupplier`, portal-rendered) alone.

### Field — filter row (TabWorkOrderList header)

```ts
const selectClass = 'w-full h-9 px-1.5 border border-slate-200 rounded-lg text-sm bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400'
```
- Filter label: `block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-0.5`
- Filter grid: `grid grid-cols-4 gap-1`

### Field — tinted sub-form (WSub emerald / Payment violet / WorkExp blue)

```ts
const inputClass = 'w-full h-9 px-2 border border-emerald-200 rounded-md text-base bg-emerald-50/40 text-gray-900 text-center focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-emerald-400'  // violet/blue swap the tone
const noSpinClass = `${inputClass} [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`
```
- Label: `block text-sm font-semibold text-emerald-700 text-center` (tone-colored, centered)
- Numeric `<input>`: `type="number" inputMode="decimal" step="0.01"`, centered, noSpinClass
- Field stack: `space-y-2`; 3-col rows `grid grid-cols-3 gap-1.5`
- Read-only tile: `rounded-md border border-emerald-200 bg-emerald-50 px-1 py-1` (VAmount variant
  `py-0.5`); caption `block text-[11px] font-semibold uppercase tracking-wide text-emerald-600 text-center`;
  value `block text-sm font-bold text-emerald-800 tabular-nums text-center`
- Emphasis tiles: Disc rose `border-rose-200 bg-rose-50` + `text-rose-500`/`text-rose-700`;
  Net Total solid `border-emerald-600 bg-emerald-600 shadow-sm` + caption `text-emerald-100` +
  value `text-white`

### Field — Work-order sub-item form (TabWorkOrderSubAmount, add/edit)

`features/Work/WorkOrder/Tab/TabWorkOrderSub/TabWorkOrderSubAmount.tsx` — compact 36px form
(opened by Add Sub Item or a table-row tap; both modes share `renderFormFields`):

```ts
// labels            'block text-[10px] font-semibold uppercase tracking-wide text-emerald-700 text-center'
// numeric input     'w-full h-9 px-2 border border-emerald-200 rounded-md text-sm bg-emerald-50/40 text-gray-900 text-center focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-emerald-400 [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'
// Category combo    inputClassName 'h-auto min-h-9 py-1 text-sm [&_input]:text-sm [&_input]:text-center bg-emerald-50/40 border-emerald-200'
// Description combo inputClassName 'h-auto min-h-9 py-1 text-sm [&_input]:text-sm bg-emerald-50/40 border-emerald-200'   (multiple)
// optionClassName   'px-3 py-2.5 hover:bg-emerald-100'
// Cancel            'flex-1 h-11 px-2 border border-emerald-200 rounded-lg bg-white text-base font-medium text-emerald-700 active:bg-emerald-50 transition-colors'
// Save Sub Item     'flex-1 h-11 px-2 rounded-lg bg-emerald-600 text-white text-base font-semibold shadow-sm active:bg-emerald-700 transition-colors'
// Add Sub Item      'w-full h-11 inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-500 bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-base font-semibold shadow-sm active:from-emerald-600 active:to-teal-700 transition-colors'
// Rate row          <div className="grid gap-1" style={{ display: 'grid', gridTemplateColumns: '1.4fr 0.9fr 1.4fr 0.8fr 1fr' }}>
```

- Probe-measured at 500px: Category/Description combos 36px, the five numeric inputs 36px,
  Cancel / Save Sub Item / Add Sub Item 44px.
- `min-h-9` alone leaves the combo at 40px (trigger `py-2` + 24px line-height); the `py-1` in
  `inputClassName` is what lands 36px — twMerge drops the Tab `min-h-11`/`py-2`.

#### Sibling — payment form (TabWorkOrderSubPaid, add/edit)

`features/Work/WorkOrder/Tab/TabWorkOrderSub/TabWorkOrderSubPaid.tsx` — violet tone, same compact ladder:

```ts
// field input      'w-full h-9 px-2 border border-violet-200 rounded-md text-base bg-violet-50/40 text-gray-900 text-center focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-violet-400'
// Cancel (x2)      'flex-1 h-11 px-2 border border-violet-200 rounded-lg bg-white text-base font-medium text-violet-700 active:bg-violet-50 transition-colors'
// Save Payment     'flex-1 h-11 px-2 rounded-lg bg-violet-600 text-white text-base font-semibold shadow-sm active:bg-violet-700 transition-colors'
// Add Payment btn  'w-full h-11 inline-flex items-center justify-center gap-1 rounded-lg border border-violet-500 bg-gradient-to-r from-violet-500 to-fuchsia-600 text-white text-base font-semibold shadow-sm active:from-violet-600 active:to-fuchsia-700 transition-colors'
```

- Field rows: Paid Date | Cashier (two selects), then Payment Type | Description | Paid; card tap
  zones stay `min-h-[44px]`.
- Probe-measured at 500px (add form): all five fields 36px, Cancel / Save Payment 44px.

### Field — compact Ionic input (lookup editors)

```ts
'ionic-input-compact h-8 min-h-0 w-full text-sm'   // <Input> (IonInput) only — see constraints
```

### Field — shadcn `<Input>` default (components/ui/input.tsx)

```ts
'ionic-input flex h-9 w-full rounded-md border border-border bg-white px-3 py-1 text-base shadow-sm placeholder:text-muted-foreground md:text-sm'
```
- AibSelectTrigger: `flex h-9 w-full items-center justify-between whitespace-nowrap rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background`
- AibSelectItem: `relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none`
- AibInput (enhanced wrapper): icon slots `pl-10`/`pr-10`; error `border-destructive focus-visible:ring-destructive/50`; success `border-green-500 focus-visible:ring-green-500/50`; error/helper rows `flex items-center gap-1 mt-1.5 text-sm`
- Table-cell numeric inputs: `AibInputNoSpin`/`AibInputFraction` `w-18 h-7 p-1 text-xs text-right`;
  `AibInputSpin` `w-16 h-7 text-xs text-right`

### Label — AibLabel variant defaults (Aiblabel.tsx)

- Defaults: `size="sm"` (`text-sm`), `weight="medium"`, `color="default"` (`text-muted-foreground`);
  base `font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70`;
  sizes xs/sm/default(`text-base`)/lg/xl; weights normal/medium/semibold/bold; colors
  default/primary/secondary/destructive/muted/foreground. Mobile forms usually use the plain
  `<label>` patterns above instead.

---

## Buttons

### Primary actions (all mobile sheets)

```ts
// Cancel (full-screen form)          flex-1 h-12 px-4 border border-gray-200 rounded-sm text-base text-gray-700 active:bg-gray-100 transition-colors disabled:opacity-50
// Save (full-screen form)            flex-1 h-12 px-4 bg-blue-600 text-white rounded-md text-base font-medium active:bg-blue-700 transition-colors disabled:opacity-50
// Cancel (sub form)                  flex-1 h-12 px-2 border border-emerald-200 rounded-lg bg-white text-base font-medium text-emerald-700 active:bg-emerald-50 transition-colors
// Save (sub form)                    flex-1 h-12 px-2 rounded-lg bg-emerald-600 text-white text-base font-semibold shadow-sm active:bg-emerald-700 transition-colors
// Cancel (bottom sheet, full width)  mt-3 h-12 w-full rounded-md border border-slate-300 bg-white text-base text-slate-700 transition-colors active:bg-slate-100
// Save (date sheet, tone-colored)    h-12 flex-1 rounded-md bg-indigo-600 text-base font-medium text-white transition-colors active:bg-indigo-700 disabled:opacity-50
// Action sheet primary               w-full rounded-lg bg-violet-600 px-4 py-3 text-base font-semibold text-white shadow-sm hover:bg-violet-700 active:bg-violet-800
// Action sheet cancel                w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-base font-semibold text-slate-700 shadow-sm hover:bg-slate-50 active:bg-slate-100
```

### Footer row (one line, TabWorkOrderList; row `flex items-center gap-2`)

```ts
// Side button (Expense)            shrink-0 h-12 inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-amber-300 bg-white px-2.5 text-sm font-semibold text-amber-600 shadow-md transition-colors active:bg-amber-50 disabled:opacity-50
// Side button (Add Customer)       same shape, border-emerald-300 / text-emerald-600 / active:bg-emerald-50
// Primary (Add Order, grows)       flex-1 min-w-0 h-12 inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 text-base font-semibold text-white shadow-md active:from-indigo-700 active:to-blue-700 transition-colors disabled:opacity-50
// icons                            w-4 h-4 shrink-0 (side) · w-5 h-5 shrink-0 (primary)
```

### Add form trigger (sub forms)

```ts
'w-full h-12 inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-500 bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-base font-semibold shadow-sm active:from-emerald-600 active:to-teal-700 transition-colors'   // Plus w-5 h-5
// compact variant (TabExp sheets + TabWorkOrderSubAmount): same shape with h-11 (44px)
```

### Picker option row (TabWorkOrderPickSheet; stack `mt-3 space-y-1.5`)

```ts
'flex w-full min-h-[44px] items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-base font-semibold transition-colors'
// current:  border-X-400 bg-X-600 text-white shadow-sm ring-2 ring-X-200   + <Check className="h-5 w-5 shrink-0" />
// idle:     border-slate-200 bg-white text-slate-800 active:bg-X-100 hover:bg-X-50
```
Sheet container carries the tone tint — `TONE_CLASS` full literals: sky / indigo / violet / slate,
sheet `bg-X-50`, current/idle as above.

### Aib ghost/icon library (desktop + shared)

| Component | Size | Icon |
|---|---|---|
| `AibButtonToggleW6` | `h-6 w-6` ghost icon | Chevron h-4 w-4 |
| `AibButtonCheckW7` / `XW7` / `Trash2W7` | `h-7 w-7` ghost icon | h-4 w-4 (success/primary/destructive) |
| `AibButtonCheckSM`/`XSM`/`Trash2SM`/`EditSM` | `h-6 w-6` ghost icon | h-3.5 w-3.5 (green/red/blue) |
| `AibButtonAddOutlineSM` | outline sm `h-6 text-xs` | — |
| `AibButtonSave` | lg, `bg-[#00a4e6]`, Loader2 h-4 w-4 | — |
| `AibButtonRefresh` | outline lg, RefreshCw h-4 w-4 (+animate-spin) | — |
| shadcn `Button size="icon"` | adds `.ionic-icon-button` (`--padding-*: 0; min-width: 1.5rem`) | — |

Base `Button` wraps `IonButton` — variant→fill (outline/ghost+link→clear, else solid),
destructive→`color="danger"`, size sm/lg→small/large.

### Card icon buttons (TabWorkOrderCard)

```ts
// Solid MapPin     -my-1 flex min-h-7 min-w-7 shrink-0 items-center justify-center rounded-full bg-green-600 text-white shadow-sm transition-colors hover:bg-green-700 active:bg-green-800   // MapPin h-4 w-4
// Outline MapPin   ... rounded-full border border-violet-200 bg-violet-50 text-violet-600 shadow-sm hover:bg-violet-100 active:bg-violet-200
// Edit Pencil      -my-1 flex min-h-7 min-w-7 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-indigo-600 active:bg-indigo-100   // Pencil h-5 w-5
// Call icon        flex h-6 w-6 shrink-0 items-center justify-center rounded text-white shadow-sm   // Phone h-3 w-3; disabled twin: border border-slate-200 bg-slate-100 text-slate-300
// Header Pencil    inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/60 bg-white/80 text-slate-600 shadow-sm hover:text-indigo-600 active:bg-white   // Pencil h-3.5 w-3.5
```
Every icon-only button carries `title` + `aria-label` (pair with `AibTooltip` when a hover hint
matters on desktop).

---

## Cards

### Order card root (TabWorkOrderCard)

```ts
'group relative overflow-hidden rounded-2xl border shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md' + statusTone.card
// statusTone = workStatusCardTone(statusLabel) from Work.utils.ts — very light tint by Work_Status label
//   finish/done/complete/closed → bg-green-100 border-green-300   delay/late/overdue/hold/wait → bg-red-100 border-red-300
//   attend/active/progress/ongoing/working → bg-lime-50 ...      shop/office → bg-violet-50 ...
//   site/field → bg-amber-50 ...   vehicle/deliver/van/drive → bg-orange-50 ...   schedul/book/new/pending/plan → bg-sky-50 ...
//   cancel/reject → bg-fuchsia-50 ...   fallback (custom/unknown status) → bg-white border-slate-200
// active: 'border-indigo-300 ring-2 ring-indigo-100'   idle: statusTone.border
// accent edges: left  'absolute inset-y-0 left-0 w-1 bg-linear-to-b from-indigo-500 to-violet-400'
//               bottom 'absolute inset-x-0 bottom-0 z-10 h-1.5 bg-linear-to-r from-indigo-500 via-sky-400 to-violet-400'
// header wrap 'min-h-3 min-w-0 flex-1 py-0.5 pl-0.5 pr-1 text-left'
// financial grid bg-transparent (so the status tint shows through)
```

### Sub-form card (view / edit / add; content root `mt-1 space-y-2`)

```ts
// edit + add card   'rounded-xl border border-emerald-200 bg-white p-2.5 shadow-sm space-y-2'
// view card         'rounded-xl border border-emerald-200 border-l-4 border-l-emerald-500 bg-white shadow-sm overflow-hidden'
//   tap body        'flex-1 min-w-0 text-left px-2 py-2 min-h-[44px] active:bg-gray-50 transition-colors'
//   edit strip      'shrink-0 self-stretch px-2 min-h-[44px] flex items-center justify-center text-emerald-600 active:bg-gray-50 transition-colors border-l border-gray-100'   // Pencil w-5 h-5
//   IDSub line      'flex items-center gap-2 min-w-0'  id 'text-xs font-bold text-emerald-600 shrink-0 tabular-nums'  description 'text-sm font-bold text-gray-900 truncate'
//   summary row     'mt-1 flex items-center justify-between gap-1 text-[11px] tabular-nums'  caption 'font-bold text-emerald-600' value 'font-bold text-gray-900'
```

### shadcn `<Card>` (IonCard) default

```ts
// Card           'm-0 rounded-xl border border-border bg-white text-foreground shadow-md'
// CardHeader 'p-6' · CardContent 'p-6 pt-0' · CardTitle 'font-semibold leading-none tracking-tight' · CardDescription 'text-sm text-muted-foreground' · CardFooter 'flex items-center p-6 pt-0'
// AibCardError   Card 'border-destructive-bg bg-destructive-bg' + row 'flex items-center gap-2 text-destructive' + AlertCircle h-5 w-5
// AibCardSuccess Card 'border-success-bg bg-success-bg' + Check h-5 w-5
```

---

## Chips — header chips row (uses the two un-layered helpers — required)

```ts
// row      'mb-0.5 grid grid-cols-[auto_1fr_1fr_1fr] items-stretch py-1 gap-1 border border-b-card-foreground bg-mist-300 text-[13px] leading-tight'
// chip     'work-order-chip-rounded work-order-chip-padded flex min-w-0 cursor-pointer touch-manipulation select-none items-center justify-center border border-X-200 bg-X-50 px-1 py-1 font-semibold text-X-700 transition-colors active:bg-X-100'
// tones    Date indigo · Director slate · Status sky · Stage violet; text <span className="truncate">
```
`.work-order-chip-rounded` = `border-radius: var(--radius-md)`, `.work-order-chip-padded` =
`padding: 0.25rem` — un-layered classes in `index.css` because Ionic's normalize.css drops the
Tailwind utilities on `<button>`.

---

## Tiles — financial grid (card bottom) and summary strip

```ts
// grid     'grid grid-cols-4 divide-x divide-slate-100 border-t border-slate-100 bg-white text-sm'
// tile     'flex min-h-11.5 cursor-pointer touch-manipulation select-none flex-col items-center justify-center border-t-2 border-t-X-400 px-1 py-1.5 tabular-nums transition-colors hover:bg-X-50 active:bg-X-100'
// caption  'text-[10px] font-bold uppercase tracking-wide text-X-600'
// value    'whitespace-nowrap text-[13px] font-bold text-slate-900'   (Paid/Credit: text-[14px])
// tones    Work Exp amber · Amount blue · Paid emerald · Credit rose (hasCredit) / emerald (settled)
// summary strip (TabWorkOrderSub)  'grid grid-cols-3 divide-x divide-slate-100 border-y border-slate-100 bg-white text-sm' + tile 'flex min-h-11 flex-col items-center justify-center border-t-2 border-t-X-400 px-1 py-1 tabular-nums'
```

---

## Sheets — variants

Base sheet.tsx: `fixed z-50 gap-4 bg-background p-6 shadow-lg`, bottom `inset-x-0 bottom-0 border-t`,
close X `absolute right-4 top-4` h-4 w-4.

```ts
// Full-screen borderless (Add/Edit order)  side="bottom" + 'top-0 h-full overflow-y-auto border-0 bg-gray-50 px-2 pb-2 pt-2'
//   title 'w-full text-center text-lg font-bold text-gray-900'
// Bottom picker      'rounded-t-lg max-h-[92vh] overflow-y-auto px-4 pb-6 pt-2' + tone bg (bg-sky-50/indigo-50/violet-50/slate-50)
//   title 'text-center text-base'; subtitle 'w-full truncate text-center text-sm font-medium text-slate-600'
// Lookup editor      'rounded-t-lg max-h-[92vh] overflow-y-auto bg-sky-50 px-3 pb-6 pt-2'
//   row 'flex min-h-11 items-center gap-1 rounded-lg border px-2 py-1'; count 'rounded-full bg-sky-600 px-2 py-0.5 text-xs font-bold tabular-nums text-white'
//   spinner 'h-6 w-6 animate-spin rounded-full border-4 border-sky-600 border-t-transparent'
// Date sheet         'rounded-t-lg px-4 pb-6 pt-2 bg-indigo-50'
// Action sheet       'rounded-t-lg px-4 pb-6 pt-3'  title 'text-center text-base'; body 'mt-4 space-y-3'; caption 'text-center text-sm text-slate-600'
```
The base Sheet already closes on the Android back gesture via `useAndroidBackClose` — never add a
second listener.

---

## Combobox — AibCombobox family

```ts
// Trigger (main)      'flex h-8 w-full items-center justify-between whitespace-nowrap rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm cursor-default transition-colors'
// Inner input         'flex-1 min-w-0 bg-transparent border-none outline-none text-sm'
// Option row          'relative flex cursor-pointer select-none items-center rounded-sm py-2 pl-3 pr-8 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground'
// Create row          'py-2 pl-3 pr-8 ... hover:bg-green-50 text-green-700 font-medium border-t'
// IDD variant         trigger 'h-7 px-2 py-0.5 text-xs', option 'py-1.5 text-xs'
// AibTabCombo adds    input 'min-h-11 text-base', option 'min-h-11 py-2.5 text-base' (Tab only; desktop unchanged)
// Tinted combo (WSubContent / WorkExpSheet, 48px) inputClassName 'h-auto min-h-12 py-1 text-sm [&_input]:text-sm [&_input]:text-center bg-emerald-50/40 border-emerald-200', optionClassName 'px-3 py-2.5 hover:bg-emerald-100'
// Compact variant (TabWorkOrderSubAmount, 36px) inputClassName 'h-auto min-h-9 py-1 text-sm ...' — see the TabWorkOrderSubAmount section
```
Dropdowns are portal-based and viewport-aware (flip above, capped maxHeight) — never position them
by hand. Mobile forms: use `AibTabCombo` with `openOnFocus={false}` (so the Android Cut/Copy
toolbar never covers the form) and `createOnEnter` on create-on-type category fields.

---

## Badge — ids, counts, categories

```ts
// Work order ID   'shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[13px] font-bold tabular-nums text-slate-600 ring-1 ring-slate-200'
// Count badge     'rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold tabular-nums text-indigo-700'
// IDSub badge     'inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold text-emerald-700'
// Lookup count    'rounded-full bg-sky-600 px-2 py-0.5 text-xs font-bold tabular-nums text-white'
// Category        <Badge variant="outline" className="text-xs font-bold shrink-0 truncate max-w-[40%] border-emerald-200 bg-emerald-100 text-emerald-700">
// Customer label  'min-w-0 cursor-pointer truncate touch-manipulation select-none text-[13px] font-semibold text-slate-900'
```

---

## Phone tile (contact row)

```ts
// grid   'grid grid-cols-2 gap-1 px-2 pb-1.5 text-[12px] leading-tight tabular-nums'
// tile   'flex min-h-7.5 min-w-0 items-center gap-0.5 rounded-md border pl-0.5 pr-1.5 font-semibold' + tone 'border-emerald-200 bg-emerald-50 text-emerald-700' (P1) / 'border-sky-200 bg-sky-50 text-sky-700' (P2)
// number '<span className="phone-number-tail min-w-0 flex-1"><span dir="ltr">{phone}</span></span>'  — value from formatPhone(); only the call icon dials (tel:)
```

---

## Sticky header / page title / empty state

```ts
// header   'sticky top-0 z-20 -mx-1 border-b border-slate-200 bg-slate-50/95 px-1 pb-1.5 pt-1 space-y-1.5 backdrop-blur'
// title    'text-lg font-bold tracking-tight text-slate-900'
// empty    'text-center py-12 text-gray-500' + 'text-base font-medium' + 'text-sm mt-2'
// sheet empty   'rounded-lg border border-slate-200 bg-white px-3 py-6 text-center text-sm text-slate-500'
// shell    'flex flex-col gap-2 work-orders-shell work-orders-shell-bleed' · card list 'flex-1 min-h-0 overflow-y-auto scrollbar-thin space-y-1.5'
// card grid row  'grid min-w-0 flex-1 grid-cols-[auto_auto_1fr_1fr] items-start gap-3 text-center font-semibold'
// meta heading   'text-[10px] font-bold uppercase leading-none tracking-wide text-X-500' · value 'min-w-0 truncate text-X-700'
```

---

## Panel headers — bars & toggle rows (Tab panels; measured from the Exp Emp panel)

```ts
// Tone bar (Daily sky / Monthly emerald / Yearly amber / Employee violet)
'bg-X-50 border-b border-X-100 px-1 py-1'
// Two-row header (3+ buttons — never share one absolute row with the title on mobile):
//   title row       'text-center text-base font-semibold text-slate-900'
//   toggle row      'flex items-center gap-1'
//   toggle (open)   'flex-1 inline-flex h-9 items-center justify-center rounded-md border border-X-600 bg-X-600 text-white shadow-sm active:bg-X-700 transition-colors'
//   toggle (closed) 'flex-1 inline-flex h-9 items-center justify-center rounded-md border border-X-300 bg-white text-X-700 shadow-sm active:bg-X-50 transition-colors'
//   + aria-pressed={open} · normal-case labels (plain <button> — IonButton would uppercase)
// Single-button sub-header (Add New + centered title):
//   row    'relative flex items-center gap-2 px-1 py-1'
//   button 'inline-flex h-9 items-center gap-1 rounded-md border border-X-300 bg-white px-2.5 text-sm font-semibold text-X-700 shadow-sm active:bg-X-50 transition-colors'   // <Plus className="w-4 h-4" /> Add New
//   title  'absolute left-1/2 -translate-x-1/2 text-base font-semibold text-slate-900'
// Desktop (Lap) header variant stays as-is — no collision at desktop width; gate the two-row
// header behind isTab.
```

---

## index.css helpers (use as-is, never re-derive)

| Class | Effect |
|---|---|
| `ionic-input-compact` | triple-class `ion-input.ionic-input.ionic-input-compact`: `--padding-*: 0/.25rem`, `min-height: 2rem` — the only way to shrink IonInput below 44px |
| `ionic-input` | standard IonInput padding `.25rem` all sides |
| `ionic-icon-button` | `--padding-start/end: 0; min-width: 1.5rem` for icon-only IonButton |
| `dialer-filter-select` / `customer-group-select` | un-layered native select: `height 2rem`, `padding 0 .25rem`, `1px var(--color-input)`, `var(--radius-md)` |
| `phone-number-tail` | RTL ellipsis keeping trailing digits visible (wrap in `dir="ltr"`) |
| `work-order-chip-rounded` / `-padded` | un-layered radius/padding restoring what Ionic normalize strips from `<button>` |
| `switchboard-rail-tile` | sidebar tile fill `var(--color-sidebar-accent)` |
| `safe-area-top/-bottom/-horizontal` | env(safe-area-inset-*) padding |
| `work-orders-shell(-bleed)` | `height: calc(100dvh - 5.5rem/4.5rem)` shell heights |
| `scrollbar-thin` | 8px scrollbar, gray-400 thumb |

---

## Procedure — creating or restyling a control

1. Fingerprint the context: full-screen form (`h-11` fields) vs bottom sheet (`h-12` buttons) vs
   filter row (`h-9`) vs tinted sub-form (`h-9` `text-base`, tone bg) vs compact lookup editor
   (`h-8` compact).
2. Find the matching element in this file, copy the exact class string, take the tone from the map,
   and swap only the color family.
3. Keep the 44px touch minimum on every mobile tap target; keep `disabled:opacity-50` +
   `transition-colors` + an `active:bg-*` on every touch button.
4. Add the inline JSX comments per the root `AGENTS.md` convention (`{/* Button for Cancel */}`,
   `{/* Card for  … */}`, `{/* Label for  … */}`, etc.).
5. Verify:
   - ESLint on touched files: `cd apps/web && npx eslint <files>`
   - Typecheck only what you touched:
     `npx tsc -p tsconfig.app.json --noEmit 2>&1 | grep -i <FileName>` (the repo has pre-existing
     errors — never chase them)
   - Visual/geometry claims: mount a throwaway probe page in the Vite dev server (`ui-probe.html`
     + `src/__probe__/ui-probe.tsx`, recipe in the `wasref-web-ui-fix` skill), measure
     `getBoundingClientRect().height` / `scrollWidth <= clientWidth`, then delete the probe files
     and confirm `git status --short` shows only intended files.

### Sweeping a surface family to the defaults

1. Audit first: `python ../../scripts/format-audit.py apps/web/src/features/<Area>` (from repo
   root: `python scripts/format-audit.py apps/web/src/features/<Area>`). It prints deviation counts
   per file (alpha tints, sub-44px header buttons, square spinners, raw-red errors, unstyled tags,
   bare summary spans, red/green status colors). Fix by pattern and re-run until clean.
2. One surface at a time in a fixed order — header bar → record cards → summary rows → sheets →
   buttons → error/spinner states — so twins stay comparable.
3. Twins get the same patch: transform the applied old/new replacement pairs with the twin's
   identifier + tone mapping on BOTH sides, require every mapped `old_string` to occur exactly
   once, then re-check semantic colors — settled balance stays emerald even in an amber-toned
   panel.
4. Shared components serving several domains take a `tone` prop backed by a full-literal
   `TONE_CLASS` record (see `TabExpCategoryCardList`); each caller passes its domain tone.
5. Scope: these rules govern Tab (mobile) surfaces. Lap/desktop table chrome legitimately keeps
   alpha tints (`bg-muted/60` sticky headers) and its own density — don't sweep it.

### Verify heights with the probe (TabExp sheet example)

Mount `<TabExpDailyForm isOpen … />` and `<TabExpDailyFormSub savedId=1 subs=[…] … />`, click
**Add Sub Item** or a row, then measure each field through its label's parent (`labelEl.parentElement`
→ first sized sibling child) and each button:

```js
labelEl.parentElement.querySelector('select,input')?.getBoundingClientRect().height
```

Pass conditions (probe-measured): TabExp inputs/selects **36px**, Category combo **36px**,
Supplier combo **32px** (fixed in `AibComboSupplier`), action buttons **44px**, folded sub row
**30px**. Also assert every numeric input `scrollWidth <= clientWidth + 1` using the largest real
values, never by eyeballing the screenshot.

---

## Pitfalls

- **Don't mix ladders**: an h-9 input in the full-screen form or an h-11 filter breaks the row
  rhythm — height is decided by the surface, not the field.
- **Chips without the helper classes** render square and tight (Ionic normalize strips the
  utilities) — keep `work-order-chip-rounded work-order-chip-padded`.
- **Compact Ionic inputs without the triple class** stay 44px tall; `h-8` alone does nothing.
- **Truncation needs both halves**: `min-w-0` on the flex/grid child + `truncate` on the text.
- **Tone drift**: payments violet, sub items emerald, work exp blue/amber — the tone identifies the
  domain; don't recolor a sub-form to match an adjacent one.
- **Tabular data without `tabular-nums`** jitters as values update — every amount column gets it.
- The same sheet often exists as twins (Add/Edit share one form; Lap has its own sheets) — patch
  both sides when changing shared formatting.
- **Never combine an absolutely-centered title with a button group in one mobile bar** — under
  ~420px the toggles overflow their row and the centered title lands between them, reading as a
  button (the Emp-panel 'Employee Expense' defect). With 3+ buttons use the two-row header (title
  row + full-width toggle row, class strings above); a single Add New plus a centered title still
  fits one row.
- **Keep the desktop header variant untouched when the defect is mobile-only** — gate the two-row
  header behind `isTab`; the wide desktop bar has no collision and its density is fine.
- **`clarify` times out unanswered on this user's terse visual follow-ups** — act on the crop's
  role instead of blocking when the intent is readable.
- **The user hand-edits files between turns** — re-read the exact current line before patching and
  keep their class values (e.g. `pl-1 pr-1`); if `patch` answers with a block-anchor warning,
  recover their values from the `-` lines of the diff and re-apply them.
- **A call-site Tailwind override only sticks if the primitive merges `className` with `cn()`.**
  `TabInput` / `TabSelect` / `TabNumberInput` were patched to merge via `cn` — the call site passes
  `px-0.5`/`px-1` only. `TabSection` still concatenates strings; replace it with a plain `<div>`
  when its rounding/border classes must change.
