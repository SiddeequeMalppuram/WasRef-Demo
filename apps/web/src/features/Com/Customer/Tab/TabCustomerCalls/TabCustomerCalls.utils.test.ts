import { describe, expect, it } from 'vitest'
import type { ComCustomerDTO } from '../../Customer.types'
import type { DeviceCall } from './TabCustomerCalls.api'
import {
  buildCustomerIndex,
  callCachedName,
  callDayLabel,
  callDirection,
  callDisplayName,
  customerIdFromCallName,
  filterCalls,
  formatCallClock,
  formatCallDuration,
  groupCallsByDay,
  resolveCallCustomer,
} from './TabCustomerCalls.utils'

// -------------------------------------------------------------------------------
// -- Fixtures -------------------------------------------------------------------
// -------------------------------------------------------------------------------

function makeCustomer(overrides: Partial<ComCustomerDTO> = {}): ComCustomerDTO {
  return {
    idCustomer: 1404,
    idGroup: 1,
    sale: false,
    work: false,
    parts: false,
    bulk: false,
    mark: null,
    firstname: 'Ahmed',
    lastname: 'Sanaya',
    address: null,
    phone1: '0506280800',
    phone2: null,
    city: 'Sanaya',
    locLatitude: null,
    locLongitude: null,
    locDescription: null,
    country: null,
    email: null,
    homePage: null,
    trn: null,
    idDirector: 10,
    customerName: 'Ahmed Sanaya',
    ...overrides,
  }
}

function makeCall(overrides: Partial<DeviceCall> = {}): DeviceCall {
  return {
    id: 1,
    number: '+971506280800',
    name: '',
    type: 'OUTGOING',
    typeCode: 2,
    date: new Date(2026, 11, 5, 17, 40).getTime(),
    duration: 42,
    ...overrides,
  }
}

// -------------------------------------------------------------------------------
// -- Formatting -----------------------------------------------------------------
// -------------------------------------------------------------------------------

describe('formatCallDuration', () => {
  it('renders an em dash for unanswered calls', () => {
    expect(formatCallDuration(0)).toBe('—')
  })

  it('renders minutes and seconds', () => {
    expect(formatCallDuration(7)).toBe('0:07')
    expect(formatCallDuration(83)).toBe('1:23')
  })

  it('renders hours once the call passes an hour', () => {
    expect(formatCallDuration(3723)).toBe('1:02:03')
  })
})

describe('formatCallClock', () => {
  it('renders local HH:MM', () => {
    expect(formatCallClock(new Date(2026, 11, 5, 17, 40).getTime())).toBe('17:40')
    expect(formatCallClock(new Date(2026, 11, 5, 8, 9).getTime())).toBe('08:09')
  })
})

describe('callDayLabel', () => {
  const now = new Date(2026, 11, 5, 20, 0).getTime()

  it('labels the current day as Today', () => {
    expect(callDayLabel(new Date(2026, 11, 5, 8, 49).getTime(), now)).toBe('Today')
  })

  it('labels the previous day as Yesterday', () => {
    expect(callDayLabel(new Date(2026, 11, 4, 22, 27).getTime(), now)).toBe('Yesterday')
  })

  it('falls back to DD/MM/YYYY', () => {
    expect(callDayLabel(new Date(2026, 0, 3, 9, 0).getTime(), now)).toBe('03/01/2026')
  })
})

// -------------------------------------------------------------------------------
// -- Direction ------------------------------------------------------------------
// -------------------------------------------------------------------------------

describe('callDirection', () => {
  it('maps the platform types onto display families', () => {
    expect(callDirection('INCOMING')).toEqual({ kind: 'incoming', label: 'Incoming' })
    expect(callDirection('OUTGOING')).toEqual({ kind: 'outgoing', label: 'Outgoing' })
    expect(callDirection('MISSED')).toEqual({ kind: 'missed', label: 'Missed' })
    expect(callDirection('REJECTED').kind).toBe('missed')
    expect(callDirection('BLOCKED').kind).toBe('missed')
    expect(callDirection('VOICEMAIL').kind).toBe('other')
    expect(callDirection('OTHER').kind).toBe('other')
  })
})

// -------------------------------------------------------------------------------
// -- Grouping -------------------------------------------------------------------
// -------------------------------------------------------------------------------

describe('groupCallsByDay', () => {
  it('keeps the newest-first order while grouping by day', () => {
    const now = new Date(2026, 11, 5, 20, 0).getTime()
    const calls = [
      makeCall({ id: 3, date: new Date(2026, 11, 5, 17, 40).getTime() }),
      makeCall({ id: 2, date: new Date(2026, 11, 5, 8, 49).getTime() }),
      makeCall({ id: 1, date: new Date(2026, 11, 4, 22, 27).getTime() }),
    ]

    const groups = groupCallsByDay(calls, now)

    expect(groups).toHaveLength(2)
    expect(groups[0].label).toBe('Today')
    expect(groups[0].calls.map((call) => call.id)).toEqual([3, 2])
    expect(groups[1].label).toBe('Yesterday')
    expect(groups[1].calls.map((call) => call.id)).toEqual([1])
  })
})

