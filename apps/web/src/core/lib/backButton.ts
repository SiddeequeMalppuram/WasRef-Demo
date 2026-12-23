//#region web/src/core/lib/backButton.ts
/**
 * backButton — LIFO registry of "close me first" handlers for Android's back gesture.
 *
 * Why this exists:
 *   Capacitor fires the `backButton` event on a single native chord, and **every**
 *   registered listener runs — a listener cannot "consume" the event. So the app
 *   registers exactly one listener (AppLayout) and this module decides who wins.
 *
 * Order of precedence inside AppLayout:
 *   1. an open sheet / dialog (this registry, top-most first)
 *   2. the Ionic menu
 *   3. router history (`navigate(-1)`)
 *   4. `exitApp()`
 *
 * LIFO matters because sheets nest: `TabCustomerSheet` opens
 * `TabCustomerContactSheet` / `GoogleContactsPicker` on top of itself, so the
 * most recently opened one must close first.
 *
 * Hierarchy:
 *   Registry
 *     ├─ pushBackHandler(handler) → returns the unregister function
 *     ├─ runTopBackHandler()      → true when a handler consumed the press
 *     └─ backHandlerCount()       → diagnostics / tests
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Types ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

/** A back consumer. Returning nothing is fine — registering means "I handle it". */
export type BackHandler = () => void

// -------------------------------------------------------------------------------
// -- Registry -------------------------------------------------------------------
// -------------------------------------------------------------------------------

// Open overlays, oldest first. The last entry is the one on screen.
const handlers: BackHandler[] = []

/**
 * Register a handler for the back gesture.
 * @returns Unregister function — call it when the overlay closes or unmounts.
 */
export function pushBackHandler(handler: BackHandler): () => void {
  handlers.push(handler)
  return () => {
    // Remove by identity, so an out-of-order unmount cannot pop someone else
    const index = handlers.lastIndexOf(handler)
    if (index >= 0) handlers.splice(index, 1)
  }
}

/**
 * Run the top-most handler.
 * @returns `true` when an overlay consumed the press — the caller must stop and
 *          must NOT navigate, close the menu or exit the app.
 */
export function runTopBackHandler(): boolean {
  const top = handlers[handlers.length - 1]
  if (!top) return false
  top()
  return true
}

/** How many overlays are currently registered (diagnostics + unit tests). */
export function backHandlerCount(): number {
  return handlers.length
}
