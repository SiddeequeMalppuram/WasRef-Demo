//#region web/src/core/hooks/useIsTab.ts
/**
 * useIsTab — single source of truth for the "Tab" (phone/mobile) layout mode.
 *
 * Returns true when the app should use the mobile render path:
 *   - inside a Capacitor native shell (Android/iOS always use the phone shell:
 *     overlay drawer + mobile card lists, never the docked desktop rail), or
 *   - when the CSS viewport is narrower than `lg` (1024px) on the web.
 *
 * The decision lives in JS because the sidebar, top bar, and several pages
 * branch on it. Keep the web breakpoint aligned with AppLayout's split-pane
 * condition so the top bar and docked rail never disagree about the layout.
 */
//#endregion

import { useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'

const WEB_MOBILE_QUERY = '(max-width: 1023px)'

// Keep in sync with AppLayout's IonSplitPane `when` — a mismatch puts the drawer
// and the docked rail in different modes.
export const WEB_SPLIT_WHEN = '(min-width: 1024px)'

export function useIsTab(): boolean {
  const [isNarrow, setIsNarrow] = useState<boolean>(
    () => (typeof window !== 'undefined' ? window.matchMedia(WEB_MOBILE_QUERY).matches : false)
  )

  useEffect(() => {
    const mql = window.matchMedia(WEB_MOBILE_QUERY)
    const onChange = (e: MediaQueryListEvent) => setIsNarrow(e.matches)
    setIsNarrow(mql.matches)
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [])

  // Native builds always use the phone shell, even on an 800px tablet — the
  // docked rail (224px) leaves too little room for the tables.
  return Capacitor.isNativePlatform() || isNarrow
}
