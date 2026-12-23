//#region src/slices/Chat/Chat.handlers.ts
/**
 * This file handles WR-Chat (staff-only messaging) database interactions:
 * - Staff lookup (Auth_User, password never selected)
 * - Conversations (DM dedupe, group creation, participants, last message, unread)
 * - Messages (latest / afterId polling, send, mark read)
 *
 * Raw SQL via client.execute (portable between local libsql and D1).
 */
//#endregion

import { client } from '../../db/dbcontext.js'
import type {
  ChatCallDTO,
  ChatCallIceDTO,
  ChatCallStatus,
  ChatConversationDTO,
  ChatLastMessageDTO,
  ChatMessageDTO,
  ChatParticipantDTO,
  ChatStaffDTO,
  CreateChatConversationInput,
} from './Chat.types.js'

/** Error with an HTTP status the router can translate directly. */
export class ChatError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function query<T = any>(sql: string, args: any[] = []): Promise<T[]> {
  const result: any = await client.execute(sql, args)
  return (result?.rows ?? []) as T[]
}

async function queryOne<T = any>(sql: string, args: any[] = []): Promise<T | null> {
  const rows = await query<T>(sql, args)
  return rows[0] ?? null
}

// -------------------------------------------------------------------------------
// -- Staff (Auth_User) ----------------------------------------------------------
// -------------------------------------------------------------------------------

/** All active staff accounts (never selects password). */
export async function getChatStaff(): Promise<ChatStaffDTO[]> {
  const rows = await query<any>(
    `SELECT IDUser AS idUser, username, full_name AS fullName, role
     FROM Auth_User
     WHERE COALESCE(Lock, 0) = 0
     ORDER BY username COLLATE NOCASE ASC`,
  )
  return rows.map((row) => ({
    idUser: Number(row.idUser),
    username: String(row.username),
    fullName: row.fullName ?? null,
    role: String(row.role || 'user'),
  }))
}

// -------------------------------------------------------------------------------
// -- Conversation helpers -------------------------------------------------------
// -------------------------------------------------------------------------------

async function getParticipantRow(
  idConversation: number,
  idUser: number,
): Promise<{ idParticipant: number; lastReadIdMessage: number } | null> {
  const row = await queryOne<any>(
    `SELECT IDParticipant AS idParticipant, LastReadIDMessage AS lastReadIdMessage
     FROM Chat_Participant WHERE IDConversation = ? AND IDUser = ? LIMIT 1`,
    [idConversation, idUser],
  )
  return row
    ? {
        idParticipant: Number(row.idParticipant),
        lastReadIdMessage: Number(row.lastReadIdMessage ?? 0),
      }
    : null
}

/** Full conversation DTO for a member; null when not a member / not found. */
export async function getConversationForUser(
  idConversation: number,
  idUser: number,
): Promise<ChatConversationDTO | null> {
  const conversation = await queryOne<any>(
    `SELECT IDConversation AS idConversation, ChatName AS chatName, IsGroup AS isGroup, UpdatedAt AS updatedAt
     FROM Chat_Conversation WHERE IDConversation = ? LIMIT 1`,
    [idConversation],
  )
  if (!conversation) return null
  const membership = await getParticipantRow(idConversation, idUser)
  if (!membership) return null

  const participantRows = await query<any>(
    `SELECT p.IDUser AS idUser, u.username, u.full_name AS fullName
     FROM Chat_Participant p
     JOIN Auth_User u ON u.IDUser = p.IDUser
     WHERE p.IDConversation = ?
     ORDER BY u.username COLLATE NOCASE ASC`,
    [idConversation],
  )
  const participants: ChatParticipantDTO[] = participantRows.map((row) => ({
    idUser: Number(row.idUser),
    username: String(row.username),
    fullName: row.fullName ?? null,
  }))

  const lastRow = await queryOne<any>(
    `SELECT m.IDMessage AS idMessage, m.IDUser AS idUser, m.Message AS message, m.CreatedAt AS createdAt, u.username
     FROM Chat_Message m
     JOIN Auth_User u ON u.IDUser = m.IDUser
     WHERE m.IDConversation = ?
     ORDER BY m.IDMessage DESC LIMIT 1`,
    [idConversation],
  )
  const lastMessage: ChatLastMessageDTO | null = lastRow
    ? {
        idMessage: Number(lastRow.idMessage),
        idUser: Number(lastRow.idUser),
        username: String(lastRow.username),
        message: String(lastRow.message),
        createdAt: Number(lastRow.createdAt ?? 0),
      }
    : null

  const unreadRow = await queryOne<any>(
    `SELECT COUNT(*) AS cnt FROM Chat_Message
     WHERE IDConversation = ? AND IDMessage > ? AND IDUser != ?`,
    [idConversation, membership.lastReadIdMessage, idUser],
  )

  return {
    idConversation: Number(conversation.idConversation),
    chatName: conversation.chatName ?? null,
    isGroup: Number(conversation.isGroup) === 1,
    participants,
    lastMessage,
    unreadCount: Number(unreadRow?.cnt ?? 0),
    updatedAt: Number(conversation.updatedAt ?? 0),
  }
}

