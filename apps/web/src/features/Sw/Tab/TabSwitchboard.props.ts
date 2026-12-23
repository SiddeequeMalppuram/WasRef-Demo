//#region web/src/features/Sw/Tab/TabSwitchboard.props.ts
/**
 * Tab (tablet/mobile) Switchboard properties — touch tuning.
 *
 * Folded rows keep a 28px tile; expanded rows are compact 32px tiles
 * (`min-h-8 py-0.5`) with base-size text; the fold/unfold button stays 44px.
 *
 * The rail is intentionally narrower than Lap (168/56 vs 192/64): this shell runs
 * on the smallest screens, where the content column needs every pixel it can get.
 * DOCKED in both states — it pushes the content, never overlaps it. Folded rows
 * are centred bordered tiles; expanded rows keep the SAME tile (fill + hairline
 * border via `rowClass`), just taller and left-aligned with the full label.
 * Change the widths here only — Lap keeps its own values in
 * `../Lap/LapSwitchboard.props.ts`.
 */
//#endregion

import type { SwitchboardSidebarProps } from '../Sw.sidebar'

export const TAB_SIDEBAR: SwitchboardSidebarProps = {
  menuId: 'switchboard-menu',
  // 168px open: tile border + icon/short-word + gap + the longest top-level
  // label ("Authentication" ≈ 95px) + chevron. Long *child* labels ellipsize
  // rather than wrap ("WorkLookup…"). Raise to 176 if that becomes a problem.
  railWidthOpen: 168,
  // 56px folded is the smallest width that still centres the 40px avatar in the
  // p-2 footer (40 + 16 = 56) and fits the Aib* collapsed text ("Work", "Cust").
  railWidthFolded: 56,

  brandLabel: 'Tab',
  toggleButtonClass: 'h-11 w-11',
  toggleIconSize: 20,
  searchInputClass:
    'h-9 w-full rounded-lg border border-sidebar-accent bg-sidebar-accent/40 pl-7 pr-2 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-sky-500',

  // min-h-10 = 40px + py-1.5 → 44px effective target, matching the toolbar buttons.
  // The expanded row keeps the folded tile look: same `switchboard-rail-tile` fill and
  // hairline border as `rowClassFolded`, just left-aligned with the full label.
  // Height trimmed to 32px (`min-h-8 py-0.5`) so the expanded rail reads as a
  // denser column of the same tiles, closer to the 28px folded ones.
  rowClass: 'switchboard-rail-tile min-h-8 py-0.5 text-base border border-white/25',
  // Folded rows only carry an icon or a text-xs Aib label (~20px tall), so the 44px
  // touch target just turned into dead space between rows. 28px keeps the rows
  // tappable while removing most of that gap.
  // bg-sidebar-accent (#1F2937) is the tile fill: it separates the rows from the
  // darker #111827 rail. It must come from the `.switchboard-rail-tile` class in index.css,
  // NOT a `bg-*` utility — Ionic's un-layered `a{background-color:transparent}`
  // beats Tailwind's layered utilities on these anchors (same reason the active
  // row uses an inline style). The hover fill comes with that class too.
  // The hairline border lives here (not on the label) so icon rows and Aib label
  // rows share one identical box, and px-1 keeps the longest label ("BProd") off
  // the border.
  rowClassFolded: 'switchboard-rail-tile min-h-7 py-0.5 px-1 border border-white/25',
  // Leaf rows keep the tile look too, indented under the parent section (pl-6),
  // at the same compact 32px height as the expanded top-level rows.
  subRowClass: 'switchboard-rail-tile min-h-8 py-0.5 text-base border border-white/25',
  iconSize: 18,
  // 16px icon inside the 24px folded tile — an 18px glyph crowded the border.
  iconSizeFolded: 17,
  subIconSize: 17,
  // p-1 keeps the 12px chevron inside the 24px content box of the 32px rows.
  chevronButtonClass: 'p-1',
}
