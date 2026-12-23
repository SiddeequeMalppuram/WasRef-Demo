//#region src/slices/Chat/Chat.types.ts
/**
 * This file defines the request/response types for WR-Chat (staff-only messaging).
 */
//#endregion

export interface ChatStaffDTO {
  idUser: number
  username: string
  fullName: string | null
  role: string
}

export interface ChatParticipantDTO {
  idUser: number
  username: string
  fullName: string | null
}

export interface ChatLastMessageDTO {
  idMessage: number
  idUser: number
  username: string
  message: string
  createdAt: number
}

export interface ChatConversationDTO {
  idConversation: number
  chatName: string | null
  isGroup: boolean
  participants: ChatParticipantDTO[]
  lastMessage: ChatLastMessageDTO | null
  unreadCount: number
  updatedAt: number
}

export interface ChatMessageDTO {
  idMessage: number
  idConversation: number
  idUser: number
  username: string
  fullName: string | null
  message: string
  createdAt: number
}

export interface CreateChatConversationInput {
  participantIds: number[]
  chatName?: string
}

export interface SendChatMessageInput {
  message: string
}

export interface MarkChatReadInput {
  lastMessageId: number
}

export interface ChatCallIceDTO {
  idIce: number
  idUser: number
  candidate: string
}

export type ChatCallStatus = 'ringing' | 'accepted' | 'declined' | 'ended' | 'missed'

export interface ChatCallDTO {
  idCall: number
  idConversation: number
  idCaller: number
  idCallee: number
  status: ChatCallStatus
  offerSDP: string | null
  answerSDP: string | null
  createdAt: number
  answeredAt: number | null
  endedAt: number | null
  caller: ChatParticipantDTO
  callee: ChatParticipantDTO
  ice: ChatCallIceDTO[]
}

export interface CreateChatCallInput {
  idConversation: number
  calleeId: number
  offerSDP?: string
}

export interface AnswerChatCallInput {
  sdp: string
}

export interface AddChatCallIceInput {
  candidate: string
}
