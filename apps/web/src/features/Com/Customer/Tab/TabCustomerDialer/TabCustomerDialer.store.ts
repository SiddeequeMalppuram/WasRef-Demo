//#region web/src/features/Com/Customer/Tab/TabCustomerDialer/TabCustomerDialer.store.ts
/**
 * TabCustomerDialer.store — open/close state for the global customer dialer.
 *
 * The toolbar button (core/routes/IonicRoute/IonicRouteFrame.tsx) and the sheet
 * (core/layouts/AppLayout.tsx) live in different trees, so a tiny Zustand store
 * bridges them. It is deliberately NOT persisted: a fresh app start begins
 * closed.
 *
 * Hierarchy:
 *   State
 *     ├─ isOpen   → the bottom sheet is on screen
 *     └─ actions  → open() / close() / toggle()
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { create } from 'zustand'

// -------------------------------------------------------------------------------
// -- Store ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface TabCustomerDialerState {
  isOpen: boolean
  open: () => void
  close: () => void
  toggle: () => void
}

export const useTabCustomerDialerStore = create<TabCustomerDialerState>((set) => ({
  isOpen: false,
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
  toggle: () => set((state) => ({ isOpen: !state.isOpen })),
}))
