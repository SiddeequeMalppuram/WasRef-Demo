//#region web/src/features/Chat/Chat.store.ts
/**
 * Chat.store — open/close state for the global WR-Chat sheet (staff only).
 * Bridges the toolbar button (IonicRouteFrame) and the sheet (AppLayout).
 */
//#endregion

import { create } from 'zustand'

interface ChatState {
  isOpen: boolean
  /** Optional conversation to open straight away. */
  initialConversationId: number | null
  open: (idConversation?: number) => void
  close: () => void
  toggle: () => void
}

export const useChatStore = create<ChatState>((set) => ({
  isOpen: false,
  initialConversationId: null,
  open: (idConversation) =>
    set({ isOpen: true, initialConversationId: idConversation ?? null }),
  close: () => set({ isOpen: false, initialConversationId: null }),
  toggle: () => set((state) => ({ isOpen: !state.isOpen })),
}))
