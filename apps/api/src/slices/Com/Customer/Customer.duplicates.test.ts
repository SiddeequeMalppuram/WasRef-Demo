import { describe, expect, it } from 'vitest'
import {
  groupDuplicateCustomers,
  normalizeNameKey,
  normalizePhoneKey,
  type DuplicateCandidateRow,
} from './Customer.duplicates.js'

function row(overrides: Partial<DuplicateCandidateRow>): DuplicateCandidateRow {
  return {
    idCustomer: 1,
    firstName: 'Ali',
    lastName: 'Khan',
    phone1: null,
    phone2: null,
    city: 'Dubai',
    hasGoogle: false,
    workOrders: 0,
    ...overrides,
  }
}

describe('normalizePhoneKey', () => {
  it('collapses +971 / 00971 / local 0 forms to the same key', () => {
    expect(normalizePhoneKey('+971 50 628 0800')).toBe('506280800')
    expect(normalizePhoneKey('00971 50 628 0800')).toBe('506280800')
    expect(normalizePhoneKey('0506280800')).toBe('506280800')
    expect(normalizePhoneKey('971506280800')).toBe('506280800')
  })

  it('keeps non-UAE numbers as plain digits', () => {
    expect(normalizePhoneKey('+91 97455 79554')).toBe('919745579554')
  })

  it('returns an empty key for missing or too-short values', () => {
    expect(normalizePhoneKey(null)).toBe('')
    expect(normalizePhoneKey('—')).toBe('')
    expect(normalizePhoneKey('12345')).toBe('')
  })
})

describe('normalizeNameKey', () => {
  it('lowercases, collapses spaces and appends the city', () => {
    expect(normalizeNameKey('  Ali ', 'KHAN ', ' Dubai ')).toBe('ali khan|dubai')
  })

  it('returns empty when there is no name', () => {
    expect(normalizeNameKey('', null, 'Dubai')).toBe('')
  })
})

describe('groupDuplicateCustomers', () => {
  it('groups customers that share a phone number and suggests the busiest as keeper', () => {
    const groups = groupDuplicateCustomers([
      row({ idCustomer: 10, phone1: '+971 50 628 0800', workOrders: 0 }),
      row({ idCustomer: 11, phone1: '0506280800', workOrders: 4 }),
    ])

    expect(groups).toHaveLength(1)
    expect(groups[0].reason).toBe('same phone')
    expect(groups[0].suggestKeepId).toBe(11)
    expect(groups[0].members.map((member) => member.idCustomer)).toEqual([11, 10])
  })

  it('matches Phone1 against another customer Phone2', () => {
    const groups = groupDuplicateCustomers([
      row({ idCustomer: 1, phone1: '0506280800' }),
      row({ idCustomer: 2, firstName: 'Other', phone2: '+971506280800' }),
    ])
    expect(groups).toHaveLength(1)
    expect(groups[0].members).toHaveLength(2)
  })

  it('reports same-name-same-city when no phone matches', () => {
    const groups = groupDuplicateCustomers([
      row({ idCustomer: 1, firstName: 'Ali', lastName: 'Khan', city: 'Dubai' }),
      row({ idCustomer: 2, firstName: 'ali', lastName: 'khan', city: 'dubai' }),
    ])
    expect(groups).toHaveLength(1)
    expect(groups[0].reason).toBe('same name and city')
  })

  it('does not repeat a phone duplicate as a name duplicate', () => {
    const groups = groupDuplicateCustomers([
      row({ idCustomer: 1, phone1: '0506280800' }),
      row({ idCustomer: 2, phone1: '0506280800' }),
    ])
    expect(groups).toHaveLength(1)
  })

  it('never reports a lone customer or a name without a city', () => {
    expect(groupDuplicateCustomers([row({ idCustomer: 1 })])).toHaveLength(0)
    const noCity = groupDuplicateCustomers([
      row({ idCustomer: 1, city: null }),
      row({ idCustomer: 2, city: null }),
    ])
    expect(noCity).toHaveLength(0)
  })

  it('caps the number of groups', () => {
    const rows = Array.from({ length: 30 }, (_, index) =>
      row({ idCustomer: index * 2 + 1, phone1: `0500000${String(index).padStart(4, '0')}` }),
    )
    const pairs = rows.flatMap((base) => [base, { ...base, idCustomer: base.idCustomer + 1 }])
    expect(groupDuplicateCustomers(pairs, 5)).toHaveLength(5)
  })
})
