//#region src/slices/Chat/index.ts
/**
 * This file exports the WR-Chat router (staff-only messaging).
 * Endpoints under /api/chat (all require a valid staff JWT):
 * - GET  /staff                              → active staff accounts (no passwords)
 * - GET  /conversations                      → my conversations + unread
 * - POST /conversations                      → start DM / group
 * - GET  /conversations/:id/messages         → latest 200 or ?afterId= polling
 * - POST /conversations/:id/messages         → send message
 * - POST /conversations/:id/read             → mark read
 */
//#endregion

import { Hono } from 'hono'
import type { ApiResponse } from '../Abstracts/Aib.types.js'
import { authMiddleware } from '../../utils/auth.middleware.js'
import {
  ChatError,
  addChatCallIce,
  answerChatCall,
  createChatCall,
  createChatConversation,
  declineChatCall,
  endChatCall,
  getChatCallForUser,
  getChatMessages,
  getChatStaff,
  getConversationsForUser,
  getIncomingChatCalls,
  markChatConversationRead,
  pollChatCall,
  sendChatMessage,
} from './Chat.handlers.js'
import type {
  AddChatCallIceInput,
  AnswerChatCallInput,
  ChatCallDTO,
  ChatCallIceDTO,
  ChatConversationDTO,
  ChatMessageDTO,
  ChatStaffDTO,
  CreateChatCallInput,
  CreateChatConversationInput,
  MarkChatReadInput,
  SendChatMessageInput,
} from './Chat.types.js'

type ChatVariables = {
  userId: number
  username: string
  userRole: string
}

export const chatRouter = new Hono<{ Variables: ChatVariables }>()

chatRouter.use('/*', authMiddleware)
chatRouter.use('/*', async (c, next) => {
  // Staff only — customers have no Auth_User account, tokens carry admin/user roles
  if (!['admin', 'user'].includes(c.get('userRole'))) {
    return c.json({ success: false, error: 'Staff access required' }, 403)
  }
  await next()
})

function errorResponse(c: any, error: unknown, fallback: string) {
  if (error instanceof ChatError) {
    return c.json({ success: false, error: error.message }, error.status)
  }
  console.error(fallback, error)
  throw error
}

/** Parse a positive integer route param; null when invalid. */
function parseId(raw: string): number | null {
  const id = Number.parseInt(raw, 10)
  return Number.isInteger(id) && id > 0 ? id : null
}

// GET /api/chat/staff
chatRouter.get('/staff', async (c) => {
  try {
    const staff = await getChatStaff()
    return c.json<ApiResponse<ChatStaffDTO[]>>({ success: true, data: staff })
  } catch (error) {
    return errorResponse(c, error, 'Error fetching chat staff:')
  }
})

// GET /api/chat/conversations
chatRouter.get('/conversations', async (c) => {
  try {
    const conversations = await getConversationsForUser(Number(c.get('userId')))
    return c.json<ApiResponse<ChatConversationDTO[]>>({ success: true, data: conversations })
  } catch (error) {
    return errorResponse(c, error, 'Error fetching chat conversations:')
  }
})

// POST /api/chat/conversations
chatRouter.post('/conversations', async (c) => {
  let input: CreateChatConversationInput
  try {
    input = await c.req.json<CreateChatConversationInput>()
  } catch (error) {
    return c.json<ApiResponse<ChatConversationDTO>>(
      { success: false, error: error instanceof Error ? error.message : 'Invalid JSON body' },
      400,
    )
  }
  try {
    const conversation = await createChatConversation(Number(c.get('userId')), input)
    return c.json<ApiResponse<ChatConversationDTO>>({ success: true, data: conversation }, 201)
  } catch (error) {
    return errorResponse(c, error, 'Error creating chat conversation:')
  }
})

// GET /api/chat/conversations/:id/messages?afterId=… (default latest 200)
chatRouter.get('/conversations/:id/messages', async (c) => {
  const id = parseId(c.req.param('id'))
  if (!id) {
    return c.json<ApiResponse<ChatMessageDTO[]>>({ success: false, error: 'Invalid conversation ID' }, 400)
  }
  const afterRaw = c.req.query('afterId')
  const afterId = afterRaw ? Number.parseInt(afterRaw, 10) : 0
  try {
    const messages = await getChatMessages(Number(c.get('userId')), id, {
      afterId: Number.isFinite(afterId) ? afterId : 0,
    })
    return c.json<ApiResponse<ChatMessageDTO[]>>({ success: true, data: messages })
  } catch (error) {
    return errorResponse(c, error, 'Error fetching chat messages:')
  }
})

// POST /api/chat/conversations/:id/messages
chatRouter.post('/conversations/:id/messages', async (c) => {
  const id = parseId(c.req.param('id'))
  if (!id) {
    return c.json<ApiResponse<ChatMessageDTO>>({ success: false, error: 'Invalid conversation ID' }, 400)
  }
  let input: SendChatMessageInput
  try {
    input = await c.req.json<SendChatMessageInput>()
  } catch (error) {
    return c.json<ApiResponse<ChatMessageDTO>>(
      { success: false, error: error instanceof Error ? error.message : 'Invalid JSON body' },
      400,
    )
  }
  try {
    const saved = await sendChatMessage(Number(c.get('userId')), id, input?.message)
    return c.json<ApiResponse<ChatMessageDTO>>({ success: true, data: saved }, 201)
  } catch (error) {
    return errorResponse(c, error, 'Error sending chat message:')
  }
})