/** All conversations for a staff member, newest activity first. */
export async function getConversationsForUser(idUser: number): Promise<ChatConversationDTO[]> {
  const rows = await query<any>(
    `SELECT IDConversation AS idConversation FROM Chat_Participant WHERE IDUser = ?`,
    [idUser],
  )
  const conversations: ChatConversationDTO[] = []
  for (const row of rows) {
    const conversation = await getConversationForUser(Number(row.idConversation), idUser)
    if (conversation) conversations.push(conversation)
  }
  conversations.sort(
    (a, b) =>
      b.updatedAt - a.updatedAt ||
      (b.lastMessage?.idMessage ?? 0) - (a.lastMessage?.idMessage ?? 0),
  )
  return conversations
}

/**
 * Create a 1:1 or group conversation for the current staff user.
 * A 1:1 chat with an existing pair returns that same conversation.
 */
export async function createChatConversation(
  currentUserId: number,
  input: CreateChatConversationInput,
): Promise<ChatConversationDTO> {
  const rawIds = Array.isArray(input?.participantIds) ? input.participantIds : []
  const otherIds = Array.from(
    new Set(
      rawIds
        .map((value) => Number(value))
        .filter((n) => Number.isInteger(n) && n > 0 && n !== currentUserId),
    ),
  )
  if (otherIds.length === 0) {
    throw new ChatError(400, 'Select at least one staff member')
  }
  if (otherIds.length > 100) {
    throw new ChatError(400, 'Too many participants')
  }

  // Every participant must be an existing staff account
  const placeholders = otherIds.map(() => '?').join(', ')
  const existingUsers = await query<any>(
    `SELECT IDUser AS idUser FROM Auth_User WHERE IDUser IN (${placeholders})`,
    otherIds,
  )
  if (existingUsers.length !== otherIds.length) {
    throw new ChatError(400, 'One or more selected staff members do not exist')
  }

  const isGroup = otherIds.length > 1
  const chatName = typeof input?.chatName === 'string' ? input.chatName.trim().slice(0, 80) : ''
  if (isGroup && chatName === '') {
    // Groups may be unnamed — the UI joins participant names
  }

  if (!isGroup) {
    // Reuse an existing 1:1 conversation between the two users
    const existing = await queryOne<any>(
      `SELECT c.IDConversation AS idConversation
       FROM Chat_Conversation c
       WHERE c.IsGroup = 0
         AND EXISTS (SELECT 1 FROM Chat_Participant p1 WHERE p1.IDConversation = c.IDConversation AND p1.IDUser = ?)
         AND EXISTS (SELECT 1 FROM Chat_Participant p2 WHERE p2.IDConversation = c.IDConversation AND p2.IDUser = ?)
         AND (SELECT COUNT(*) FROM Chat_Participant p3 WHERE p3.IDConversation = c.IDConversation) = 2
       LIMIT 1`,
      [currentUserId, otherIds[0]],
    )
    if (existing) {
      const dto = await getConversationForUser(Number(existing.idConversation), currentUserId)
      if (dto) return dto
    }
  }

  const inserted: any = await client.execute(
    `INSERT INTO Chat_Conversation (ChatName, IsGroup, CreatedBy, CreatedAt, UpdatedAt)
     VALUES (?, ?, ?, strftime('%s','now'), strftime('%s','now'))`,
    [isGroup ? chatName || null : null, isGroup ? 1 : 0, currentUserId],
  )
  const idConversation = Number(inserted.lastInsertRowid)
  if (!idConversation) {
    throw new ChatError(500, 'Could not create the conversation')
  }

  const allIds = [currentUserId, ...otherIds]
  for (const idUser of allIds) {
    await client.execute(
      `INSERT OR IGNORE INTO Chat_Participant (IDConversation, IDUser, LastReadIDMessage, JoinedAt)
       VALUES (?, ?, 0, strftime('%s','now'))`,
      [idConversation, idUser],
    )
  }

  const created = await getConversationForUser(idConversation, currentUserId)
  if (!created) throw new ChatError(500, 'Could not load the new conversation')
  return created
}

