//#region web/src/features/Com/Customer/Tab/TabCustomerDialer/TabCustomerDialer.utils.test.ts
/**
 * Unit tests for the customer dialer helpers (pure module — node environment).
 * Covers tel: link building, canonical phone keys, search matching and the
 * phone-less customer filter.
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { describe, expect, it } from 'vitest'
import type { ComCustomerDTO } from '../../Customer.types'
import {
  customerPhones,
  DEFAULT_DIALER_GROUP_NAME,
  DIALER_MARK_OPTIONS,
  dialerDisplayName,
  filterDialCustomers,
  matchesDialCustomer,
  newCustomerDraft,
  phoneKey,
  resolveDefaultDialerGroupId,
  toTelHref,
  typedNumberDigits,
} from './TabCustomerDialer.utils'

// -------------------------------------------------------------------------------
// -- Fixtures -------------------------------------------------------------------
// -------------------------------------------------------------------------------

function customer(overrides: Partial<ComCustomerDTO>): ComCustomerDTO {
  return {
    idCustomer: 1,
    idGroup: 1,
    sale: false,
    work: false,
    parts: false,
    bulk: false,
    mark: null,
    firstname: 'Suhailah',
    lastname: null,
    address: null,
    phone1: null,
    phone2: null,
    city: null,
    locLatitude: null,
    locLongitude: null,
    locDescription: null,
    country: null,
    email: null,
    homePage: null,
    trn: null,
    idDirector: 10,
    customerName: 'Suhailah',
    ...overrides,
  }
}

// -------------------------------------------------------------------------------
// -- tel: links and canonical keys ----------------------------------------------
// -------------------------------------------------------------------------------

describe('toTelHref', () => {
  it('keeps the + and strips spaces', () => {
    expect(toTelHref('+97150 6280 800')).toBe('tel:+971506280800')
  })

  it('strips punctuation from local numbers', () => {
    expect(toTelHref('0506-280-800')).toBe('tel:0506280800')
  })

  it('returns null when there are fewer than 3 digits', () => {
    expect(toTelHref(null)).toBeNull()
    expect(toTelHref('  ')).toBeNull()
    expect(toTelHref('12')).toBeNull()
    expect(toTelHref('+')).toBeNull()
  })
})

describe('phoneKey', () => {
  it('collapses the country prefix and the local trunk', () => {
    expect(phoneKey('+97150 6280 800')).toBe('506280800')
    expect(phoneKey('00971 50 6280 800')).toBe('506280800')
    expect(phoneKey('0506280800')).toBe('506280800')
  })

  it('leaves foreign numbers intact', () => {
    expect(phoneKey('+44 7700 900123')).toBe('447700900123')
  })

  it('returns an empty key for non-numeric input', () => {
    expect(phoneKey('Suhailah')).toBe('')
    expect(phoneKey(null)).toBe('')
  })
})

// -------------------------------------------------------------------------------
// -- Customer phones ------------------------------------------------------------
// -------------------------------------------------------------------------------

describe('customerPhones', () => {
  it('returns both phones with ready tel: hrefs', () => {
    const phones = customerPhones(customer({ phone1: '+97150 6280 800', phone2: '068826103' }))
    expect(phones).toEqual([
      { label: 'Phone 1', value: '+97150 6280 800', href: 'tel:+971506280800' },
      { label: 'Phone 2', value: '068826103', href: 'tel:068826103' },
    ])
  })

  it('drops duplicates written with different prefixes', () => {
    const phones = customerPhones(customer({ phone1: '+97150 6280 800', phone2: '0506280800' }))
    expect(phones).toHaveLength(1)
  })

  it('skips empty and too-short numbers', () => {
    expect(customerPhones(customer({ phone1: '12', phone2: null }))).toEqual([])
  })
})

describe('dialerDisplayName', () => {
  it('prefers the customer name, then the first name, then the id', () => {
    expect(dialerDisplayName(customer({ customerName: 'Suhailah Trading' }))).toBe('Suhailah Trading')
    expect(dialerDisplayName(customer({ customerName: '', firstname: 'Ali' }))).toBe('Ali')
    expect(dialerDisplayName(customer({ customerName: '', firstname: '', idCustomer: 7 }))).toBe('Customer #7')
  })
})

// -------------------------------------------------------------------------------
// -- Search matching ------------------------------------------------------------
// -------------------------------------------------------------------------------

describe('matchesDialCustomer', () => {
  const record = customer({ customerName: 'Suhailah Trading', city: 'Sharjah', phone1: '+97150 6280 800' })

  it('matches the name case-insensitively', () => {
    expect(matchesDialCustomer(record, 'suhail')).toBe(true)
  })

  it('matches the city', () => {
    expect(matchesDialCustomer(record, 'sharj')).toBe(true)
  })

  it('matches customer IDs with or without a hash', () => {
    expect(matchesDialCustomer(record, '1')).toBe(true)
    expect(matchesDialCustomer(record, '#1')).toBe(true)
  })

  it('matches a local number typed against an international stored number', () => {
    expect(matchesDialCustomer(record, '0506280800')).toBe(true)
  })

  it('matches a partial phone key', () => {
    expect(matchesDialCustomer(record, '6280')).toBe(true)
  })

  it('does not match a 2-digit phone fragment', () => {
    expect(matchesDialCustomer(record, '62')).toBe(false)
  })

  it('returns false when nothing matches', () => {
    expect(matchesDialCustomer(record, 'zzz')).toBe(false)
  })

  it('treats a blank query as a match', () => {
    expect(matchesDialCustomer(record, '   ')).toBe(true)
  })
})

describe('filterDialCustomers', () => {
  const records = [
    customer({ idCustomer: 1, customerName: 'Zayed', phone1: '0506280800' }),
    customer({ idCustomer: 2, customerName: 'Ali', phone1: null, phone2: null }),
    customer({ idCustomer: 3, customerName: 'Aisha', city: 'Dubai', phone1: '068826103' }),
  ]

  it('drops phone-less customers and sorts by display name', () => {
    expect(filterDialCustomers(records, '').map((c) => c.customerName)).toEqual(['Aisha', 'Zayed'])
  })

  describe('dialer default filters', () => {
    it('resolves the WasRef group by name instead of assuming a database ID', () => {
      expect(DEFAULT_DIALER_GROUP_NAME).toBe('WasRef')
      expect(resolveDefaultDialerGroupId([
        { idGroup: 1, groupName: 'Client' },
        { idGroup: 8, groupName: ' wasref ' },
      ])).toBe(8)
      expect(resolveDefaultDialerGroupId([{ idGroup: 1, groupName: 'Client' }])).toBeNull()
    })
  })

  it('applies the query after the phone-less filter', () => {
    expect(filterDialCustomers(records, 'dubai').map((c) => c.customerName)).toEqual(['Aisha'])
    expect(filterDialCustomers(records, 'ali')).toEqual([])
  })

  it('filters by customer group while keeping text search active', () => {
    const grouped = [
      customer({ idCustomer: 1, idGroup: 2, customerName: 'Zayed', phone1: '0506280800' }),
      customer({ idCustomer: 2, idGroup: 3, customerName: 'Ali', phone1: '0501111111' }),
      customer({ idCustomer: 3, idGroup: 2, customerName: 'Aisha', phone1: '068826103' }),
    ]

    expect(filterDialCustomers(grouped, '', '2').map((c) => c.customerName)).toEqual(['Aisha', 'Zayed'])
    expect(filterDialCustomers(grouped, '0501', '3').map((c) => c.customerName)).toEqual(['Ali'])
  })

  it('filters by mark and combines it with the customer group', () => {
    const marked = [
      customer({ idCustomer: 1, idGroup: 2, customerName: 'Zayed', phone1: '0506280800', mark: '1' }),
      customer({ idCustomer: 2, idGroup: 2, customerName: 'Ali', phone1: '0501111111', mark: '2' }),
      customer({ idCustomer: 3, idGroup: 3, customerName: 'Aisha', phone1: '068826103', mark: '1' }),
      customer({ idCustomer: 4, idGroup: 2, customerName: 'No Mark', phone1: '0502222222', mark: null }),
    ]

    expect(filterDialCustomers(marked, '', '', '1').map((c) => c.customerName)).toEqual(['Aisha', 'Zayed'])
    expect(filterDialCustomers(marked, '', '2', '2').map((c) => c.customerName)).toEqual(['Ali'])
    expect(filterDialCustomers(marked, '', '', '').map((c) => c.customerName)).toHaveLength(4)
  })

  it('provides the existing customer mark lookup choices', () => {
    expect(DIALER_MARK_OPTIONS.map((option) => option.label)).toEqual([
      '1 - Premium',
      '2 - Good',
      '3 - Risky',
      '4 - Bad',
    ])
  })
})

// -------------------------------------------------------------------------------
// -- Typed number shortcut ------------------------------------------------------
// -------------------------------------------------------------------------------

describe('typedNumberDigits', () => {
  it('returns the digits of a phone-shaped query', () => {
    expect(typedNumberDigits('050 6280 800')).toBe('0506280800')
    expect(typedNumberDigits('+971 (50) 628')).toBe('97150628')
  })

  it('returns null for names or short fragments', () => {
    expect(typedNumberDigits('Suhailah')).toBeNull()
    expect(typedNumberDigits('12')).toBeNull()
    expect(typedNumberDigits('   ')).toBeNull()
  })
})

// -------------------------------------------------------------------------------
// -- New-customer draft (empty results → add) -----------------------------------
// -------------------------------------------------------------------------------

describe('newCustomerDraft', () => {
  it('seeds the first name from a text query', () => {
    expect(newCustomerDraft('  Ahmed Ali ')).toEqual({ firstname: 'Ahmed Ali', phone: '' })
  })

  it('seeds Phone 1 from a phone-shaped query and leaves the name empty', () => {
    expect(newCustomerDraft('050 6280 800')).toEqual({ firstname: '', phone: '0506280800' })
    expect(newCustomerDraft('+971 (50) 628-0800')).toEqual({ firstname: '', phone: '971506280800' })
  })

  it('treats a short digit fragment as a name', () => {
    expect(newCustomerDraft('12')).toEqual({ firstname: '12', phone: '' })
  })

  it('returns an empty draft for a blank query', () => {
    expect(newCustomerDraft('   ')).toEqual({ firstname: '', phone: '' })
  })
})