// -------------------------------------------------------------------------------
// -- Customer matching ----------------------------------------------------------
// -------------------------------------------------------------------------------

describe('customerIdFromCallName', () => {
  it('reads the #ID tag the Google sync writes as the family name', () => {
    expect(customerIdFromCallName('#3406, Muhammed Suhail')).toBe(3406)
    expect(customerIdFromCallName('  #1007, Kunhutty')).toBe(1007)
  })

  it('returns null for ordinary contact names', () => {
    expect(customerIdFromCallName('AL Majlis Tends Sanaya')).toBeNull()
    expect(customerIdFromCallName('')).toBeNull()
    expect(customerIdFromCallName(null)).toBeNull()
  })
})

describe('resolveCallCustomer', () => {
  const customer = makeCustomer()
  const index = buildCustomerIndex([customer])

  it('resolves through the #ID tag in the cached name', () => {
    const call = makeCall({ name: '#1404, Ahmed Sanaya', number: '+971500000000' })
    expect(resolveCallCustomer(call, index)?.idCustomer).toBe(1404)
  })

  it('resolves through the canonical phone key', () => {
    expect(resolveCallCustomer(makeCall({ number: '+97150 6280 800' }), index)?.idCustomer).toBe(1404)
    expect(resolveCallCustomer(makeCall({ number: '0506280800' }), index)?.idCustomer).toBe(1404)
  })

  it('returns null for unknown numbers', () => {
    expect(resolveCallCustomer(makeCall({ number: '+971559999999' }), index)).toBeNull()
  })
})

describe('callDisplayName', () => {
  it('prefers the customer name', () => {
    expect(callDisplayName(makeCall(), makeCustomer())).toBe('Ahmed Sanaya')
  })

  it('drops the #ID prefix from a cached contact name', () => {
    expect(callDisplayName(makeCall({ name: '#1404, Ahmed Sanaya' }), null)).toBe('Ahmed Sanaya')
  })

  it('falls back to the number', () => {
    expect(callDisplayName(makeCall({ name: '', number: '+971506280800' }), null)).toBe('+971506280800')
    expect(callDisplayName(makeCall({ name: '', number: '' }), null)).toBe('Unknown number')
  })
})

describe('callCachedName', () => {
  it('returns the cached contact name with the #ID tag stripped', () => {
    expect(callCachedName(makeCall({ name: '#1404, Ahmed Sanaya' }))).toBe('Ahmed Sanaya')
    expect(callCachedName(makeCall({ name: 'Ibrahim Naseem Corne' }))).toBe('Ibrahim Naseem Corne')
  })

  it('returns an empty string when the phone cached nothing', () => {
    expect(callCachedName(makeCall({ name: '' }))).toBe('')
    expect(callCachedName(makeCall({ name: '   ' }))).toBe('')
  })
})

// -------------------------------------------------------------------------------
// -- Search ---------------------------------------------------------------------
// -------------------------------------------------------------------------------

describe('filterCalls', () => {
  const index = buildCustomerIndex([makeCustomer()])
  const calls = [
    makeCall({ id: 3, number: '+971506280800', type: 'OUTGOING' }),
    makeCall({ id: 2, number: '+971559999999', name: 'Malihe, Mathar Saif', type: 'MISSED' }),
    makeCall({ id: 1, number: '+971502300077', type: 'INCOMING' }),
  ]

  it('matches a customer by name', () => {
    expect(filterCalls(calls, 'ahmed', index).map((call) => call.id)).toEqual([3])
  })

  it('matches a customer by partial phone digits', () => {
    expect(filterCalls(calls, '0628', index).map((call) => call.id)).toEqual([3])
  })

  it('matches a cached contact name', () => {
    expect(filterCalls(calls, 'malihe', index).map((call) => call.id)).toEqual([2])
  })

  it('matches a customer id with or without the # prefix', () => {
    expect(filterCalls(calls, '#1404', index).map((call) => call.id)).toEqual([3])
    expect(filterCalls(calls, '1404', index).map((call) => call.id)).toEqual([3])
  })

  it('narrows to missed / rejected calls', () => {
    expect(filterCalls(calls, '', index, true).map((call) => call.id)).toEqual([2])
  })

  it('returns everything for an empty query', () => {
    expect(filterCalls(calls, '', index)).toHaveLength(3)
  })
})
