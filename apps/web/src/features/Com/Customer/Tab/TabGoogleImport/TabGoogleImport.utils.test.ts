/**
 * Unit tests for the Google Contacts import selection helpers.
 * Pure functions only — the sheet itself is not rendered here (node environment).
 */
import { describe, expect, it } from 'vitest'

import type { GoogleContactDraft } from '../../Customer.types'
import {
  buildInitialSelection,
  contactKey,
  countSelected,
  describeError,
  filterForPreview,
  isTransientNetworkError,
  setAllSelected,
  sortForPreview,
  toImportItems,
  toggleSelection,
} from './TabGoogleImport.utils'

function makeContact(overrides: Partial<GoogleContactDraft> = {}): GoogleContactDraft {
  return {
    resourceName: 'people/c1',
    firstname: 'Ahamed',
    lastname: 'Ubaid',
    phone1: '+971505877588',
    phone2: null,
    city: 'Dhaid',
    country: null,
    address: null,
    email: null,
    homePage: null,
    displayName: 'Ahamed Ubaid',
    isDuplicate: false,
    duplicateOfIdCustomer: null,
    ...overrides,
  }
}

describe('contactKey', () => {
  it('uses the Google resource name when present', () => {
    expect(contactKey(makeContact({ resourceName: 'people/c9' }))).toBe('people/c9')
  })

  it('falls back to a composite key when the resource name is missing', () => {
    expect(
      contactKey(makeContact({ resourceName: '', firstname: 'Cash', phone1: null, email: null })),
    ).toBe('Cash||')
  })
})

describe('buildInitialSelection', () => {
  it('checks new contacts and leaves duplicates unchecked', () => {
    const selection = buildInitialSelection([
      makeContact({ resourceName: 'a' }),
      makeContact({ resourceName: 'b', isDuplicate: true, duplicateOfIdCustomer: 1001 }),
    ])

    expect(selection).toEqual({ a: true, b: false })
  })
})

describe('selection helpers', () => {
  const contacts = [
    makeContact({ resourceName: 'a' }),
    makeContact({ resourceName: 'b', isDuplicate: true }),
  ]

  it('counts only checked rows', () => {
    expect(countSelected(contacts, { a: true, b: false })).toBe(1)
    expect(countSelected(contacts, {})).toBe(0)
  })

  it('selects and clears the whole list', () => {
    expect(setAllSelected(contacts, true)).toEqual({ a: true, b: true })
    expect(setAllSelected(contacts, false)).toEqual({ a: false, b: false })
  })

  it('toggles a single row without mutating the input', () => {
    const before = { a: true, b: false }
    const after = toggleSelection(before, 'b', true)

    expect(after).toEqual({ a: true, b: true })
    expect(before).toEqual({ a: true, b: false })
  })
})

describe('toImportItems', () => {
  it('only returns selected rows', () => {
    const items = toImportItems(
      [makeContact({ resourceName: 'a' }), makeContact({ resourceName: 'b' })],
      { a: true, b: false },
    )

    expect(items).toHaveLength(1)
    expect(items[0].firstname).toBe('Ahamed')
  })

  it('sends allowDuplicate for a re-enabled duplicate', () => {
    const items = toImportItems(
      [makeContact({ resourceName: 'dup', isDuplicate: true, duplicateOfIdCustomer: 1001 })],
      { dup: true },
    )

    expect(items[0].allowDuplicate).toBe(true)
  })

  it('does not send allowDuplicate for a new contact', () => {
    const items = toImportItems([makeContact({ resourceName: 'new' })], { new: true })

    expect(items[0].allowDuplicate).toBe(false)
  })
})

describe('sortForPreview', () => {
  it('puts new contacts first and keeps each group alphabetical', () => {
    const sorted = sortForPreview([
      makeContact({ resourceName: 'z', displayName: 'Zubair', isDuplicate: true }),
      makeContact({ resourceName: 'b', displayName: 'Bilal' }),
      makeContact({ resourceName: 'a', displayName: 'Ahamed' }),
      makeContact({ resourceName: 'y', displayName: 'Yasir', isDuplicate: true }),
    ])

    expect(sorted.map((contact) => contact.displayName)).toEqual([
      'Ahamed',
      'Bilal',
      'Yasir',
      'Zubair',
    ])
  })
})

describe('filterForPreview', () => {
  const contacts = [
    makeContact({ resourceName: 'a', displayName: 'Ahamed Ubaid', city: 'Sharjah', phone1: '+971 50 587 7588' }),
    makeContact({ resourceName: 'b', displayName: 'Prince Plastic', city: 'Dhaid', phone1: '06 536 2772' }),
  ]

  it('returns everything for an empty query', () => {
    expect(filterForPreview(contacts, '   ')).toHaveLength(2)
  })

  it('matches on name and city', () => {
    expect(filterForPreview(contacts, 'prince')).toHaveLength(1)
    expect(filterForPreview(contacts, 'dhaid')).toHaveLength(1)
  })

  it('matches phone digits without punctuation', () => {
    expect(filterForPreview(contacts, '505877')).toHaveLength(1)
    expect(filterForPreview(contacts, '065362')).toHaveLength(1)
  })

  it('returns nothing when there is no match', () => {
    expect(filterForPreview(contacts, 'zzzz')).toHaveLength(0)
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
    expect(isTransientNetworkError(new Error('Import session not found'))).toBe(false)
    expect(isTransientNetworkError(new Error('Google authorization failed'))).toBe(false)
  })
})

describe('describeError', () => {
  it('replaces the raw browser wording with actionable advice', () => {
    expect(describeError(new TypeError('Failed to fetch'), 'fallback')).toBe(
      'Could not reach the server. Check the connection and try again.',
    )
  })

  it('keeps API messages that mean something', () => {
    expect(describeError(new Error('Import session not found'), 'fallback')).toBe(
      'Import session not found',
    )
  })

  it('falls back when there is no message', () => {
    expect(describeError(null, 'Could not read the import session')).toBe(
      'Could not read the import session',
    )
    expect(describeError(new Error('   '), 'Could not read the import session')).toBe(
      'Could not read the import session',
    )
  })
})
