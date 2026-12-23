//#region api/src/slices/Bot/Bot.tools.ts
/**
 * Read-only tools for the WasRef staff assistant.
 *
 * The model may look things up, but it can never write: every query here is a
 * SELECT against the same D1 database the API uses, results are trimmed to a
 * handful of columns/rows, and all writes stay on the propose-then-confirm path
 * in `Bot.router.ts` + the web review card.
 *
 * Every tool takes untrusted arguments (they come from the model), so each one
 * validates with zod, clamps limits, and binds values as SQL parameters.
 */
//#endregion

import { z } from 'zod'
import { client } from '../../db/dbcontext.js'

// -- Executor ----------------------------------------------------------------

export type BotSqlExecutor = (sql: string, args: unknown[]) => Promise<Record<string, any>[]>

/** Default executor: the runtime-swapped libsql/D1 client (`setD1` in worker.ts). */
export const defaultBotSqlExecutor: BotSqlExecutor = async (sql, args) => {
  if (!client) throw new Error('The database is not available in this runtime.')
  const result = await client.execute({ sql, args })
  return (result.rows ?? []) as Record<string, any>[]
}

// -- Shared argument helpers -------------------------------------------------

const MAX_ROWS = 25

function clampLimit(value: number | undefined, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.min(Math.max(Math.trunc(value), 1), MAX_ROWS)
}

/** Accepts 20261204 or "2026-12-04" and normalises both to YYYYMMDD. */
const iddSchema = z.preprocess((value) => {
  if (typeof value !== 'string') return value
  const trimmed = value.trim()
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? Number(trimmed.replace(/-/g, '')) : trimmed
}, z.coerce.number().int().min(19000101).max(29991231))

// Accepts any sane number and clamps down to MAX_ROWS: a model asking for 500
// rows should get a short list, not a validation error.
const limitSchema = z.coerce.number().int().min(1).max(1000).optional()

const searchArgsSchema = z.object({
  query: z.string().trim().min(1).max(120),
  limit: limitSchema,
})

const countCustomersArgsSchema = z.object({
  filter: z.enum(['all', 'work', 'sale', 'bulk', 'parts']).optional(),
  city: z.string().trim().max(80).optional(),
})

const getCustomerArgsSchema = z.object({
  idCustomer: z.coerce.number().int().positive(),
})

const searchWorkOrdersArgsSchema = z.object({
  customerId: z.coerce.number().int().positive().optional(),
  customerName: z.string().trim().max(120).optional(),
  activeOnly: z.coerce.boolean().optional(),
  fromIdd: iddSchema.optional(),
  toIdd: iddSchema.optional(),
  limit: limitSchema,
})

const getWorkOrderArgsSchema = z.object({
  idWork: z.coerce.number().int().positive(),
})

const dayTotalsArgsSchema = z.object({
  idDate: iddSchema.optional(),
})

const emptyArgsSchema = z.object({})

// -- Tool catalogue ----------------------------------------------------------

const CUSTOMER_NAME_SQL = `TRIM(COALESCE(NULLIF(TRIM(c.CustomerName), ''), COALESCE(c.FirstName, '') || ' ' || COALESCE(c.LastName, '')))`

export interface BotToolDefinition {
  name: string
  description: string
  parameters: Record<string, unknown>
  parse: (args: unknown) => z.ZodSafeParseResult<any>
  run: (args: any, exec: BotSqlExecutor) => Promise<unknown>
}

