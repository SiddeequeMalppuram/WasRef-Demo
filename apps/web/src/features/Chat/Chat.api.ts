//#region web/src/features/Chat/Chat.api.ts
/**
 * WR-Chat API client — staff-only messaging endpoints under /api/chat.
 */
//#endregion

import { fetchAPI } from '@/core/lib/Aib.api'
import type {
  ChatCallDTO,
  ChatCallIceDTO,
  ChatConversationDTO,
  ChatMessageDTO,
  ChatStaffDTO,
  CreateChatConversationInput,
} from './Chat.types'

const CHAT_BASE = '/api/chat'

/** List active staff accounts (for starting chats). */
export function getChatStaff(): Promise<ChatStaffDTO[]> {
  return fetchAPI<ChatStaffDTO[]>(`${CHAT_BASE}/staff`)
}

/** List my conversations with last message + unread counts. */
export function getChatConversations(): Promise<ChatConversationDTO[]> {
  return fetchAPI<ChatConversationDTO[]>(`${CHAT_BASE}/conversations`)
}

/** Start a 1:1 or group chat (existing DM is reused by the API). */
export function createChatConversation(input: CreateChatConversationInput): Promise<ChatConversationDTO> {
  return fetchAPI<ChatConversationDTO>(`${CHAT_BASE}/conversations`, {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

/** Latest 200 messages, or only messages newer than `sinceId` for polling. */
export function getChatMessages(
  idConversation: number,
  options: { sinceId?: number } = {},
): Promise<ChatMessageDTO[]> {
  const query = options.sinceId && options.sinceId > 0 ? `?afterId=${options.sinceId}` : ''
  return fetchAPI<ChatMessageDTO[]>(
    `${CHAT_BASE}/conversations/${idConversation}/messages${query}`,
  )
}

/** Send a message in a conversation. */
export function sendChatMessage(idConversation: number, message: string): Promise<ChatMessageDTO> {
  return fetchAPI<ChatMessageDTO>(`${CHAT_BASE}/conversations/${idConversation}/messages`, {
    method: 'POST',
    body: JSON.stringify({ message }),
  })
}

/** Mark a conversation read up to a message id. */
export function markChatRead(idConversation: number, lastMessageId: number): Promise<{ ok: boolean }> {
  return fetchAPI<{ ok: boolean }>(`${CHAT_BASE}/conversations/${idConversation}/read`, {
    method: 'POST',
    body: JSON.stringify({ lastMessageId }),
  })
}

// -------------------------------------------------------------------------------
// -- Audio calls (WebRTC signaling)
// -------------------------------------------------------------------------------

/** Create a ringing call with the caller's offer SDP. */
export function createChatCall(
  idConversation: number,
  calleeId: number,
  offerSDP: string,
): Promise<ChatCallDTO> {
  return fetchAPI<ChatCallDTO>(`${CHAT_BASE}/calls`, {
    method: 'POST',
    body: JSON.stringify({ idConversation, calleeId, offerSDP }),
  })
}

/** Ringing calls where I am the callee. */
export function getIncomingChatCalls(): Promise<ChatCallDTO[]> {
  return fetchAPI<ChatCallDTO[]>(`${CHAT_BASE}/calls/incoming`)
}

/** Call state + answer SDP + ICE candidates (polled). */
export function getChatCall(idCall: number): Promise<ChatCallDTO> {
  return fetchAPI<ChatCallDTO>(`${CHAT_BASE}/calls/${idCall}`)
}

/** Callee accepts a ringing call with their answer SDP. */
export function answerChatCall(idCall: number, sdp: string): Promise<ChatCallDTO> {
  return fetchAPI<ChatCallDTO>(`${CHAT_BASE}/calls/${idCall}/answer`, {
    method: 'POST',
    body: JSON.stringify({ sdp }),
  })
}

/** Callee declines a ringing call. */
export function declineChatCall(idCall: number): Promise<ChatCallDTO> {
  return fetchAPI<ChatCallDTO>(`${CHAT_BASE}/calls/${idCall}/decline`, { method: 'POST' })
}

/** Cancel / end a call. */
export function endChatCall(idCall: number): Promise<ChatCallDTO> {
  return fetchAPI<ChatCallDTO>(`${CHAT_BASE}/calls/${idCall}/end`, { method: 'POST' })
}

/** Store one ICE candidate (JSON string) for the call. */
export function addChatCallIce(idCall: number, candidate: string): Promise<ChatCallIceDTO> {
  return fetchAPI<ChatCallIceDTO>(`${CHAT_BASE}/calls/${idCall}/ice`, {
    method: 'POST',
    body: JSON.stringify({ candidate }),
  })
}
