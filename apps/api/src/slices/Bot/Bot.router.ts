//#region api/src/slices/Bot/Bot.router.ts
/**
 * Staff chat assistant API.
 *
 * The model can READ the system (customers, work orders, products, suppliers,
 * staff, lookups, daily totals) through the read tools in `Bot.tools.ts`, which
 * this router executes server-side against D1 and feeds back before the final
 * answer.
 *
 * The model can never write. A write is only ever a *proposal* returned to the
 * browser, and the web review card performs the real create through the normal
 * feature APIs after the staff member presses the confirm button.
 */
//#endregion

import { Hono } from 'hono'
import { z } from 'zod'
import { authMiddleware } from '../../utils/auth.middleware.js'
import {
  BOT_TOOLS,
  botModelText,
  normalizeBotModelReply,
  parseBotToolCalls,
  type BotProposal,
} from './Bot.protocol.js'
import {
  BOT_READ_TOOLS,
  currentIdd,
  currentIsoDate,
  isBotReadTool,
  resolveCallTarget,
  runBotReadTool,
  type BotCallResolution,
  type BotReadToolOutcome,
} from './Bot.tools.js'

export const BOT_MODEL = '@cf/zai-org/glm-4.7-flash'

/** Read-tool round trips allowed per turn; the last round asks for plain text. */
const MAX_TOOL_ROUNDS = 2
/** Guards against a model that asks for many queries in a single turn. */
const MAX_TOOLS_PER_ROUND = 3
/** Keeps one tool payload from flooding the prompt. */
const MAX_TOOL_RESULT_CHARS = 2500

const SYSTEM_MESSAGE = `You are WasRef AI, the staff assistant for a UAE trading and workshop business.
You can look things up: customers, customer counts, work orders, products, suppliers, staff and their roles, work status/stage labels, and daily business totals. Use the read tools whenever the user asks about existing records, counts, balances or totals, and answer from the returned data. Never claim you cannot see or query records.
Read-tool results arrive as a system note that already contains the data; treat it as the truth for this turn.
When the staff member asks to call a customer, use propose_call_customer with the customer ID (preferred) or the exact customer name. The app then shows a tap-to-call button built from the numbers on the customer record. Never say you cannot make phone calls, and never write a phone number in your reply — the call card shows it.
Use propose_add_customer or propose_add_order only when the user explicitly asks to create one. A proposal is a draft the staff member reviews; never say a record was saved, created or updated. When you propose a draft, add one short sentence describing it.
Never invent names, phone numbers, customer IDs, dates, times, bill numbers, totals or personal data. If required details are missing, ask one short follow-up question. Only one proposed write action per turn.
Copy a customer name exactly as written, every part in order. Put the whole name in firstName and leave lastName empty unless the staff member explicitly says which part is the family name. Never shorten a name, translate it or drop a part of it.
Money amounts are AED — write them as 1,234.00 AED, never with a $ sign.
This chat renders in a narrow phone bubble: answer in plain text with no markdown tables, headings or bold. Use at most three short sentences, or up to five one-line items for a list.`

/** Compose the system block, including today's date and any read-tool data collected this turn. */
function buildSystemMessage(toolNotes: string[]): string {
  const today = `Today is ${currentIsoDate()} (IDD ${currentIdd()}, Asia/Dubai). Use YYYYMMDD or YYYY-MM-DD for day filters; omit the date for "today".`
  const notes = toolNotes.length ? `\n\nRead-tool results (already executed, current data):\n${toolNotes.join('\n')}` : ''
  return `${SYSTEM_MESSAGE}\n\n${today}${notes}`
}