export const BOT_READ_TOOL_DEFINITIONS: BotToolDefinition[] = [
  {
    name: 'count_customers',
    description: 'Count customer records. Use for questions like "how many customers do we have". Optional filter by service flag or city.',
    parameters: {
      type: 'object',
      properties: {
        filter: { type: 'string', enum: ['all', 'work', 'sale', 'bulk', 'parts'], description: 'Service flag to count; omit for every customer.' },
        city: { type: 'string', description: 'Exact city name to count within.' },
      },
      additionalProperties: false,
    },
    parse: (args) => countCustomersArgsSchema.safeParse(args),
    run: async (args, exec) => {
      const clauses: string[] = []
      const params: unknown[] = []
      const flags: Record<string, string> = { work: 'Work', sale: 'Sale', bulk: 'Bulk', parts: 'Parts' }
      const filter = args.filter ?? 'all'
      if (filter !== 'all') clauses.push(`${flags[filter]} = 1`)
      if (args.city) {
        clauses.push(`LOWER(TRIM(COALESCE(City, ''))) = LOWER(?)`)
        params.push(args.city)
      }
      const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''
      const rows = await exec(`SELECT COUNT(*) AS total FROM Com_Customer ${where}`, params)
      return { filter, city: args.city ?? null, total: Number(rows[0]?.total ?? 0) }
    },
  },
  {
    name: 'search_customers',
    description: 'Find customers by name, phone, city or numeric ID. Returns id, name, phones, city and work-order count.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Name, phone, city or customer ID to search for.' },
        limit: { type: 'integer', description: `How many matches to return (1-${MAX_ROWS}, default 8).` },
      },
      required: ['query'],
      additionalProperties: false,
    },
    parse: (args) => searchArgsSchema.safeParse(args),
    run: async (args, exec) => {
      const limit = clampLimit(args.limit, 8)
      const term = String(args.query).trim()
      const like = `%${term}%`
      const idMatch = /^\d+$/.test(term) ? Number(term) : -1
      const rows = await exec(
        `SELECT c.IDCustomer AS id, ${CUSTOMER_NAME_SQL} AS name,
                c.Phone1 AS phone1, c.Phone2 AS phone2, c.City AS city,
                (SELECT COUNT(*) FROM Work_Work w WHERE w.IDCustomer = c.IDCustomer) AS workOrders
         FROM Com_Customer c
         WHERE c.IDCustomer = ? OR c.FirstName LIKE ? OR c.LastName LIKE ?
            OR c.Phone1 LIKE ? OR c.Phone2 LIKE ? OR c.City LIKE ?
         ORDER BY name
         LIMIT ?`,
        [idMatch, like, like, like, like, like, limit],
      )
      return { matches: rows.length, customers: rows }
    },
  },
  {
    name: 'get_customer',
    description: 'Load one customer by ID with contact details plus work-order totals (amounts, paid, credit).',
    parameters: {
      type: 'object',
      properties: {
        idCustomer: { type: 'integer', description: 'Customer ID (Com_Customer.IDCustomer).' },
      },
      required: ['idCustomer'],
      additionalProperties: false,
    },
    parse: (args) => getCustomerArgsSchema.safeParse(args),
    run: async (args, exec) => {
      const rows = await exec(
        `SELECT IDCustomer AS id, FirstName AS firstName, LastName AS lastName,
                Phone1 AS phone1, Phone2 AS phone2, City AS city, Address AS address,
                Country AS country, Email AS email, Mark AS mark,
                Sale AS sale, Work AS work, Parts AS parts, Bulk AS bulk
         FROM Com_Customer WHERE IDCustomer = ?`,
        [args.idCustomer],
      )
      if (rows.length === 0) return { found: false, idCustomer: args.idCustomer }
      const stats = await exec(
        `SELECT COUNT(*) AS orders,
                COALESCE(SUM(CASE WHEN Finalized = 0 THEN 1 ELSE 0 END), 0) AS activeOrders,
                COALESCE(SUM(Final_Amount), 0) AS totalAmount,
                COALESCE(SUM(Work_Paid), 0) AS totalPaid,
                COALESCE(SUM(Work_Credit), 0) AS credit
         FROM Work_Work WHERE IDCustomer = ?`,
        [args.idCustomer],
      )
      return { found: true, customer: rows[0], workOrders: stats[0] ?? {} }
    },
  },
  {
    name: 'search_work_orders',
    description: 'List work orders (newest first) with customer, status, stage, total, paid and credit. Filter by customer, active-only, or date range.',
    parameters: {
      type: 'object',
      properties: {
        customerId: { type: 'integer', description: 'Only orders for this customer ID.' },
        customerName: { type: 'string', description: 'Only orders whose customer name contains this text.' },
        activeOnly: { type: 'boolean', description: 'True = unfinished orders only (Finalized = 0).' },
        fromIdd: { type: 'string', description: 'Earliest order date, YYYY-MM-DD or YYYYMMDD.' },
        toIdd: { type: 'string', description: 'Latest order date, YYYY-MM-DD or YYYYMMDD.' },
        limit: { type: 'integer', description: `How many orders to return (1-${MAX_ROWS}, default 10).` },
      },
      additionalProperties: false,
    },
    parse: (args) => searchWorkOrdersArgsSchema.safeParse(args),
    run: async (args, exec) => {
      const limit = clampLimit(args.limit, 10)
      const clauses: string[] = []
      const params: unknown[] = []
      if (args.customerId) {
        clauses.push('w.IDCustomer = ?')
        params.push(args.customerId)
      }
      if (args.customerName) {
        clauses.push(`(COALESCE(c.FirstName, '') || ' ' || COALESCE(c.LastName, '')) LIKE ?`)
        params.push(`%${args.customerName}%`)
      }
      if (args.activeOnly) clauses.push('w.Finalized = 0')
      if (args.fromIdd) {
        clauses.push('w.IDD >= ?')
        params.push(args.fromIdd)
      }
      if (args.toIdd) {
        clauses.push('w.IDD <= ?')
        params.push(args.toIdd)
      }
      params.push(limit)
      const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''
      const rows = await exec(
        `SELECT w.IDWork AS id, w.Bill_No AS billNo, w.IDD AS idd,
                w.Date_Order AS dateOrder, w.Time_Order AS timeOrder,
                c.IDCustomer AS customerId, ${CUSTOMER_NAME_SQL} AS customer,
                st.Label AS status, sg.Label AS stage,
                w.Final_Amount AS total, w.Work_Paid AS paid, w.Work_Credit AS credit,
                w.Finalized AS finalized
         FROM Work_Work w
         JOIN Com_Customer c ON c.IDCustomer = w.IDCustomer
         LEFT JOIN Work_Status st ON st.IDStatus = w.IDStatus
         LEFT JOIN Work_Stage sg ON sg.IDStage = w.IDStage
         ${where}
         ORDER BY w.IDWork DESC
         LIMIT ?`,
        params,
      )
      return { returnsNewestFirst: true, returned: rows.length, orders: rows }
    },
  },
  {
    name: 'get_work_order',
    description: 'Load one work order by ID with its line items and payments.',
    parameters: {
      type: 'object',
      properties: {
        idWork: { type: 'integer', description: 'Work order ID (Work_Work.IDWork).' },
      },
      required: ['idWork'],
      additionalProperties: false,
    },
    parse: (args) => getWorkOrderArgsSchema.safeParse(args),
    run: async (args, exec) => {
      const master = await exec(
        `SELECT w.IDWork AS id, w.Bill_No AS billNo, w.IDD AS idd, w.IDPaid AS idPaid,
                w.Date_Order AS dateOrder, w.Time_Order AS timeOrder,
                c.IDCustomer AS customerId, ${CUSTOMER_NAME_SQL} AS customer,
                st.Label AS status, sg.Label AS stage,
                w.Work_Amount AS amount, w.Vat_Amount AS vat, w.Discount AS discount,
                w.Final_Amount AS total, w.Work_Paid AS paid, w.Work_Credit AS credit,
                w.Finalized AS finalized
         FROM Work_Work w
         JOIN Com_Customer c ON c.IDCustomer = w.IDCustomer
         LEFT JOIN Work_Status st ON st.IDStatus = w.IDStatus
         LEFT JOIN Work_Stage sg ON sg.IDStage = w.IDStage
         WHERE w.IDWork = ?`,
        [args.idWork],
      )
      if (master.length === 0) return { found: false, idWork: args.idWork }
      const items = await exec(
        `SELECT Description AS description, Qty AS qty, Rate AS rate,
                AmountSub AS amount, DiscountSub AS discount, VatSub AS vat
         FROM Work_WorkSub WHERE IDWork = ? ORDER BY IDWorkSub LIMIT 20`,
        [args.idWork],
      )
      const payments = await exec(
        `SELECT IDWorkPayment AS id, PaymentType AS type, Description AS description, Paid AS paid
         FROM Work_Payment WHERE IDWork = ? ORDER BY IDWorkPayment DESC LIMIT 10`,
        [args.idWork],
      )
      return { found: true, order: master[0], items, payments }
    },
  },
  {
    name: 'search_products',
    description: 'Find products by description, model, company, barcode or product code. Returns stock and rates.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Product description, model, company, barcode or code.' },
        limit: { type: 'integer', description: `How many matches to return (1-${MAX_ROWS}, default 8).` },
      },
      required: ['query'],
      additionalProperties: false,
    },
    parse: (args) => searchArgsSchema.safeParse(args),
    run: async (args, exec) => {
      const limit = clampLimit(args.limit, 8)
      const like = `%${String(args.query).trim()}%`
      const rows = await exec(
        `SELECT IDProduct AS id, Description AS description, Barcode AS barcode,
                Stock AS stock, S_Rate AS saleRate, P_Rate AS purchaseRate
         FROM Prod_Products
         WHERE Description LIKE ? OR ModelCompany LIKE ? OR Barcode LIKE ? OR IDP LIKE ?
         ORDER BY Description
         LIMIT ?`,
        [like, like, like, like, limit],
      )
      return { matches: rows.length, products: rows }
    },
  },
  {
    name: 'search_suppliers',
    description: 'Find suppliers by name, phone or city.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Supplier name, phone or city.' },
        limit: { type: 'integer', description: `How many matches to return (1-${MAX_ROWS}, default 8).` },
      },
      required: ['query'],
      additionalProperties: false,
    },
    parse: (args) => searchArgsSchema.safeParse(args),
    run: async (args, exec) => {
      const limit = clampLimit(args.limit, 8)
      const like = `%${String(args.query).trim()}%`
      const rows = await exec(
        `SELECT IDSupplier AS id,
                COALESCE(NULLIF(TRIM(SupplierName), ''), TRIM(COALESCE(FirstName, '') || ' ' || COALESCE(LastName, ''))) AS name,
                Phone1 AS phone1, Phone2 AS phone2, City AS city
         FROM Com_Supplier
         WHERE SupplierName LIKE ? OR FirstName LIKE ? OR LastName LIKE ? OR Phone1 LIKE ? OR City LIKE ?
         ORDER BY name
         LIMIT ?`,
        [like, like, like, like, like, limit],
      )
      return { matches: rows.length, suppliers: rows }
    },
  },
  {
    name: 'list_staff',
    description: 'List staff/resources with their role flags (director, executor, helper, cashier, employee). Use before proposing an order that names a person.',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
    parse: (args) => emptyArgsSchema.safeParse(args ?? {}),
    run: async (_args, exec) => {
      const rows = await exec(
        `SELECT IDResources AS id, ResourceName AS name, Employee AS employee,
                Producer AS producer, Director AS director, Executor AS executor,
                Helper AS helper, Cashier AS cashier, Login AS login
         FROM Com_Resources
         WHERE Show = 1
         ORDER BY ResourceName
         LIMIT 40`,
        [],
      )
      return { staff: rows }
    },
  },
  {
    name: 'list_work_lookups',
    description: 'List the work-order status and stage labels with their IDs.',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
    parse: (args) => emptyArgsSchema.safeParse(args ?? {}),
    run: async (_args, exec) => {
      const statuses = await exec(`SELECT IDStatus AS id, Label AS label FROM Work_Status ORDER BY SortOrder, Label`, [])
      const stages = await exec(`SELECT IDStage AS id, Label AS label FROM Work_Stage ORDER BY SortOrder, Label`, [])
      return { statuses, stages }
    },
  },
  {
    name: 'get_day_totals',
    description: 'Daily business totals (sales, work, purchase, expenses, capital) and cash movement for one IDDate. Use for "today", "yesterday" or a specific date.',
    parameters: {
      type: 'object',
      properties: {
        idDate: { type: 'string', description: 'Day as YYYY-MM-DD or YYYYMMDD; omit for today.' },
      },
      additionalProperties: false,
    },
    parse: (args) => dayTotalsArgsSchema.safeParse(args ?? {}),
    run: async (args, exec) => {
      const idd = args.idDate ?? currentIdd()
      const day = await exec(
        `SELECT IDDate AS idd, "Date" AS dateText,
                Sale_Sale AS sale, Sale_SalePaid AS salePaid, Sale_SaleCost AS saleCost,
                Work_Work AS work, Work_WorkPaid AS workPaid, Work_WorkExp AS workExp,
                Bulk_Sale AS bulkSale, Bulk_SalePaid AS bulkSalePaid,
                Sale_Purchase AS purchase, Sale_PurchasePaid AS purchasePaid,
                Exp_Daily AS expense, Exp_DailyPaid AS expensePaid,
                Emp_Paid AS employeePaid,
                Cap_Debit AS capitalDebit, Cap_Credit AS capitalCredit
         FROM Com_Main WHERE IDDate = ?`,
        [idd],
      )
      const cash = await exec(
        `SELECT Work_Cash AS workCash, Work_ExpPaid AS workExpPaid,
                Sale_Cash AS saleCash, Sale_ExpPaid AS saleExpPaid,
                Exp_DailyPaid AS expDailyPaid, Emp_Paid AS empPaid,
                Cap_DebitPaid AS capDebitPaid, Cap_CreditCash AS capCreditCash
         FROM Com_MainCash WHERE IDPaid = ?`,
        [idd],
      )
      return { idd, totals: day[0] ?? null, cash: cash[0] ?? null }
    },
  },
]