// -------------------------------------------------------------------------------
// -- Messages -------------------------------------------------------------------
// -------------------------------------------------------------------------------

function mapMessageRow(row: any): ChatMessageDTO {
  return {
    idMessage: Number(row.idMessage),
    idConversation: Number(row.idConversation),
    idUser: Number(row.idUser),
    username: String(row.username),
    fullName: row.fullName ?? null,
    message: String(row.message),
    createdAt: Number(row.createdAt ?? 0),
  }
}

/**
 * Messages of a conversation the current user belongs to.
 * - `afterId` > 0 → only newer messages (ascending, for polling)
 * - otherwise → latest 200 messages (ascending)
 */
export async function getChatMessages(
  currentUserId: number,
  idConversation: number,
  options: { afterId?: number } = {},
): Promise<ChatMessageDTO[]> {
  const membership = await getParticipantRow(idConversation, currentUserId)
  if (!membership) throw new ChatError(403, 'You are not a member of this conversation')

  const afterId = Number(options.afterId ?? 0)
  if (Number.isFinite(afterId) && afterId > 0) {
    const rows = await query<any>(
      `SELECT m.IDMessage AS idMessage, m.IDConversation AS idConversation, m.IDUser AS idUser,
              m.Message AS message, m.CreatedAt AS createdAt, u.username, u.full_name AS fullName
       FROM Chat_Message m
       JOIN Auth_User u ON u.IDUser = m.IDUser
       WHERE m.IDConversation = ? AND m.IDMessage > ?
       ORDER BY m.IDMessage ASC
       LIMIT 200`,
      [idConversation, afterId],
    )
    return rows.map(mapMessageRow)
  }

  const rows = await query<any>(
    `SELECT m.IDMessage AS idMessage, m.IDConversation AS idConversation, m.IDUser AS idUser,
            m.Message AS message, m.CreatedAt AS createdAt, u.username, u.full_name AS fullName
     FROM Chat_Message m
     JOIN Auth_User u ON u.IDUser = m.IDUser
     WHERE m.IDConversation = ?
     ORDER BY m.IDMessage DESC
     LIMIT 200`,
    [idConversation],
  )
  return rows.map(mapMessageRow).reverse()
}