/** Render one tool outcome as a compact note for the model. */
function renderToolOutcome(outcome: BotReadToolOutcome): string {
  const args = outcome.args && typeof outcome.args === 'object' ? JSON.stringify(outcome.args) : '{}'
  if (!outcome.ok) return `- ${outcome.tool}(${args}) -> error: ${outcome.error}`
  let payload: string
  try {
    payload = JSON.stringify(outcome.data)
  } catch {
    payload = String(outcome.data)
  }
  if (payload.length > MAX_TOOL_RESULT_CHARS) payload = `${payload.slice(0, MAX_TOOL_RESULT_CHARS)}…(truncated)`
  return `- ${outcome.tool}(${args}) -> ${payload}`
}

/** Strips markdown emphasis the model may still emit, for the plain chat bubble. */
function toPlainText(value: string): string {
  return value
    .replace(/\r/g, '')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

const chatRequestSchema = z.object({
  messages: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string().trim().min(1).max(3000),
  }).strict()).min(1).max(16),
}).strict()

/**
 * "Call 4444" / "call Mol India" / a bare ID answering an earlier call question.
 * Routing this on the server keeps the tap-to-call card deterministic: the model
 * does not get to decide whether the staff member may place a call.
 */
const CALL_INTENT = /^\s*(?:please\s+)?(?:call|ring|dial|phone)\b[\s:,-]*(.*)$/i