/** Model-facing tool schemas (name + description + JSON Schema parameters). */
export const BOT_READ_TOOLS = BOT_READ_TOOL_DEFINITIONS.map(({ name, description, parameters }) => ({
  name,
  description,
  parameters,
}))

const READ_TOOL_INDEX = new Map(BOT_READ_TOOL_DEFINITIONS.map((tool) => [tool.name, tool]))

export function isBotReadTool(name: string): boolean {
  return READ_TOOL_INDEX.has(name)
}

// -- Call targets ------------------------------------------------------------
// "Call customer 4444" is an ACTION the phone performs, not a chat answer. The
// model only names the customer; the phone numbers always come from the record,
// so the assistant can never invent or mistype a number.

export interface BotCallTarget {
  found: true
  customerId: number
  customerName: string
  phones: { label: string; value: string }[]
}

export interface BotCallTargetMissing {
  found: false
  reason: 'not_found' | 'ambiguous' | 'no_phone'
  message: string
  /** Other customers with a similar name, for a "which one?" question. */
  candidates?: { id: number; name: string }[]
}

export type BotCallResolution = BotCallTarget | BotCallTargetMissing

const callTargetArgsSchema = z.object({
  idCustomer: z.coerce.number().int().positive().optional(),
  customerName: z.string().trim().min(1).max(120).optional(),
})