/** Send a message in a conversation the current user belongs to. */
export async function sendChatMessage(
  currentUserId: number,
  idConversation: number,
  rawMessage: string,
): Promise<ChatMessageDTO> {
  const message = typeof rawMessage === 'string' ? rawMessage.trim() : ''
  if (!message) throw new ChatError(400, 'Message is required')
  if (message.length > 4000) throw new ChatError(400, 'Message is too long (max 4000 characters)')

  const membership = await getParticipantRow(idConversation, currentUserId)
  if (!membership) throw new ChatError(403, 'You are not a member of this conversation')

  const inserted: any = await client.execute(
    `INSERT INTO Chat_Message (IDConversation, IDUser, Message, CreatedAt)
     VALUES (?, ?, ?, strftime('%s','now'))`,
    [idConversation, currentUserId, message],
  )
  const idMessage = Number(inserted.lastInsertRowid)
  if (!idMessage) throw new ChatError(500, 'Could not save the message')

  await client.execute(
    `UPDATE Chat_Conversation SET UpdatedAt = strftime('%s','now') WHERE IDConversation = ?`,
    [idConversation],
  )
  // Sender has read their own message
  await client.execute(
    `UPDATE Chat_Participant SET LastReadIDMessage = ? WHERE IDConversation = ? AND IDUser = ?`,
    [idMessage, idConversation, currentUserId],
  )

  const row = await queryOne<any>(
    `SELECT m.IDMessage AS idMessage, m.IDConversation AS idConversation, m.IDUser AS idUser,
            m.Message AS message, m.CreatedAt AS createdAt, u.username, u.full_name AS fullName
     FROM Chat_Message m
     JOIN Auth_User u ON u.IDUser = m.IDUser
     WHERE m.IDMessage = ? LIMIT 1`,
    [idMessage],
  )
  if (!row) throw new ChatError(500, 'Could not load the saved message')
  return mapMessageRow(row)
}

/** Mark a conversation as read up to `lastMessageId`. */
export async function markChatConversationRead(
  currentUserId: number,
  idConversation: number,
  lastMessageId: number,
): Promise<{ ok: boolean }> {
  const membership = await getParticipantRow(idConversation, currentUserId)
  if (!membership) throw new ChatError(403, 'You are not a member of this conversation')
  const target = Math.max(0, Number(lastMessageId) || 0)
  await client.execute(
    `UPDATE Chat_Participant
     SET LastReadIDMessage = CASE WHEN LastReadIDMessage < ? THEN ? ELSE LastReadIDMessage END
     WHERE IDConversation = ? AND IDUser = ?`,
    [target, target, idConversation, currentUserId],
  )
  return { ok: true }
}

// -------------------------------------------------------------------------------
// -- Audio calls (WebRTC signaling via D1 — offer / answer / ICE / status) ------
// -------------------------------------------------------------------------------

const CALL_RING_TIMEOUT_SECONDS = 45

/** Auto-mark stale ringing calls as missed so they never ring forever. */
async function expireStaleCalls(): Promise<void> {
  await client.execute(
    `UPDATE Chat_Call
     SET Status = 'missed', EndedAt = strftime('%s','now')
     WHERE Status = 'ringing'
       AND CAST(strftime('%s','now') AS INTEGER) - CreatedAt > ?`,
    [CALL_RING_TIMEOUT_SECONDS],
  )
}

async function getCallIce(idCall: number): Promise<ChatCallIceDTO[]> {
  const rows = await query<any>(
    `SELECT IDIce AS idIce, IDUser AS idUser, Candidate AS candidate
     FROM Chat_CallIce WHERE IDCall = ? ORDER BY IDIce ASC`,
    [idCall],
  )
  return rows.map((row) => ({
    idIce: Number(row.idIce),
    idUser: Number(row.idUser),
    candidate: String(row.candidate),
  }))
}