// POST /api/chat/conversations/:id/read
chatRouter.post('/conversations/:id/read', async (c) => {
  const id = parseId(c.req.param('id'))
  if (!id) {
    return c.json<ApiResponse<{ ok: boolean }>>({ success: false, error: 'Invalid conversation ID' }, 400)
  }
  let input: MarkChatReadInput
  try {
    input = await c.req.json<MarkChatReadInput>()
  } catch (error) {
    return c.json<ApiResponse<{ ok: boolean }>>(
      { success: false, error: error instanceof Error ? error.message : 'Invalid JSON body' },
      400,
    )
  }
  try {
    const result = await markChatConversationRead(Number(c.get('userId')), id, input?.lastMessageId)
    return c.json<ApiResponse<{ ok: boolean }>>({ success: true, data: result })
  } catch (error) {
    return errorResponse(c, error, 'Error marking chat read:')
  }
})

// -------------------------------------------------------------------------------
// -- Audio calls (WebRTC signaling — offer/answer/ICE stored in D1) -------------
// -------------------------------------------------------------------------------

// POST /api/chat/calls — create a ringing call with the caller's offer SDP
chatRouter.post('/calls', async (c) => {
  let input: CreateChatCallInput
  try {
    input = await c.req.json<CreateChatCallInput>()
  } catch (error) {
    return c.json<ApiResponse<ChatCallDTO>>(
      { success: false, error: error instanceof Error ? error.message : 'Invalid JSON body' },
      400,
    )
  }
  try {
    const call = await createChatCall(
      Number(c.get('userId')),
      Number(input?.idConversation),
      Number(input?.calleeId),
      input?.offerSDP ?? '',
    )
    return c.json<ApiResponse<ChatCallDTO>>({ success: true, data: call }, 201)
  } catch (error) {
    return errorResponse(c, error, 'Error creating chat call:')
  }
})

// GET /api/chat/calls/incoming — ringing calls for me (must precede /:id)
chatRouter.get('/calls/incoming', async (c) => {
  try {
    const calls = await getIncomingChatCalls(Number(c.get('userId')))
    return c.json<ApiResponse<ChatCallDTO[]>>({ success: true, data: calls })
  } catch (error) {
    return errorResponse(c, error, 'Error fetching incoming calls:')
  }
})

// GET /api/chat/calls/:id — call state + answer SDP + ICE candidates (polled)
chatRouter.get('/calls/:id', async (c) => {
  const id = parseId(c.req.param('id'))
  if (!id) {
    return c.json<ApiResponse<ChatCallDTO>>({ success: false, error: 'Invalid call ID' }, 400)
  }
  try {
    const call = await pollChatCall(Number(c.get('userId')), id)
    if (!call) {
      return c.json<ApiResponse<ChatCallDTO>>({ success: false, error: 'Call not found' }, 404)
    }
    return c.json<ApiResponse<ChatCallDTO>>({ success: true, data: call })
  } catch (error) {
    return errorResponse(c, error, 'Error fetching chat call:')
  }
})

// POST /api/chat/calls/:id/answer — callee accepts with answer SDP
chatRouter.post('/calls/:id/answer', async (c) => {
  const id = parseId(c.req.param('id'))
  if (!id) {
    return c.json<ApiResponse<ChatCallDTO>>({ success: false, error: 'Invalid call ID' }, 400)
  }
  let input: AnswerChatCallInput
  try {
    input = await c.req.json<AnswerChatCallInput>()
  } catch (error) {
    return c.json<ApiResponse<ChatCallDTO>>(
      { success: false, error: error instanceof Error ? error.message : 'Invalid JSON body' },
      400,
    )
  }
  try {
    const call = await answerChatCall(Number(c.get('userId')), id, input?.sdp ?? '')
    return c.json<ApiResponse<ChatCallDTO>>({ success: true, data: call })
  } catch (error) {
    return errorResponse(c, error, 'Error answering chat call:')
  }
})

// POST /api/chat/calls/:id/decline — callee declines a ringing call
chatRouter.post('/calls/:id/decline', async (c) => {
  const id = parseId(c.req.param('id'))
  if (!id) {
    return c.json<ApiResponse<ChatCallDTO>>({ success: false, error: 'Invalid call ID' }, 400)
  }
  try {
    const call = await declineChatCall(Number(c.get('userId')), id)
    return c.json<ApiResponse<ChatCallDTO>>({ success: true, data: call })
  } catch (error) {
    return errorResponse(c, error, 'Error declining chat call:')
  }
})

// POST /api/chat/calls/:id/end — cancel/end a call
chatRouter.post('/calls/:id/end', async (c) => {
  const id = parseId(c.req.param('id'))
  if (!id) {
    return c.json<ApiResponse<ChatCallDTO>>({ success: false, error: 'Invalid call ID' }, 400)
  }
  try {
    const call = await endChatCall(Number(c.get('userId')), id)
    return c.json<ApiResponse<ChatCallDTO>>({ success: true, data: call })
  } catch (error) {
    return errorResponse(c, error, 'Error ending chat call:')
  }
})

// POST /api/chat/calls/:id/ice — store an ICE candidate for the call
chatRouter.post('/calls/:id/ice', async (c) => {
  const id = parseId(c.req.param('id'))
  if (!id) {
    return c.json<ApiResponse<ChatCallIceDTO>>({ success: false, error: 'Invalid call ID' }, 400)
  }
  let input: AddChatCallIceInput
  try {
    input = await c.req.json<AddChatCallIceInput>()
  } catch (error) {
    return c.json<ApiResponse<ChatCallIceDTO>>(
      { success: false, error: error instanceof Error ? error.message : 'Invalid JSON body' },
      400,
    )
  }
  try {
    const ice = await addChatCallIce(Number(c.get('userId')), id, input?.candidate ?? '')
    return c.json<ApiResponse<ChatCallIceDTO>>({ success: true, data: ice }, 201)
  } catch (error) {
    return errorResponse(c, error, 'Error adding chat call ICE:')
  }
})