const CALL_CUSTOMER_SQL = `SELECT IDCustomer AS id,
         TRIM(COALESCE(NULLIF(TRIM(CustomerName), ''), COALESCE(FirstName, '') || ' ' || COALESCE(LastName, ''))) AS name,
         Phone1 AS phone1, Phone2 AS phone2
  FROM Com_Customer`

/** Canonical key mirroring the dialer's `phoneKey`: drops 00971 / 971 / local 0. */
function callPhoneKey(value: string): string {
  let digits = value.replace(/\D/g, '')
  if (digits.startsWith('00971')) digits = digits.slice(2)
  if (digits.startsWith('971')) digits = digits.slice(3)
  else if (digits.startsWith('0')) digits = digits.slice(1)
  return digits
}

function callPhonesOf(row: Record<string, any>): { label: string; value: string }[] {
  const phones: { label: string; value: string }[] = []
  const seen = new Set<string>()
  for (const [label, raw] of [['Phone 1', row.phone1], ['Phone 2', row.phone2]] as const) {
    const value = typeof raw === 'string' ? raw.trim() : ''
    if (value.replace(/\D/g, '').length < 3) continue
    const key = callPhoneKey(value)
    if (!key || seen.has(key)) continue
    seen.add(key)
    phones.push({ label, value })
  }
  return phones
}

