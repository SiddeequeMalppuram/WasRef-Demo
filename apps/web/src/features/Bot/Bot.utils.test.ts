import { describe, expect, it } from 'vitest'
import { buildBotWorkOrderPayload, resolveBotWorkCustomer } from './Bot.utils'
import type { WorkCustomerDTO } from '../Work/Work.types'

const customers: WorkCustomerDTO[] = [
  { idCustomer: 42, customerName: 'Naseem Manama', phone1: '+971 52 8608 084', phone2: null, city: 'Dhaid', address: '-' },
  { idCustomer: 43, customerName: 'Naseem Manama', phone1: null, phone2: null, city: 'Dhaid', address: '-' },
]

describe('Bot work-order helpers', () => {
  it('resolves one exact customer by name and normalized phone', () => {
    expect(resolveBotWorkCustomer({ customerName: ' Naseem   Manama ', customerPhone: '00971-52-8608-084' }, customers)).toEqual({
      status: 'found', customer: customers[0],
    })
  })

  it('does not let a phone with no digits match a customer without a phone', () => {
    expect(resolveBotWorkCustomer({ customerName: 'Naseem Manama', customerPhone: '+' }, customers)).toEqual({
      status: 'invalid_phone',
    })
  })

  it('requires a phone when an exact name matches multiple customers', () => {
    expect(resolveBotWorkCustomer({ customerName: 'Naseem Manama' }, customers)).toEqual({ status: 'ambiguous' })
  })

  it('builds the work-order payload from the app lookup defaults and proposal values', () => {
    const payload = buildBotWorkOrderPayload(
      { customerName: 'Naseem Manama', dateOrder: '2026-12-05', timeOrder: '18:30', billNo: 'B-7' },
      customers[0],
      { idLogin: 12, idCashier: 20, idDirector: 30, idd: 20261203 },
      {
        statuses: [{ idStatus: 4, label: 'Scheduled' }],
        stages: [{ idStage: 8, label: 'Active' }],
        allResources: [],
        directors: [],
      } as any,
    )

    expect(payload).toMatchObject({
      billNo: 'B-7', idd: 20261203, idPaid: 20261203, idLogin: 12,
      idCustomer: 42, idProducer: 11, idDirector: 20, idExecutor: 10, idHelper: 10,
      idStatus: 4, idStage: 8, dateOrder: 20261205, timeOrder: 183000,
      workAmount: 0, discount: 0,
    })
  })
})
