import { create } from 'zustand'

/**
 * TabCustomerCalls.store — open/close state for the global Calls (device call
 * history) sheet.
 *
 * The toolbar button (IonicRouteFrame) and the sheet (AppLayout) live in
 * separate trees, so a Zustand store bridges them. Nothing is persisted here —
 * the history itself lives on the device, not in the app.
 *
 * Hierarchy:
 *   State
 *     ├─ isOpen   → the Calls sheet is on screen
 *     └─ actions  → open() / close() / toggle()
 */
interface TabCustomerCallsState {
  isOpen: boolean
  open: () => void
  close: () => void
  toggle: () => void
}

export const useTabCustomerCallsStore = create<TabCustomerCallsState>((set) => ({
  isOpen: false,
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
  toggle: () => set((state) => ({ isOpen: !state.isOpen })),
}))