/** Customers whose name contains the term — the "which one?" candidates. */
export async function findCustomersByName(
  term: string,
  exec: BotSqlExecutor = defaultBotSqlExecutor,
  limit = 8,
): Promise<{ id: number; name: string }[]> {
  const like = `%${term.trim()}%`
  const rows = await exec(
    `SELECT IDCustomer AS id,
            TRIM(COALESCE(NULLIF(TRIM(CustomerName), ''), COALESCE(FirstName, '') || ' ' || COALESCE(LastName, ''))) AS name
     FROM Com_Customer
     WHERE COALESCE(FirstName, '') LIKE ? OR COALESCE(LastName, '') LIKE ?
        OR COALESCE(CustomerName, '') LIKE ?
     ORDER BY name
     LIMIT ?`,
    [like, like, like, Math.min(limit, MAX_ROWS)],
  )
  return rows.map((row) => ({ id: Number(row.id), name: String(row.name ?? `Customer #${row.id}`) }))
}

/** Build the call resolution for one customer id. */
async function callTargetFromId(id: number, exec: BotSqlExecutor): Promise<BotCallResolution> {
  const rows = await exec(`${CALL_CUSTOMER_SQL} WHERE IDCustomer = ?`, [id])
  const row = rows[0]
  if (!row) return { found: false, reason: 'not_found', message: `No customer with ID ${id}.` }
  const phones = callPhonesOf(row)
  if (phones.length === 0) {
    return { found: false, reason: 'no_phone', message: `${row.name} (#${row.id}) has no phone number saved, so there is nothing to call.` }
  }
  return { found: true, customerId: Number(row.id), customerName: String(row.name ?? `Customer #${row.id}`), phones }
}

