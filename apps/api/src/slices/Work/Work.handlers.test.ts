import { afterEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  select: vi.fn(),
  insert: vi.fn(),
  execute: vi.fn(),
}))

vi.mock('../../db/dbcontext.js', () => ({
  db: { select: mocks.select, insert: mocks.insert },
  client: { execute: mocks.execute },
}))

import { createWorkWork } from './Work.handlers.js'

describe('createWorkWork runtime compatibility', () => {
  afterEach(() => vi.clearAllMocks())

  it('does not send SQLite PRAGMA statements through the shared client', async () => {
    const lookupRows = [{ id: 1 }, { id: 2 }, { id: 42 }, { id: 42 }]
    let lookupIndex = 0
    mocks.select.mockImplementation(() => {
      const row = lookupRows[lookupIndex++] ?? { id: 1 }
      const query: any = {
        from: () => query,
        where: () => query,
        limit: async () => [row],
      }
      return query
    })
    const created = { idWork: 88, workAmount: 0, workPaid: 0 }
    const insertQuery: any = {
      values: () => insertQuery,
      returning: async () => [created],
    }
    mocks.insert.mockReturnValue(insertQuery)

    const result = await createWorkWork({
      idd: 20261204,
      idPaid: 20261204,
      idLogin: 7,
      idCustomer: 42,
      idProducer: 11,
      idDirector: 20,
    })

    expect(mocks.execute).not.toHaveBeenCalled()
    expect(result.idWork).toBe(88)
  })
})
