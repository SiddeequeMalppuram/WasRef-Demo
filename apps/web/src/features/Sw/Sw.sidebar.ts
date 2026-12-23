/**
 * Shared contract for the two Switchboard shells.
 *
 * Every Lap/Tab difference (rail width, row density, touch-target sizes, icon
 * sizes, brand label) lives in a per-shell props file:
 *
 *   Lap/LapSwitchboard.props.ts  → LAP_SIDEBAR  (mouse/keyboard, compact rows)
 *   Tab/TabSwitchboard.props.ts  → TAB_SIDEBAR  (touch, ≥44px rows)
 *
 * This module only holds the interface those files implement plus `emitRailCss()`,
 * which turns the geometry into the Ionic CSS custom properties the `ion-menu`
 * host and its shadow `::part(container)` need. The widths cannot be Tailwind
 * classes: Ionic sizes the menu from `--width` / `--side-width`, and the split-pane
 * host must match the inner panel or a dead gap appears between them.
 */
//#region web/src/features/Sw/Sw.sidebar.ts
//#endregion

/**
 * Geometry + density properties for one Switchboard shell.
 * Widths are plain pixel numbers so `emitRailCss()` can compute the `min(px, vw)`
 * form without string parsing; everything else is a ready-to-use class or size.
 */
export interface SwitchboardSidebarProps {
  /** Ionic menu id — open/close/toggle calls resolve against this */
  menuId: string
  /** Rail width when the sidebar is open, in CSS px */
  railWidthOpen: number
  /** Rail width when folded to icons only, in CSS px */
  railWidthFolded: number
  /** Label shown next to the brand icon in the header */
  brandLabel: string
  /** Fold/unfold button sizing (desktop is compact, touch stays ≥44px) */
  toggleButtonClass: string
  /** Chevron size inside the fold/unfold button */
  toggleIconSize: number
  /** Full class list for the menu search input */
  searchInputClass: string
  /** Row class list for a top-level nav row */
  rowClass: string
  /**
   * Row class list for a top-level nav row while the rail is folded.
   * Folded rows only show an icon or a compact Aib label chip, so they can be
   * denser than the open rows; omit to reuse `rowClass` when folded.
   */
  rowClassFolded?: string
  /** Row class list for a leaf (sub-item) nav row */
  subRowClass: string
  /** Lucide icon size for a top-level row */
  iconSize: number
  /**
   * Lucide icon size for a top-level row while the rail is folded.
   * Folded rows are shorter than open ones, so the icon steps down with them;
   * omit to reuse `iconSize` when folded.
   */
  iconSizeFolded?: number
  /** Lucide icon size for a leaf row */
  subIconSize: number
  /** Hit-target class for the expand/collapse chevron inside a parent row */
  chevronButtonClass: string
}

/**
 * Builds the `<style>` payload that applies a shell's rail geometry.
 *
 * Emitted inside the shell component (not `index.css`) so the numbers live in the
 * per-shell props file and `Lap`/`Tab` can diverge without touching global CSS.
 * `::part(container)` still needs `!important` — Ionic sets the shadow container
 * width from `--width`, and the split-pane fallback overrides it otherwise.
 *
 * @param props - Shell properties providing `menuId` and both rail widths
 * @returns A CSS string to render inside a `<style>` element
 */
export function emitRailCss(props: SwitchboardSidebarProps): string {
  const { menuId, railWidthOpen, railWidthFolded } = props
  const open = `min(${railWidthOpen}px, 86vw)`
  const folded = `${railWidthFolded}px`
  return `
ion-menu#${menuId} {
  --width: ${open};
  /* Pinning the side vars to the rail width removes the split-pane dead gap
     (Ionic defaults --side-width to 100% with a 270px min). */
  --side-width: ${open};
  --side-min-width: 0;
  --side-max-width: 100%;
}
ion-menu#${menuId}::part(container) {
  width: ${open} !important;
}
ion-menu#${menuId}.sw-menu-collapsed {
  --width: ${folded};
  --side-width: ${folded};
  min-width: ${folded};
  max-width: ${folded};
}
ion-menu#${menuId}.sw-menu-collapsed::part(container) {
  width: ${folded} !important;
}
`.trim()
}
