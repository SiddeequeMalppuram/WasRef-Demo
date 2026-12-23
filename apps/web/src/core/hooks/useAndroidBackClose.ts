//#region web/src/core/hooks/useAndroidBackClose.ts
/**
 * useAndroidBackClose — let the Android back gesture dismiss an overlay.
 *
 * Radix dialogs only listen for the Escape key, so a native back press used to
 * fall through to AppLayout and either pop the router history (leaving the page
 * under an open sheet) or — worse — `exitApp()` when there was no history.
 * Every `Sheet` now registers here while it is open, so back closes the sheet.
 *
 * Nesting is handled by the LIFO registry in `core/lib/backButton.ts`: the sheet
 * opened last closes first.
 *
 * Hierarchy:
 *   Input
 *     └─ (active, onClose)  → register while `active`, unregister on close/unmount
 *   Behaviour
 *     └─ native only        → web keeps the browser's own back navigation
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useEffect, useRef } from 'react'
import { Capacitor } from '@capacitor/core'

import { pushBackHandler } from '../lib/backButton'

// -------------------------------------------------------------------------------
// -- useAndroidBackClose ---------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Register `onClose` as the back-gesture handler while `active` is true.
 * @param active  The overlay is open.
 * @param onClose What back should do (normally "close this overlay").
 */
export function useAndroidBackClose(active: boolean, onClose: () => void): void {
  // Keep the latest callback without re-registering (and re-ordering the stack)
  // on every render — the stack order must follow open/close, not renders.
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    if (!active || !Capacitor.isNativePlatform()) return
    return pushBackHandler(() => closeRef.current())
  }, [active])
}