export function parseCallIntent(
  messages: { role: string; content: string }[],
): { idCustomer?: number; customerName?: string } | null {
  const lastUser = [...messages].reverse().find((message) => message.role === 'user')
  if (!lastUser) return null
  const text = lastUser.content.trim()

  const match = text.match(CALL_INTENT)
  if (match) {
    const raw = match[1]
      .replace(/^(?:the\s+)?(?:customer\s+)?(?:id\s*[:#]?\s*)?/i, '')
      .replace(/^[#:\s]+/, '')
      .trim()
    if (!raw) return null
    if (/^\d{1,8}$/.test(raw)) return { idCustomer: Number(raw) }
    return { customerName: raw }
  }

  // A bare ID is an answer to a "which customer?" question when a call was already asked.
  const bareId = text.replace(/^#/, '')
  if (/^\d{1,8}$/.test(bareId) && messages.some((message) => message.role === 'user' && CALL_INTENT.test(message.content))) {
    return { idCustomer: Number(bareId) }
  }

  return null
}

interface BotAI {
  run(model: string, input: Record<string, unknown>): Promise<unknown>
}

interface BotBindings {
  AI?: BotAI
  DB?: unknown
  JWT_SECRET?: string
}

interface BotVariables {
  userId: number
  username: string
  userRole: string
}



/** Injectable read-tool runner so tests never touch D1. */
export interface BotRouterDeps {
  runReadTool?: (name: string, args: unknown) => Promise<BotReadToolOutcome>
  resolveCall?: (args: unknown) => Promise<BotCallResolution>
}

export function createBotRouter(deps: BotRouterDeps = {}) {
  const runReadTool = deps.runReadTool ?? ((name: string, args: unknown) => runBotReadTool(name, args))
  const resolveCall = deps.resolveCall ?? ((args: unknown) => resolveCallTarget(args))
  const router = new Hono<{ Bindings: BotBindings; Variables: BotVariables }>()
  router.use('/*', authMiddleware)
  router.use('/*', async (c, next) => {
    if (!['admin', 'user'].includes(c.get('userRole'))) {
      return c.json({ success: false, error: 'Staff access required' }, 403)
    }
    await next()
  })

  router.post('/chat', async (c) => {
    const body = await c.req.json().catch(() => null)
    const parsed = chatRequestSchema.safeParse(body)
    if (!parsed.success) {
      return c.json({ success: false, error: 'Send up to 16 user/assistant messages, each under 3,000 characters.' }, 400)
    }

    const ai = (c.env as BotBindings | undefined)?.AI
    if (!ai?.run) {
      return c.json({ success: false, error: 'Workers AI is not configured for this runtime.' }, 503)
    }

    try {
      const conversation = [...parsed.data.messages]

      // Deterministic call routing: no model round-trip, so the assistant can never
      // answer "I can't make phone calls" or read out a number instead of a card.
      const callIntent = parseCallIntent(conversation)
      if (callIntent) {
        try {
          const target = await resolveCall(callIntent)
          if (target.found) {
            return c.json({
              success: true,
              data: {
                reply: `Call ${target.customerName}?`,
                proposal: {
                  type: 'dial_customer',
                  input: {
                    customerId: target.customerId,
                    customerName: target.customerName,
                    phones: target.phones,
                  },
                },
              },
            })
          }
          if (target.reason === 'ambiguous' && target.candidates?.length) {
            const list = target.candidates
              .slice(0, 8)
              .map((candidate) => `${candidate.name} — ID ${candidate.id}`)
              .join('\n')
            return c.json({ success: true, data: { reply: `Which customer should I call?\n${list}`, proposal: null } })
          }
          if (target.reason === 'no_phone') {
            return c.json({ success: true, data: { reply: target.message, proposal: null } })
          }
          // not_found: fall through and let the model ask what was meant.
        } catch (error) {
          console.error('[BOT CALL ROUTE ERROR]', error)
        }
      }

      const toolNotes: string[] = []
      let reply = ''
      let proposal: BotProposal | null = null

      for (let round = 0; round <= MAX_TOOL_ROUNDS; round += 1) {
        // The final round runs without tools so the model must commit to an answer.
        const allowTools = round < MAX_TOOL_ROUNDS

        const modelReply = await ai.run(BOT_MODEL, {
          messages: [
            { role: 'system', content: buildSystemMessage(toolNotes) },
            ...conversation,
          ],
          ...(allowTools
            ? {
                tools: [...BOT_TOOLS, ...BOT_READ_TOOLS],
                tool_choice: 'auto',
                parallel_tool_calls: false,
              }
            : {}),
          max_completion_tokens: 800,
          temperature: 0.2,
          user: String(c.get('userId')),
        })

        const readCalls = allowTools
          ? parseBotToolCalls(modelReply).filter((call) => isBotReadTool(call.name)).slice(0, MAX_TOOLS_PER_ROUND)
          : []

        if (readCalls.length > 0) {
          // Keep the model's own words in the transcript, then run every query it asked for.
          const spoken = botModelText(modelReply)
          if (spoken.trim()) conversation.push({ role: 'assistant', content: spoken })
          for (const call of readCalls) {
            toolNotes.push(renderToolOutcome(await runReadTool(call.name, call.args)))
          }
          continue
        }

        // A call request is an ACTION card: the numbers always come from the record.
        const callRequest = allowTools
          ? parseBotToolCalls(modelReply).find((call) => call.name === 'propose_call_customer')
          : undefined
        if (callRequest) {
          const target = await resolveCall(callRequest.args)
          if (target.found) {
            reply = botModelText(modelReply) || `Call ${target.customerName}?`
            proposal = {
              type: 'dial_customer',
              input: {
                customerId: target.customerId,
                customerName: target.customerName,
                phones: target.phones,
              },
            }
            break
          }

          // Unknown / ambiguous customer or no saved number: tell the model and let it ask.
          const spoken = botModelText(modelReply)
          if (spoken.trim()) conversation.push({ role: 'assistant', content: spoken })
          toolNotes.push(`- propose_call_customer(${JSON.stringify(callRequest.args ?? {})}) -> error: ${target.message}`)
          continue
        }

        const normalized = normalizeBotModelReply(modelReply)
        reply = normalized.reply
        proposal = normalized.proposal
        break
      }

      return c.json({
        success: true,
        data: {
          reply: toPlainText(reply)
            || (proposal ? 'Review this draft before saving.' : 'I could not find that. Please ask again with a little more detail.'),
          proposal,
        },
      })
    } catch (error) {
      console.error('[BOT CHAT ERROR]', error)
      return c.json({ success: false, error: 'The assistant could not answer right now. Try again.' }, 502)
    }
  })

  return router
}

const botRouter = createBotRouter()
export default botRouter
