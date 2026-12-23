import { z } from 'zod'

const optionalText = z.string().trim().max(200).nullable().optional()

export const addCustomerProposalSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: optionalText,
  phone1: z.string().trim().max(50).nullable().optional(),
  phone2: z.string().trim().max(50).nullable().optional(),
  city: z.string().trim().max(100).nullable().optional(),
  address: z.string().trim().max(300).nullable().optional(),
  email: z.string().trim().max(200).nullable().optional(),
}).strict()

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value
}, 'Use a valid YYYY-MM-DD date')

const time24h = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/)

export const addOrderProposalSchema = z.object({
  customerName: z.string().trim().min(1).max(200),
  customerPhone: z.string().trim().max(50).optional(),
  billNo: z.string().trim().max(100).nullable().optional(),
  dateOrder: isoDate.optional(),
  timeOrder: time24h.optional(),
}).strict()

export const dialCustomerProposalSchema = z.object({
  customerId: z.number().int().positive(),
  customerName: z.string().trim().min(1).max(200),
  phones: z.array(z.object({
    label: z.string().trim().min(1).max(40),
    value: z.string().trim().min(3).max(60),
  }).strict()).min(1).max(3),
}).strict()

export const botProposalSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('add_customer'), input: addCustomerProposalSchema }).strict(),
  z.object({ type: z.literal('add_order'), input: addOrderProposalSchema }).strict(),
  z.object({ type: z.literal('dial_customer'), input: dialCustomerProposalSchema }).strict(),
])

export type BotProposal = z.infer<typeof botProposalSchema>

export const BOT_TOOLS = [
  {
    name: 'propose_add_customer',
    description: 'Draft a new Work customer from details the user gave. This only proposes a draft; it does not save it.',
    parameters: {
      type: 'object',
      properties: {
        firstName: { type: 'string', description: 'The customer name exactly as the user wrote it, including every part (e.g. "Ahmed Ali Khan" stays whole); required.' },
        lastName: { type: 'string', description: 'Only when the user explicitly separates a family name; otherwise omit it.' },
        phone1: { type: 'string', description: 'Primary phone exactly as the user provided it.' },
        phone2: { type: 'string', description: 'Secondary phone exactly as the user provided it.' },
        city: { type: 'string', description: 'City when provided.' },
        address: { type: 'string', description: 'Address when provided.' },
        email: { type: 'string', description: 'Email when provided.' },
      },
      required: ['firstName'],
      additionalProperties: false,
    },
  },
  {
    name: 'propose_add_order',
    description: 'Draft a new work order for an existing customer. Use the exact customer name from the user; never invent IDs or dates.',
    parameters: {
      type: 'object',
      properties: {
        customerName: { type: 'string', description: 'Exact existing customer name mentioned by the user; required.' },
        customerPhone: { type: 'string', description: 'Phone number only when needed to distinguish customers with the same exact name.' },
        billNo: { type: 'string', description: 'Bill number only when the user provided one.' },
        dateOrder: { type: 'string', description: 'Appointment date as YYYY-MM-DD, only if given by the user.' },
        timeOrder: { type: 'string', description: 'Appointment time as 24-hour HH:mm, only if given by the user.' },
      },
      required: ['customerName'],
      additionalProperties: false,
    },
  },
  {
    name: 'propose_call_customer',
    description: 'Show a tap-to-call card for an existing customer. Use whenever the staff member asks to call a customer. Pass only the customer ID (preferred) or the exact customer name — the app reads the phone numbers from the customer record, so never type a phone number yourself.',
    parameters: {
      type: 'object',
      properties: {
        idCustomer: { type: 'integer', description: 'Customer ID (Com_Customer.IDCustomer) when known; preferred.' },
        customerName: { type: 'string', description: 'Exact customer name, only when the ID is unknown.' },
      },
      additionalProperties: false,
    },
  },
]

export interface NormalizedBotReply {
  reply: string
  proposal: BotProposal | null
}

export interface ParsedBotToolCall {
  name: string
  args: unknown
}

/** Text the model answered with (Workers AI `response` or OpenAI-style message content). */
export function botModelText(raw: unknown): string {
  const result = raw && typeof raw === 'object' ? raw as Record<string, any> : {}
  const message = result.choices?.[0]?.message
  return typeof result.response === 'string'
    ? result.response
    : typeof message?.content === 'string' ? message.content : ''
}

/** Tool calls of a model reply, whatever dialect the runtime used (Workers AI or OpenAI-style). */
export function parseBotToolCalls(raw: unknown): ParsedBotToolCall[] {
  const result = raw && typeof raw === 'object' ? raw as Record<string, any> : {}
  const message = result.choices?.[0]?.message
  const calls = Array.isArray(result.tool_calls)
    ? result.tool_calls
    : Array.isArray(message?.tool_calls) ? message.tool_calls : []

  return calls.map((call: any) => {
    const rawArgs = call?.arguments ?? call?.function?.arguments
    let args: unknown = rawArgs
    if (typeof rawArgs === 'string') {
      try {
        args = JSON.parse(rawArgs)
      } catch {
        args = null
      }
    }
    return { name: String(call?.name ?? call?.function?.name ?? ''), args }
  })
}

/** Normalize Workers AI / OpenAI-compatible responses and reject ambiguous or invalid write proposals. */
export function normalizeBotModelReply(raw: unknown): NormalizedBotReply {
  const content = botModelText(raw)
  const calls = parseBotToolCalls(raw)

  if (calls.length === 0) return { reply: content, proposal: null }
  if (calls.length !== 1) {
    return { reply: 'Please ask for one action at a time so I can check each draft.', proposal: null }
  }

  const call = calls[0]
  const name = call.name
  const args = call.args

  if (typeof args !== 'object' || args === null) {
    return { reply: content || 'I could not read that draft. Please restate the details.', proposal: null }
  }

  if (name === 'propose_add_customer') {
    const parsed = addCustomerProposalSchema.safeParse(args)
    if (!parsed.success) {
      return { reply: content || 'I could not make a safe customer draft. Please provide the customer name.', proposal: null }
    }
    return { reply: content, proposal: { type: 'add_customer', input: parsed.data } }
  }

  if (name === 'propose_add_order') {
    const parsed = addOrderProposalSchema.safeParse(args)
    if (!parsed.success) {
      return { reply: content || 'I could not make a safe order draft. Please provide an exact customer name.', proposal: null }
    }
    return { reply: content, proposal: { type: 'add_order', input: parsed.data } }
  }

  return { reply: content || 'I could not make a supported draft.', proposal: null }
}
