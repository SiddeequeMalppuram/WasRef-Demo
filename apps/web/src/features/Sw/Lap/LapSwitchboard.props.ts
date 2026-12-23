//#region web/src/features/Sw/Lap/LapSwitchboard.props.ts
/**
 * Lap (laptop/desktop) Switchboard properties — mouse/keyboard tuning.
 *
 * Compact bordered tiles in both states — the same design language as the Tab
 * shell: folded = 28px tile with the short Aib tag centred, expanded = 32px
 * tile with the full label left-aligned. Small icons and `text-sm` keep the
 * desktop density; 192px open rail and a 64px folded rail. The Tab shell keeps
 * its own values in `../Tab/TabSwitchboard.props.ts`; both implement
 * `SwitchboardSidebarProps` from `../Sw.sidebar.ts`, which also turns the
 * widths into the Ionic CSS vars.
 */
//#endregion

import type { SwitchboardSidebarProps } from '../Sw.sidebar'

export const LAP_SIDEBAR: SwitchboardSidebarProps = {
  menuId: 'switchboard-menu',
  // 192px (was 224px) still fits the longest real label ("SwitchBoard Edit") and
  // gives the content column 32px more room.
  railWidthOpen: 192,
  // 64px matches `w-16`, which NetworkStatus and the Aib* collapsed icons assume.
  railWidthFolded: 64,

  brandLabel: 'Lap',
  toggleButtonClass: 'h-9 w-9',
  toggleIconSize: 25,
  searchInputClass:
    'h-8 w-full rounded-lg border border-sidebar-accent bg-sidebar-accent/40 pl-7 pr-2 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-sky-500',

  // Expanded rows are compact 32px tiles (`min-h-8 py-0.5`, text-sm) — same
  // `switchboard-rail-tile` fill + hairline border as the folded rail, just left-aligned
  // with the full label. The fill/hover must come from the `.switchboard-rail-tile` class
  // in index.css, NOT a `bg-*` utility — Ionic's un-layered
  // `a{background-color:transparent}` beats Tailwind's layered utilities on
  // these anchors (same reason the active row uses an inline style).
  rowClass: 'switchboard-rail-tile min-h-8 py-0.5 text-sm border border-white/25',
  // Folded rows only carry an icon or a text-xs Aib label (~20px tall), so the
  // 28px tile keeps the rail dense; px-1 keeps the longest label off the border.
  rowClassFolded: 'switchboard-rail-tile min-h-7 py-0.5 px-1 border border-white/25',
  // Leaf rows keep the tile look too, indented under the parent section (pl-6).
  subRowClass: 'switchboard-rail-tile min-h-8 py-0.5 text-sm border border-white/25',
  iconSize: 15,
  // 14px icon inside the 28px folded tile keeps the border breathing room.
  iconSizeFolded: 14,
  subIconSize: 12,
  chevronButtonClass: 'p-0.5',
}
