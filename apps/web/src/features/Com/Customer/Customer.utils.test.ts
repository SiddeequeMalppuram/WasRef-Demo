/**
 * Unit tests for the shared customer helpers (Google link state + errors + the
 * create-form name split). Pure functions only — the sheets are not rendered here
 * (node environment).
 */
import { describe, expect, it } from 'vitest'

import {
  canPushCustomerToGoogle,
  customerGoogleStatus,
  customerMatchesQuery,
  describeError,
  googleMatchedCustomerIds,
  isTransientNetworkError,
  needsGooglePush,
  splitGoogleContactName,
} from './Customer.utils'

/** Minimal link-state shape the helpers care about. */
function linkState(googleResourceName: string | null, googleDirty: number) {
  return { googleResourceName, googleDirty }
}

describe('customerGoogleStatus', () => {
  it('reports unlinked when there is no Google resource name', () => {
    expect(customerGoogleStatus(linkState(null, 1))).toBe('unlinked')
    expect(customerGoogleStatus(linkState(null, 0))).toBe('unlinked')
    expect(customerGoogleStatus({})).toBe('unlinked')
  })

  it('reports pending when a linked customer has local edits', () => {
    expect(customerGoogleStatus(linkState('people/c1', 1))).toBe('pending')
  })

  it('reports linked when the customer is in sync', () => {
    expect(customerGoogleStatus(linkState('people/c1', 0))).toBe('linked')
  })
})

describe('needsGooglePush', () => {
  it('pushes unlinked and locally edited customers', () => {
    expect(needsGooglePush(linkState(null, 1))).toBe(true)
    expect(needsGooglePush(linkState('people/c1', 1))).toBe(true)
  })

  it('does not push a customer that is already in sync', () => {
    expect(needsGooglePush(linkState('people/c1', 0))).toBe(false)
  })
})

describe('canPushCustomerToGoogle', () => {
  it('needs a first name and at least one phone', () => {
    expect(canPushCustomerToGoogle({ firstname: 'Ahamed', phone1: '+971501234567' })).toBe(true)
    expect(canPushCustomerToGoogle({ firstname: 'Ahamed', phone2: '+971501234567' })).toBe(true)
  })

  it('rejects a customer without a name', () => {
    expect(canPushCustomerToGoogle({ firstname: '   ', phone1: '+971501234567' })).toBe(false)
  })

  it('rejects a customer without any phone', () => {
    expect(canPushCustomerToGoogle({ firstname: 'Ahamed', phone1: null, phone2: '  ' })).toBe(false)
  })
})

describe('isTransientNetworkError', () => {
  it('treats a rejected fetch (TypeError) as transient', () => {
    expect(isTransientNetworkError(new TypeError('Failed to fetch'))).toBe(true)
  })

  it('treats the Safari wording as transient', () => {
    expect(isTransientNetworkError(new Error('Load failed'))).toBe(true)
  })

  it('leaves API errors alone', () => {
    expect(isTransientNetworkError(new Error('Contact person not found'))).toBe(false)
  })
})

describe('describeError', () => {
  it('replaces the raw browser wording with actionable advice', () => {
    expect(describeError(new TypeError('Failed to fetch'), 'fallback')).toBe(
      'Could not reach the server. Check the connection and try again.',
    )
  })

  it('keeps API messages that mean something', () => {
    expect(describeError(new Error('Google session not found or expired'), 'fallback')).toBe(
      'Google session not found or expired',
    )
  })

  it('falls back when there is no message', () => {
    expect(describeError(null, 'Could not link the Google contact')).toBe(
      'Could not link the Google contact',
    )
  })
})

describe('splitGoogleContactName', () => {
  it('takes the first word as the first name and the rest as the last name', () => {
    expect(splitGoogleContactName('Ahmed Ali')).toEqual({ firstname: 'Ahmed', lastname: 'Ali' })
    expect(splitGoogleContactName('Mohammed Al Rashid')).toEqual({
      firstname: 'Mohammed',
      lastname: 'Al Rashid',
    })
  })

  it('collapses extra whitespace', () => {
    expect(splitGoogleContactName('  Suhailah   Binth  Salim ')).toEqual({
      firstname: 'Suhailah',
      lastname: 'Binth Salim',
    })
  })

  it('keeps a single-word name as the first name', () => {
    expect(splitGoogleContactName('Suhailah')).toEqual({ firstname: 'Suhailah', lastname: '' })
  })

  it('returns blank fields for a blank display name', () => {
    expect(splitGoogleContactName('   ')).toEqual({ firstname: '', lastname: '' })
    expect(splitGoogleContactName(null)).toEqual({ firstname: '', lastname: '' })
  })

  it('drops the app’s #ID ownership tag from the joined Google name', () => {
    expect(splitGoogleContactName('Ahmed Ali #42')).toEqual({ firstname: 'Ahmed', lastname: 'Ali' })
    expect(splitGoogleContactName('RU-51 #1051')).toEqual({ firstname: 'RU-51', lastname: '' })
  })

  it('treats a tag-only contact as nameless', () => {
    expect(splitGoogleContactName('#4165')).toEqual({ firstname: '', lastname: '' })
  })
})

describe('customerMatchesQuery', () => {
  const customer = {
    idCustomer: 1044,
    customerName: 'Kasim Javid',
    firstname: 'Kasim',
    lastname: 'Javid',
    phone1: '+971 56 815 7455',
    phone2: null,
  }

  it('matches names case-insensitively', () => {
    expect(customerMatchesQuery(customer, 'kasim')).toBe(true)
    expect(customerMatchesQuery(customer, 'JAV')).toBe(true)
  })

  it('matches phones by digits regardless of spacing', () => {
    expect(customerMatchesQuery(customer, '56 815')).toBe(true)
    expect(customerMatchesQuery(customer, '56815')).toBe(true)
  })

  it('matches customer IDs with or without a hash', () => {
    expect(customerMatchesQuery(customer, '1044')).toBe(true)
    expect(customerMatchesQuery(customer, '#104')).toBe(true)
  })

  it('treats a blank query as matching everything, short digits as no match', () => {
    expect(customerMatchesQuery(customer, '   ')).toBe(true)
    expect(customerMatchesQuery(customer, '5')).toBe(false)
  })

  it('falls back to first + last when customerName is absent', () => {
    expect(customerMatchesQuery({ firstname: 'Ali', lastname: 'Mathar' }, 'ali mathar')).toBe(true)
  })
})

describe('googleMatchedCustomerIds', () => {
  it('adds Google matches and explicitly linked customers', () => {
    const ids = googleMatchedCustomerIds(
      [{ idCustomer: 5 }, { idCustomer: null }],
      [
        { idCustomer: 9, googleResourceName: 'people/c9' },
        { idCustomer: 12, googleResourceName: null },
      ],
    )
    expect([...ids].sort((a, b) => a - b)).toEqual([5, 9])
  })

  it('ignores contacts without a customer', () => {
    expect([...googleMatchedCustomerIds([{}], [])]).toEqual([])
  })
})
