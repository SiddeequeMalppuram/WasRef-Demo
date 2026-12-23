//#region web/src/features/Chat/ChatSheet.tsx
/**
 * ChatSheet — WR-Chat, staff-only messaging inside WasRef.
 *
 * Hierarchy:
 *   WR-Chat sheet (full screen)
 *     ├─ Header      → back / Bot / title / New chat / Close
 *     ├─ List view   → conversations (title, last message, time, unread badge)
 *     ├─ New view    → staff picker (1 = DM, 2+ = group) + group name + Start
 *     ├─ Thread view → message bubbles + composer (polls messages every 3 s)
 *     └─ Staff assistant → BotChatSheet (opened by the header Bot button)
 *
 * Staff only: every API call uses the JWT and the API restricts /api/chat to
 * Auth_User staff accounts. Polling matches the app's existing pattern (no
 * WebSocket infrastructure required).
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  Bot,
  MessageSquarePlus,
  MessagesSquare,
  Phone,
  Send,
  Users,
  X,
} from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { AibCardError } from '@/core/AibComponents/AibCard'
import { useAuthStore } from '@/features/Auth'
import { useBotChatStore } from '@/features/Bot/Bot.store'
import { BotChatSheet } from '@/features/Bot/BotChatSheet'
import {
  createChatConversation,
  getChatConversations,
  getChatMessages,
  getChatStaff,
  markChatRead,
  sendChatMessage,
} from './Chat.api'
import { useChatStore } from './Chat.store'
import { useChatCallStore } from './ChatCall.store'
import type { ChatConversationDTO, ChatMessageDTO, ChatStaffDTO } from './Chat.types'

// -------------------------------------------------------------------------------
// -- Helpers --------------------------------------------------------------------
// -------------------------------------------------------------------------------

const AVATAR_TONES = [
  'bg-sky-600',
  'bg-emerald-600',
  'bg-violet-600',
  'bg-amber-600',
  'bg-rose-600',
  'bg-teal-600',
]

function displayName(person: { username: string; fullName?: string | null }): string {
  return (person.fullName || person.username || '').trim() || person.username
}

function initials(text: string): string {
  const parts = text.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

function avatarTone(id: number): string {
  return AVATAR_TONES[Math.abs(id) % AVATAR_TONES.length]
}

function formatTime(epochSeconds: number): string {
  if (!epochSeconds) return ''
  return new Date(epochSeconds * 1000).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function conversationTitle(conversation: ChatConversationDTO, myId: number): string {
  const others = conversation.participants.filter((p) => p.idUser !== myId)
  if (conversation.isGroup) {
    if (conversation.chatName) return conversation.chatName
    return others.length ? others.map((p) => displayName(p)).join(', ') : 'Group chat'
  }
  return others[0] ? displayName(others[0]) : 'Chat'
}

// -------------------------------------------------------------------------------
// -- ChatSheet ------------------------------------------------------------------
// -------------------------------------------------------------------------------

export function ChatSheet() {
  const isOpen = useChatStore((s) => s.isOpen)
  const initialConversationId = useChatStore((s) => s.initialConversationId)
  const close = useChatStore((s) => s.close)
  // The staff assistant moved into this sheet — the header Bot button opens it
  // through the shared store the assistant sheet reads.
  const openBotChat = useBotChatStore((s) => s.open)
  const requestCall = useChatCallStore((s) => s.requestCall)
  const me = useAuthStore((s) => s.user)
  const myId = me?.id ?? 0

  // -----------------------------------------------------------------------------
  // -- State
  // -----------------------------------------------------------------------------

  const [conversations, setConversations] = useState<ChatConversationDTO[]>([])
  const [staff, setStaff] = useState<ChatStaffDTO[]>([])
  const [loadingList, setLoadingList] = useState(false)
  const [listError, setListError] = useState<string | null>(null)

  const [activeId, setActiveId] = useState<number | null>(null)
  const [messages, setMessages] = useState<ChatMessageDTO[]>([])
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [messageText, setMessageText] = useState('')
  const [sending, setSending] = useState(false)
  const [threadError, setThreadError] = useState<string | null>(null)

  const [newOpen, setNewOpen] = useState(false)
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [groupName, setGroupName] = useState('')
  const [creating, setCreating] = useState(false)
  const [newError, setNewError] = useState<string | null>(null)

  const lastMessageIdRef = useRef(0)
  const messagesEndRef = useRef<HTMLDivElement | null>(null)

  // -----------------------------------------------------------------------------
  // -- Load conversations + staff when the sheet opens
  // -----------------------------------------------------------------------------

  const refreshConversations = useCallback(async () => {
    try {
      const rows = await getChatConversations()
      setConversations(rows)
    } catch {
      /* keep the last loaded list while polling */
    }
  }, [])

  useEffect(() => {
    if (!isOpen) return
    let alive = true
    setNewOpen(false)
    setNewError(null)
    setListError(null)
    setThreadError(null)
    setActiveId(initialConversationId ?? null)
    setMessages([])
    setMessageText('')
    setLoadingList(true)
    Promise.all([getChatConversations(), getChatStaff()])
      .then(([rows, staffRows]) => {
        if (!alive) return
        setConversations(rows)
        setStaff(staffRows)
      })
      .catch((err) => {
        if (alive) {
          setListError(err instanceof Error ? err.message : 'Could not load chats')
        }
      })
      .finally(() => {
        if (alive) setLoadingList(false)
      })
    return () => {
      alive = false
    }
  }, [isOpen, initialConversationId])

  // Poll the conversation list while the sheet is open (unread badges + previews)
  useEffect(() => {
    if (!isOpen) return
    const timer = window.setInterval(() => {
      void refreshConversations()
    }, 5000)
    return () => window.clearInterval(timer)
  }, [isOpen, refreshConversations])

  // -----------------------------------------------------------------------------
  // -- Load + poll active thread
  // -----------------------------------------------------------------------------

  useEffect(() => {
    if (!isOpen || activeId === null) return
    let alive = true
    lastMessageIdRef.current = 0
    setMessages([])
    setThreadError(null)
    setLoadingMessages(true)

    const loadInitial = async () => {
      try {
        const rows = await getChatMessages(activeId)
        if (!alive) return
        setMessages(rows)
        const lastId = rows.length ? rows[rows.length - 1].idMessage : 0
        lastMessageIdRef.current = lastId
        if (lastId > 0) {
          void markChatRead(activeId, lastId)
            .then(() => refreshConversations())
            .catch(() => {})
        }
      } catch (err) {
        if (alive) {
          setThreadError(err instanceof Error ? err.message : 'Could not load messages')
        }
      } finally {
        if (alive) setLoadingMessages(false)
      }
    }

    const pollNew = async () => {
      if (!alive) return
      try {
        const since = lastMessageIdRef.current
        const rows = await getChatMessages(activeId, since > 0 ? { sinceId: since } : {})
        if (!alive || rows.length === 0) return
        const latestId = rows[rows.length - 1].idMessage
        lastMessageIdRef.current = Math.max(lastMessageIdRef.current, latestId)
        setMessages((prev) => {
          const seen = new Set(prev.map((m) => m.idMessage))
          const fresh = rows.filter((m) => !seen.has(m.idMessage))
          return fresh.length ? [...prev, ...fresh] : prev
        })
        void markChatRead(activeId, latestId).catch(() => {})
      } catch {
        /* keep polling */
      }
    }

    void loadInitial()
    const timer = window.setInterval(() => {
      void pollNew()
    }, 3000)
    return () => {
      alive = false
      window.clearInterval(timer)
    }
  }, [isOpen, activeId, refreshConversations, initialConversationId])

  // Scroll to the newest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ block: 'end' })
  }, [messages, activeId])

  // -----------------------------------------------------------------------------
  // -- Actions
  // -----------------------------------------------------------------------------

  const handleSend = async () => {
    const text = messageText.trim()
    if (!text || activeId === null || sending) return
    setSending(true)
    setThreadError(null)
    try {
      const saved = await sendChatMessage(activeId, text)
      setMessageText('')
      setMessages((prev) =>
        prev.some((m) => m.idMessage === saved.idMessage) ? prev : [...prev, saved],
      )
      lastMessageIdRef.current = Math.max(lastMessageIdRef.current, saved.idMessage)
      void refreshConversations()
    } catch (err) {
      setThreadError(err instanceof Error ? err.message : 'Could not send the message')
    } finally {
      setSending(false)
    }
  }

  const toggleStaff = (idUser: number) => {
    setSelectedIds((prev) =>
      prev.includes(idUser) ? prev.filter((id) => id !== idUser) : [...prev, idUser],
    )
  }

  const handleStartChat = async () => {
    if (selectedIds.length === 0 || creating) return
    setCreating(true)
    setNewError(null)
    try {
      const conversation = await createChatConversation({
        participantIds: selectedIds,
        chatName: selectedIds.length > 1 ? groupName.trim() || undefined : undefined,
      })
      setConversations((prev) =>
        prev.some((c) => c.idConversation === conversation.idConversation)
          ? prev.map((c) =>
              c.idConversation === conversation.idConversation ? conversation : c,
            )
          : [conversation, ...prev],
      )
      setNewOpen(false)
      setSelectedIds([])
      setGroupName('')
      setActiveId(conversation.idConversation)
    } catch (err) {
      setNewError(err instanceof Error ? err.message : 'Could not start the chat')
    } finally {
      setCreating(false)
    }
  }

  // -----------------------------------------------------------------------------
  // -- Derived values
  // -----------------------------------------------------------------------------

  const activeConversation = conversations.find((c) => c.idConversation === activeId) ?? null
  const staffOptions = staff.filter((s) => s.idUser !== myId)
  const inThread = activeId !== null && !newOpen
  // 1:1 conversations only — audio calls are peer-to-peer (no group calling)
  const callPeer = activeConversation && !activeConversation.isGroup
    ? activeConversation.participants.find((p) => p.idUser !== myId) ?? null
    : null

  // -----------------------------------------------------------------------------
  // -- Render
  // -----------------------------------------------------------------------------

  return (
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) close() }}>
      {/* Sheet for  WR-Chat (staff-only messaging) */}
      <SheetContent
        side="bottom"
        showClose={false}
        className="flex h-[100dvh] max-h-none w-full flex-col gap-0 rounded-none border-0 px-2 pb-2 pt-1"
      >
        <SheetHeader className="shrink-0 border-b px-0 py-0">
          <SheetTitle className="sr-only">WR-Chat</SheetTitle>
          {/* Card for  WR-Chat header */}
          <div className="flex items-center gap-1 rounded-md border border-sky-200 bg-sky-100 px-1 py-1">
            {/* Button for  Back to conversation list */}
            {inThread ? (
              <button
                type="button"
                onClick={() => {
                  setActiveId(null)
                  setMessages([])
                  setThreadError(null)
                }}
                aria-label="Back to chats"
                className="inline-flex h-8 w-8 items-center justify-center rounded text-sky-800 active:bg-sky-200"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            ) : null}
            <MessagesSquare className="ml-0.5 h-4 w-4 shrink-0 text-sky-700" />
            {/* Button for  Staff assistant (moved from the shell toolbar; opens above WR-Chat) */}
            <button
              type="button"
              onClick={openBotChat}
              aria-label="WasRef staff assistant"
              title="WasRef staff assistant"
              className="inline-flex h-8 w-8 items-center justify-center rounded text-sky-800 active:bg-sky-200"
            >
              <Bot className="h-4 w-4" />
            </button>
            {/* Label for  WR-Chat title */}
            <div className="min-w-0 flex-1 truncate text-sm font-semibold text-sky-900">
              {inThread && activeConversation
                ? conversationTitle(activeConversation, myId)
                : 'WR-Chat'}
            </div>
            {/* Button for  Audio call (1:1 chats only) */}
            {inThread && activeConversation && callPeer ? (
              <button
                type="button"
                onClick={() =>
                  requestCall({
                    idConversation: activeConversation.idConversation,
                    calleeId: callPeer.idUser,
                    calleeName: displayName(callPeer),
                  })
                }
                aria-label={`Audio call ${displayName(callPeer)}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded text-emerald-700 active:bg-sky-200"
              >
                <Phone className="h-4 w-4" />
              </button>
            ) : null}
            {/* Button for  New chat / group */}
            {!inThread ? (
              <button
                type="button"
                onClick={() => {
                  setNewOpen((v) => !v)
                  setNewError(null)
                }}
                aria-label="New chat"
                className="inline-flex h-8 w-8 items-center justify-center rounded text-sky-800 active:bg-sky-200"
              >
                <MessageSquarePlus className="h-4 w-4" />
              </button>
            ) : null}
            {/* Button for  Close WR-Chat */}
            <button
              type="button"
              onClick={close}
              aria-label="Close WR-Chat"
              className="inline-flex h-8 w-8 items-center justify-center rounded text-sky-800 active:bg-sky-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </SheetHeader>

        {/* ================================================================== */}
        {/* New chat view — staff picker                                        */}
        {/* ================================================================== */}
        {newOpen ? (
          <div className="mt-1 flex min-h-0 flex-1 flex-col gap-1">
            {/* Label for  Staff picker */}
            <div className="text-xs font-medium text-gray-600">
              {selectedIds.length > 1
                ? `New group chat — ${selectedIds.length} staff selected`
                : 'New chat — select a staff member'}
            </div>
            {selectedIds.length > 1 ? (
              /* Input for  Group name */
              <input
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Group name (optional)"
                aria-label="Group name"
                className="h-8 w-full rounded-md border border-gray-300 px-2 text-sm outline-none"
              />
            ) : null}
            {/* List for  Staff picker */}
            <div className="min-h-0 flex-1 space-y-1 overflow-y-auto">
              {staffOptions.map((person) => {
                const checked = selectedIds.includes(person.idUser)
                const name = displayName(person)
                return (
                  <button
                    key={person.idUser}
                    type="button"
                    onClick={() => toggleStaff(person.idUser)}
                    className={`flex w-full items-center gap-2 rounded-md border px-2 py-1.5 text-left active:bg-gray-50 ${
                      checked ? 'border-sky-500 bg-sky-50' : 'border-gray-200 bg-white'
                    }`}
                  >
                    <span
                      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${avatarTone(person.idUser)}`}
                    >
                      {initials(name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-gray-800">
                        {name}
                      </span>
                      <span className="block truncate text-[11px] text-gray-500">
                        {person.username}
                        {person.role === 'admin' ? ' · admin' : ''}
                      </span>
                    </span>
                    <span
                      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] font-bold ${
                        checked
                          ? 'border-sky-600 bg-sky-600 text-white'
                          : 'border-gray-300 bg-white text-transparent'
                      }`}
                    >
                      ✓
                    </span>
                  </button>
                )
              })}
              {staffOptions.length === 0 && !loadingList ? (
                <div className="py-4 text-center text-xs text-gray-500">No other staff accounts.</div>
              ) : null}
            </div>
            {/* Card for  New chat error */}
            {newError ? <AibCardError error={newError} /> : null}
            {/* Button for  Start chat */}
            <button
              type="button"
              onClick={() => void handleStartChat()}
              disabled={creating || selectedIds.length === 0}
              className="h-9 w-full rounded-md bg-sky-600 text-sm font-semibold text-white active:bg-sky-700 disabled:opacity-50"
            >
              {creating
                ? 'Starting…'
                : selectedIds.length > 1
                  ? `Start group chat (${selectedIds.length})`
                  : 'Start chat'}
            </button>
          </div>
        ) : activeId !== null ? (
          /* ================================================================== */
          /* Thread view                                                          */
          /* ================================================================== */
          <div className="flex min-h-0 flex-1 flex-col gap-1 pt-1">
            {/* List for  Messages */}
            <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto rounded-md bg-gray-50 p-2">
              {loadingMessages ? (
                <div className="py-4 text-center text-xs text-gray-500">Loading messages…</div>
              ) : null}
              {!loadingMessages && messages.length === 0 ? (
                <div className="py-4 text-center text-xs text-gray-500">
                  No messages yet — say hello.
                </div>
              ) : null}
              {messages.map((message) => {
                const own = message.idUser === myId
                const senderName = displayName({
                  username: message.username,
                  fullName: message.fullName,
                })
                return (
                  <div
                    key={message.idMessage}
                    className={`flex ${own ? 'justify-end' : 'justify-start'}`}
                  >
                    {/* Bubble for  Chat message */}
                    <div
                      className={`max-w-[85%] rounded-lg px-2 py-1 shadow-sm ${
                        own
                          ? 'bg-sky-600 text-white'
                          : 'border border-gray-200 bg-white text-gray-800'
                      }`}
                    >
                      {(!own || activeConversation?.isGroup) ? (
                        <div
                          className={`text-[10px] font-semibold ${
                            own ? 'text-sky-100' : 'text-gray-500'
                          }`}
                        >
                          {senderName}
                        </div>
                      ) : null}
                      <div className="whitespace-pre-wrap break-words text-sm">{message.message}</div>
                      <div
                        className={`text-right text-[10px] ${
                          own ? 'text-sky-100' : 'text-gray-400'
                        }`}
                      >
                        {formatTime(message.createdAt)}
                      </div>
                    </div>
                  </div>
                )
              })}
              <div ref={messagesEndRef} />
            </div>
            {/* Card for  Thread error */}
            {threadError ? <AibCardError error={threadError} /> : null}
            {/* Row for  Message composer */}
            <div className="flex items-center gap-1">
              {/* Input for  Chat message */}
              <input
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="Type a message…"
                aria-label="Chat message"
                className="h-9 min-w-0 flex-1 rounded-md border border-gray-300 px-2 text-sm outline-none"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    void handleSend()
                  }
                }}
              />
              {/* Button for  Send message */}
              <button
                type="button"
                onClick={() => void handleSend()}
                disabled={sending || !messageText.trim()}
                aria-label="Send message"
                className="inline-flex h-9 w-10 items-center justify-center rounded-md bg-sky-600 text-white active:bg-sky-700 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          /* ================================================================== */
          /* Conversation list view                                               */
          /* ================================================================== */
          <div className="mt-1 flex min-h-0 flex-1 flex-col gap-1">
            {/* Card for  List error */}
            {listError ? <AibCardError error={listError} /> : null}
            {loadingList ? (
              <div className="py-4 text-center text-xs text-gray-500">Loading chats…</div>
            ) : null}
            {/* List for  Conversations */}
            <div className="min-h-0 flex-1 space-y-1 overflow-y-auto">
              {conversations.map((conversation) => {
                const title = conversationTitle(conversation, myId)
                return (
                  <button
                    key={conversation.idConversation}
                    type="button"
                    onClick={() => setActiveId(conversation.idConversation)}
                    className="flex w-full items-center gap-2 rounded-md border border-gray-200 bg-white px-2 py-1.5 text-left active:bg-gray-50"
                  >
                    {/* Avatar for  Conversation */}
                    <span
                      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
                        conversation.isGroup
                          ? 'bg-sky-700'
                          : avatarTone(conversation.idConversation)
                      }`}
                    >
                      {conversation.isGroup ? <Users className="h-4 w-4" /> : initials(title)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-1">
                        <span className="truncate text-sm font-semibold text-gray-800">
                          {title}
                        </span>
                        <span className="shrink-0 text-[10px] text-gray-400">
                          {conversation.lastMessage
                            ? formatTime(conversation.lastMessage.createdAt)
                            : ''}
                        </span>
                      </span>
                      <span className="flex items-center justify-between gap-1">
                        <span className="truncate text-xs text-gray-500">
                          {conversation.lastMessage
                            ? `${conversation.lastMessage.idUser === myId ? 'You: ' : ''}${conversation.lastMessage.message}`
                            : 'No messages yet'}
                        </span>
                        {conversation.unreadCount > 0 ? (
                          <span className="shrink-0 rounded-full bg-sky-600 px-1.5 text-[10px] font-bold text-white">
                            {conversation.unreadCount}
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </button>
                )
              })}
              {!loadingList && conversations.length === 0 ? (
                <div className="py-6 text-center text-sm text-gray-500">
                  No chats yet — tap New chat to message staff.
                </div>
              ) : null}
            </div>
          </div>
        )}

        {/* Sheet for  Staff assistant (opened by the header Bot button, above WR-Chat) */}
        <BotChatSheet />
      </SheetContent>
    </Sheet>
  )
}
