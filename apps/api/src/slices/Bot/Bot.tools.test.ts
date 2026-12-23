import { describe, expect, it } from 'vitest'
import {
  currentIdd,
  currentIsoDate,
  isBotReadTool,
  resolveCallTarget,
  runBotReadTool,
  type BotSqlExecutor,
} from './Bot.tools.js'

/** Records every query and answers with canned rows. */
function fakeExecutor(rows: Record<string, any>[] = []): BotSqlExecutor & { calls: { sql: string; args: unknown[] }[] } {
  const calls: { sql: string; args: unknown[] }[] = []
  const exec = (async (sql: string, args: unknown[]) => {
    calls.push({ sql, args })
    return rows
  }) as BotSqlExecutor & { calls: { sql: string; args: unknown[] }[] }
  exec.calls = calls
  return exec
}

describe('runBotReadTool', () => {
  it('counts every customer when no filter is given', async () => {
    const exec = fakeExecutor([{ total: 4271 }])
    const outcome = await runBotReadTool('count_customers', {}, exec)

    expect(outcome.ok).toBe(true)
    expect(outcome.ok && outcome.data).toMatchObject({ filter: 'all', total: 4271 })
    expect(exec.calls[0].sql).toContain('FROM Com_Customer')
    expect(exec.calls[0].args).toEqual([])
  })

  it('parameterises the service flag and city instead of interpolating them', async () => {
    const exec = fakeExecutor([{ total: 12 }])
    const outcome = await runBotReadTool('count_customers', { filter: 'work', city: 'Dubai' }, exec)

    expect(outcome.ok).toBe(true)
    expect(exec.calls[0].sql).toContain('Work = 1')
    expect(exec.calls[0].sql).toContain('LOWER(TRIM(COALESCE(City, \'\'))) = LOWER(?)')
    expect(exec.calls[0].args).toEqual(['Dubai'])
  })

  it('rejects an unknown filter value', async () => {
    const exec = fakeExecutor([{ total: 0 }])
    const outcome = await runBotReadTool('count_customers', { filter: 'sales' }, exec)

    expect(outcome.ok).toBe(false)
    expect(outcome.ok === false && outcome.error).toContain('Invalid arguments')
    expect(exec.calls).toHaveLength(0)
  })

  it('searches customers by name, phone or numeric id and clamps the limit', async () => {
    const exec = fakeExecutor([{ id: 1012, name: 'Rashid Ali' }])
    const outcome = await runBotReadTool('search_customers', { query: 'Rashid', limit: 500 }, exec)

    expect(outcome.ok).toBe(true)
    const { sql, args } = exec.calls[0]
    expect(sql).toContain('WHERE c.IDCustomer = ?')
    expect(args.slice(0, 6)).toEqual([-1, '%Rashid%', '%Rashid%', '%Rashid%', '%Rashid%', '%Rashid%'])
    expect(args[6]).toBe(25) // clamped to MAX_ROWS
  })

  it('treats a numeric query as a customer id as well', async () => {
    const exec = fakeExecutor([])
    await runBotReadTool('search_customers', { query: '1012' }, exec)
    expect(exec.calls[0].args[0]).toBe(1012)
  })

  it('reports a missing customer rather than inventing one', async () => {
    const exec = fakeExecutor([])
    const outcome = await runBotReadTool('get_customer', { idCustomer: 999999 }, exec)

    expect(outcome.ok).toBe(true)
    expect(outcome.ok && outcome.data).toEqual({ found: false, idCustomer: 999999 })
  })

  it('returns contact details plus work-order totals for an existing customer', async () => {
    const rows = [
      [{ id: 1012, firstName: 'Rashid', work: 1 }],
      [{ orders: 4, activeOrders: 2, totalAmount: 900, totalPaid: 400, credit: 500 }],
    ]
    let call = 0
    const exec = (async () => rows[call++] ?? []) as unknown as BotSqlExecutor
    const outcome = await runBotReadTool('get_customer', { idCustomer: 1012 }, exec)

    expect(outcome.ok && outcome.data).toMatchObject({
      found: true,
      customer: { id: 1012, firstName: 'Rashid' },
      workOrders: { orders: 4, credit: 500 },
    })
  })

  it('normalises ISO dates to YYYYMMDD for day filters', async () => {
    const exec = fakeExecutor([{ idd: 20261204 }])
    await runBotReadTool('get_day_totals', { idDate: '2026-12-04' }, exec)

    expect(exec.calls[0].sql).toContain('FROM Com_Main WHERE IDDate = ?')
    expect(exec.calls[0].args).toEqual([20261204])
  })

  it('defaults day totals to today in the app timezone', async () => {
    const exec = fakeExecutor([])
    await runBotReadTool('get_day_totals', {}, exec)

    const idSoon = currentIdd()
    expect(exec.calls[0].args).toEqual([idSoon])
    expect(exec.calls[1].sql).toContain('FROM Com_MainCash WHERE IDPaid = ?')
  })

  it('exposes status and stage lookups for drafting orders', async () => {
    const rows = [
      [{ id: 1, label: 'Scheduled' }],
      [{ id: 1, label: 'Active' }],
    ]
    let call = 0
    const exec = (async () => rows[call++] ?? []) as unknown as BotSqlExecutor
    const outcome = await runBotReadTool('list_work_lookups', {}, exec)

    expect(outcome.ok && outcome.data).toEqual({
      statuses: [{ id: 1, label: 'Scheduled' }],
      stages: [{ id: 1, label: 'Active' }],
    })
  })

  it('fails softly when the database is unavailable', async () => {
    const exec = (async () => { throw new Error('The database is not available in this runtime.') }) as BotSqlExecutor
    const outcome = await runBotReadTool('list_staff', {}, exec)

    expect(outcome.ok).toBe(false)
    expect(outcome.ok === false && outcome.error).toContain('not available')
  })

  it('rejects unknown tools', async () => {
    const outcome = await runBotReadTool('drop_all_tables', {}, fakeExecutor())
    expect(outcome.ok).toBe(false)
    expect(outcome.ok === false && outcome.error).toBe('Unknown tool.')
  })

  it('never runs a statement that is not a SELECT', async () => {
    const exec = fakeExecutor([])
    for (const tool of ['count_customers', 'search_customers', 'get_customer', 'search_work_orders', 'get_work_order', 'search_products', 'search_suppliers', 'list_staff', 'list_work_lookups', 'get_day_totals']) {
      const args = tool === 'search_work_orders' || tool === 'list_staff' || tool === 'list_work_lookups' || tool === 'get_day_totals'
        ? {}
        : tool === 'search_customers' || tool === 'search_products' || tool === 'search_suppliers'
          ? { query: 'x' }
          : tool === 'get_customer'
            ? { idCustomer: 1 }
            : tool === 'get_work_order'
              ? { idWork: 1 }
              : {}
      await runBotReadTool(tool, args, exec)
    }
    expect(exec.calls.length).toBeGreaterThan(5)
    for (const call of exec.calls) {
      expect(call.sql.trim().toUpperCase().startsWith('SELECT')).toBe(true)
    }
  })
})