/** Call DTO for a participant; null when not found / not a party to the call. */
export async function getChatCallForUser(
  currentUserId: number,
  idCall: number,
): Promise<ChatCallDTO | null> {
  const row = await queryOne<any>(
    `SELECT c.IDCall AS idCall, c.IDConversation AS idConversation, c.IDCaller AS idCaller,
            c.IDCallee AS idCallee, c.Status AS status, c.OfferSDP AS offerSDP,
            c.AnswerSDP AS answerSDP, c.CreatedAt AS createdAt, c.AnsweredAt AS answeredAt,
            c.EndedAt AS endedAt,
            caller.username AS callerUsername, caller.full_name AS callerFullName,
            callee.username AS calleeUsername, callee.full_name AS calleeFullName
     FROM Chat_Call c
     JOIN Auth_User caller ON caller.IDUser = c.IDCaller
     JOIN Auth_User callee ON callee.IDUser = c.IDCallee
     WHERE c.IDCall = ? LIMIT 1`,
    [idCall],
  )
  if (!row) return null
  const idCaller = Number(row.idCaller)
  const idCallee = Number(row.idCallee)
  if (currentUserId !== idCaller && currentUserId !== idCallee) return null

  return {
    idCall: Number(row.idCall),
    idConversation: Number(row.idConversation),
    idCaller,
    idCallee,
    status: String(row.status) as ChatCallStatus,
    offerSDP: row.offerSDP ?? null,
    answerSDP: row.answerSDP ?? null,
    createdAt: Number(row.createdAt ?? 0),
    answeredAt: row.answeredAt != null ? Number(row.answeredAt) : null,
    endedAt: row.endedAt != null ? Number(row.endedAt) : null,
    caller: {
      idUser: idCaller,
      username: String(row.callerUsername),
      fullName: row.callerFullName ?? null,
    },
    callee: {
      idUser: idCallee,
      username: String(row.calleeUsername),
      fullName: row.calleeFullName ?? null,
    },
    ice: await getCallIce(idCall),
  }
}

/** GET /calls/:id — expire stale ringing calls first, then read current state. */
export async function pollChatCall(
  currentUserId: number,
  idCall: number,
): Promise<ChatCallDTO | null> {
  await expireStaleCalls()
  return getChatCallForUser(currentUserId, idCall)
}

/** Create a ringing audio call from the caller to another member of the conversation. */
export async function createChatCall(
  currentUserId: number,
  idConversation: number,
  calleeId: number,
  offerSDP: string,
): Promise<ChatCallDTO> {
  const conversationId = Number(idConversation)
  const callee = Number(calleeId)
  if (!Number.isInteger(conversationId) || conversationId < 1) {
    throw new ChatError(400, 'Invalid conversation ID')
  }
  if (!Number.isInteger(callee) || callee < 1) {
    throw new ChatError(400, 'Invalid callee ID')
  }
  if (callee === currentUserId) {
    throw new ChatError(400, 'You cannot call yourself')
  }
  const offer = typeof offerSDP === 'string' ? offerSDP : ''
  if (!offer.trim()) {
    throw new ChatError(400, 'offerSDP is required')
  }

  const callerMembership = await getParticipantRow(conversationId, currentUserId)
  const calleeMembership = await getParticipantRow(conversationId, callee)
  if (!callerMembership || !calleeMembership) {
    throw new ChatError(403, 'Both staff members must belong to this conversation')
  }

  await expireStaleCalls()
  const inserted: any = await client.execute(
    `INSERT INTO Chat_Call (IDConversation, IDCaller, IDCallee, Status, OfferSDP, CreatedAt)
     VALUES (?, ?, ?, 'ringing', ?, strftime('%s','now'))`,
    [conversationId, currentUserId, callee, offer],
  )
  const idCall = Number(inserted.lastInsertRowid)
  if (!idCall) throw new ChatError(500, 'Could not create the call')

  const call = await getChatCallForUser(currentUserId, idCall)
  if (!call) throw new ChatError(500, 'Could not load the call')
  return call
}

/** Ringing calls where the current user is the callee (newest first). */
export async function getIncomingChatCalls(currentUserId: number): Promise<ChatCallDTO[]> {
  await expireStaleCalls()
  const rows = await query<any>(
    `SELECT IDCall AS idCall FROM Chat_Call
     WHERE IDCallee = ? AND Status = 'ringing'
     ORDER BY IDCall DESC LIMIT 5`,
    [currentUserId],
  )
  const calls: ChatCallDTO[] = []
  for (const row of rows) {
    const call = await getChatCallForUser(currentUserId, Number(row.idCall))
    if (call) calls.push(call)
  }
  return calls
}

