//#region web/src/features/Sw/Tab/TabSwitchboard.utils.ts
/**
 * Href helpers for the tablet/mobile Switchboard nav links.
 * Shared by the touch-sized Tab nav rows.
 */
//#endregion

// Href helpers — a "real" href is non-empty and not a placeholder ('#', '', '/').
// Full URLs (scheme://) and fragment/placeholder values are never treated as routes.
export const isRealHref = (h: string | null | undefined): boolean =>
  !!h && !['', '#', '/'].includes(h) && !/^[a-z][a-z0-9+.-]*:/i.test(h)

// Resolve a stored href to a routable path: prefix a missing '/', fall back to '#'
export const normalizeHref = (h: string | null | undefined): string =>
  isRealHref(h) ? (h!.startsWith('/') ? h! : `/${h}`) : '#'
