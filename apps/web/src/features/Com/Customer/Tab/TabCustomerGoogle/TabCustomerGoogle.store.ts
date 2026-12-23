//#region web/src/features/Com/Customer/Tab/TabCustomerGoogle/TabCustomerGoogle.store.ts
/**
 * TabCustomerGoogle.store — open/close state for the global Google Contacts sheet.
 *
 * The dialer header button and the sheet (mounted inside the dialer) bridge
 * through this store. The state is intentionally not persisted.
 *
 * Hierarchy:
 *   State
 *     ├─ isOpen   → the Google Contacts sheet is on screen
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

interface TabCustomerGoogleState {
  isOpen: boolean
  open: () => void
  close: () => void
  toggle: () => void
}

export const useTabCustomerGoogleStore = create<TabCustomerGoogleState>((set) => ({
  isOpen: false,
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
  toggle: () => set((state) => ({ isOpen: !state.isOpen })),
}))