/** Callee accepts a ringing call with their answer SDP. */
export async function answerChatCall(
  currentUserId: number,
  idCall: number,
  sdp: string,
): Promise<ChatCallDTO> {
  const answer = typeof sdp === 'string' ? sdp : ''
  if (!answer.trim()) throw new ChatError(400, 'sdp is required')
  const row = await queryOne<any>(
    `SELECT IDCall AS idCall, IDCallee AS idCallee, Status AS status FROM Chat_Call WHERE IDCall = ? LIMIT 1`,
    [idCall],
  )
  if (!row) throw new ChatError(404, 'Call not found')
  if (Number(row.idCallee) !== currentUserId) throw new ChatError(403, 'Only the callee can answer this call')
  if (String(row.status) !== 'ringing') throw new ChatError(409, 'Call is no longer ringing')

  await client.execute(
    `UPDATE Chat_Call
     SET Status = 'accepted', AnswerSDP = ?, AnsweredAt = strftime('%s','now')
     WHERE IDCall = ? AND Status = 'ringing'`,
    [answer, idCall],
  )
  const call = await getChatCallForUser(currentUserId, idCall)
  if (!call) throw new ChatError(404, 'Call not found')
  return call
}

/** Callee declines a ringing call. */
export async function declineChatCall(currentUserId: number, idCall: number): Promise<ChatCallDTO> {
  const row = await queryOne<any>(
    `SELECT IDCall AS idCall, IDCallee AS idCallee, Status AS status FROM Chat_Call WHERE IDCall = ? LIMIT 1`,
    [idCall],
  )
  if (!row) throw new ChatError(404, 'Call not found')
  if (Number(row.idCallee) !== currentUserId) throw new ChatError(403, 'Only the callee can decline this call')
  if (String(row.status) === 'ringing') {
    await client.execute(
      `UPDATE Chat_Call SET Status = 'declined', EndedAt = strftime('%s','now') WHERE IDCall = ?`,
      [idCall],
    )
  }
  const call = await getChatCallForUser(currentUserId, idCall)
  if (!call) throw new ChatError(404, 'Call not found')
  return call
}

/** Caller cancels a ringing call, or either party ends an accepted call. */
export async function endChatCall(currentUserId: number, idCall: number): Promise<ChatCallDTO> {
  const row = await queryOne<any>(
    `SELECT IDCall AS idCall, IDCaller AS idCaller, IDCallee AS idCallee, Status AS status
     FROM Chat_Call WHERE IDCall = ? LIMIT 1`,
    [idCall],
  )
  if (!row) throw new ChatError(404, 'Call not found')
  if (Number(row.idCaller) !== currentUserId && Number(row.idCallee) !== currentUserId) {
    throw new ChatError(403, 'You are not a party to this call')
  }
  await client.execute(
    `UPDATE Chat_Call SET Status = 'ended', EndedAt = strftime('%s','now')
     WHERE IDCall = ? AND Status IN ('ringing', 'accepted')`,
    [idCall],
  )
  const call = await getChatCallForUser(currentUserId, idCall)
  if (!call) throw new ChatError(404, 'Call not found')
  return call
}

/** Store one WebRTC ICE candidate for the call (both parties). */
export async function addChatCallIce(
  currentUserId: number,
  idCall: number,
  candidate: string,
): Promise<ChatCallIceDTO> {
  const text = typeof candidate === 'string' ? candidate : ''
  if (!text) throw new ChatError(400, 'candidate is required')
  const row = await queryOne<any>(
    `SELECT IDCall AS idCall, IDCaller AS idCaller, IDCallee AS idCallee FROM Chat_Call WHERE IDCall = ? LIMIT 1`,
    [idCall],
  )
  if (!row) throw new ChatError(404, 'Call not found')
  if (Number(row.idCaller) !== currentUserId && Number(row.idCallee) !== currentUserId) {
    throw new ChatError(403, 'You are not a party to this call')
  }
  const inserted: any = await client.execute(
    `INSERT INTO Chat_CallIce (IDCall, IDUser, Candidate, CreatedAt)
     VALUES (?, ?, ?, strftime('%s','now'))`,
    [idCall, currentUserId, text],
  )
  return {
    idIce: Number(inserted.lastInsertRowid),
    idUser: currentUserId,
    candidate: text,
  }
}