describe('isBotReadTool', () => {
  it('accepts the read tools and rejects write proposals', () => {
    expect(isBotReadTool('count_customers')).toBe(true)
    expect(isBotReadTool('list_staff')).toBe(true)
    expect(isBotReadTool('propose_add_customer')).toBe(false)
    expect(isBotReadTool('propose_add_order')).toBe(false)
  })
})

describe('currentIdd / currentIsoDate', () => {
  it('uses the Dubai day, not UTC', () => {
    const lateUtc = new Date('2026-12-04T20:30:00Z') // 00:30 on 2026-12-05 in Dubai
    expect(currentIsoDate(lateUtc)).toBe('2026-12-05')
    expect(currentIdd(lateUtc)).toBe(20261205)
  })
})

describe('resolveCallTarget', () => {
  it('reads both phone numbers from the customer record by ID', async () => {
    const exec = fakeExecutor([{ id: 4444, name: 'Mol India', phone1: '+91 97455 79554', phone2: '052 111 2233' }])
    const target = await resolveCallTarget({ idCustomer: 4444 }, exec)

    expect(target.found).toBe(true)
    expect(target.found && target.phones).toEqual([
      { label: 'Phone 1', value: '+91 97455 79554' },
      { label: 'Phone 2', value: '052 111 2233' },
    ])
    expect(exec.calls[0].sql).toContain('FROM Com_Customer')
    expect(exec.calls[0].sql).toContain('WHERE IDCustomer = ?')
    expect(exec.calls[0].args).toEqual([4444])
  })

  it('drops a duplicate second number', async () => {
    const exec = fakeExecutor([{ id: 7, name: 'Duplicate Phones', phone1: '+971501234567', phone2: '0501234567' }])
    const target = await resolveCallTarget({ idCustomer: 7 }, exec)
    expect(target.found && target.phones).toHaveLength(1)
  })

  it('resolves an exact customer name when the ID is unknown', async () => {
    const exec = fakeExecutor([{ id: 4444, name: 'Mol India', phone1: '+91 97455 79554', phone2: null }])
    const target = await resolveCallTarget({ customerName: 'mol india' }, exec)

    expect(target.found).toBe(true)
    expect(target.found && target.customerId).toBe(4444)
    expect(exec.calls[0].args).toEqual(['mol india'])
  })

  it('refuses to guess between two customers with the same name', async () => {
    const exec = fakeExecutor([
      { id: 1, name: 'Ali', phone1: '0500000001' },
      { id: 2, name: 'Ali', phone1: '0500000002' },
    ])
    const target = await resolveCallTarget({ customerName: 'Ali' }, exec)

    expect(target.found).toBe(false)
    expect(target.found === false && target.reason).toBe('ambiguous')
  })

  it('says so when the customer has no number saved', async () => {
    const exec = fakeExecutor([{ id: 9, name: 'No Phone', phone1: null, phone2: '  ' }])
    const target = await resolveCallTarget({ idCustomer: 9 }, exec)

    expect(target.found).toBe(false)
    expect(target.found === false && target.reason).toBe('no_phone')
  })

  it('requires an ID or a name', async () => {
    const exec = fakeExecutor()
    const target = await resolveCallTarget({}, exec)

    expect(target.found).toBe(false)
    expect(exec.calls).toHaveLength(0)
  })
})
