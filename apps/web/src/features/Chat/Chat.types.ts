//#region web/src/features/Chat/Chat.types.ts
/**
 * Types for WR-Chat (staff-only messaging) — mirrors apps/api/src/slices/Chat/Chat.types.ts.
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
