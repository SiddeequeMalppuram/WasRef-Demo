//#region web/src/features/Chat/ChatCall.store.ts
/**
 * ChatCall.store — request bridge from the WR-Chat sheet (call button) to the
 * global ChatCallLayer, which owns the WebRTC media + signaling lifecycle.
 */
//#endregion

import { create } from 'zustand'

export interface ChatCallRequest {
  idConversation: number
  calleeId: number
  calleeName: string
}

interface ChatCallState {
  request: ChatCallRequest | null
  requestCall: (request: ChatCallRequest) => void
  clearRequest: () => void
}

export const useChatCallStore = create<ChatCallState>((set) => ({
  request: null,
  requestCall: (request) => set({ request }),
  clearRequest: () => set({ request: null }),
}))