/**
 * Resolve the customer to call and read the numbers from `Com_Customer`.
 * Accepts an ID or a name; a near-miss returns the matching customers so the
 * caller can ask "which one?" instead of guessing.
 */
export async function resolveCallTarget(
  rawArgs: unknown,
  exec: BotSqlExecutor = defaultBotSqlExecutor,
): Promise<BotCallResolution> {
  const parsed = callTargetArgsSchema.safeParse(rawArgs ?? {})
  if (!parsed.success || (!parsed.data.idCustomer && !parsed.data.customerName)) {
    return { found: false, reason: 'not_found', message: 'I need a customer ID or the exact customer name to show the call button.' }
  }

  if (parsed.data.idCustomer) return callTargetFromId(parsed.data.idCustomer, exec)

  const name = parsed.data.customerName as string
  const rows = await exec(
    `${CALL_CUSTOMER_SQL}
     WHERE TRIM(LOWER(TRIM(COALESCE(NULLIF(TRIM(CustomerName), ''), COALESCE(FirstName, '') || ' ' || COALESCE(LastName, ''))))) = LOWER(?)
     LIMIT 3`,
    [name],
  )
  if (rows.length === 1) {
    return callTargetFromId(Number(rows[0].id), exec)
  }
  if (rows.length > 1) {
    const candidates = rows.map((row) => ({ id: Number(row.id), name: String(row.name ?? `Customer #${row.id}`) }))
    return { found: false, reason: 'ambiguous', message: `More than one customer is named "${name}". Ask which one by ID.`, candidates }
  }

  // No exact match: offer the near-by names so the staff member can pick one.
  const candidates = await findCustomersByName(name, exec)
  if (candidates.length === 1) return callTargetFromId(candidates[0].id, exec)
  if (candidates.length > 1) {
    return { found: false, reason: 'ambiguous', message: `${candidates.length} customers match "${name}". Ask which one by ID.`, candidates }
  }
  return { found: false, reason: 'not_found', message: `No customer named "${name}".` }
}

// -- Execution ---------------------------------------------------------------

export interface BotReadToolSuccess {
  ok: true
  tool: string
  args: unknown
  data: unknown
}

export interface BotReadToolFailure {
  ok: false
  tool: string
  args: unknown
  error: string
}

export type BotReadToolOutcome = BotReadToolSuccess | BotReadToolFailure

/** Today's IDD (YYYYMMDD) in the app's timezone (Asia/Dubai). */
export function currentIdd(now: Date = new Date()): number {
  const stamp = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dubai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
  return Number(stamp.replace(/-/g, ''))
}

/** Today's date as YYYY-MM-DD in the app's timezone (Asia/Dubai). */
export function currentIsoDate(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dubai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

/**
 * Validate and run one read tool. Never throws: the model gets a readable error
 * so it can correct itself or tell the user what is missing.
 */
export async function runBotReadTool(
  name: string,
  rawArgs: unknown,
  exec: BotSqlExecutor = defaultBotSqlExecutor,
): Promise<BotReadToolOutcome> {
  const tool = READ_TOOL_INDEX.get(name)
  if (!tool) return { ok: false, tool: name, args: rawArgs, error: 'Unknown tool.' }

  const parsed = tool.parse(rawArgs ?? {})
  if (!parsed.success) {
    const detail = parsed.error.issues.map((issue) => `${issue.path.join('.') || 'arguments'}: ${issue.message}`).join('; ')
    return { ok: false, tool: name, args: rawArgs, error: `Invalid arguments — ${detail}.` }
  }

  try {
    const data = await tool.run(parsed.data, exec)
    return { ok: true, tool: name, args: parsed.data, data }
  } catch (cause) {
    return { ok: false, tool: name, args: rawArgs, error: cause instanceof Error ? cause.message : 'Query failed.' }
  }
}
