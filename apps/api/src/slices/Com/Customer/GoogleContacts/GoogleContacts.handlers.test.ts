/**
 * Unit tests for the Google Contacts mapping layer.
 * Pure functions only — no database reads; the paging test stubs `fetch`.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  annotateDuplicates,
  clearGoogleConnectionsCache,
  customerFromGooglePerson,
  customerGoogleName,
  describeGoogleError,
  isCustomerTag,
  listGoogleConnections,
  mapGooglePerson,
  normalizePhoneKey,
  parseCustomerTagId,
  toGoogleContactCandidate,
  toGoogleCustomerPayload,
  uniquePhones,
} from './GoogleContacts.handlers.js'
import type { CustomerSyncRow } from './GoogleContacts.types.js'

describe('normalizePhoneKey', () => {
  it('collapses every UAE prefix form to the same key', () => {
    const expected = '971506280800'
    expect(normalizePhoneKey('+971 50 628 0800')).toBe(expected)
    expect(normalizePhoneKey('00971506280800')).toBe(expected)
    expect(normalizePhoneKey('0506280800')).toBe(expected)
    expect(normalizePhoneKey('971506280800')).toBe(expected)
  })

  it('keeps landline numbers comparable', () => {
    expect(normalizePhoneKey('06 8826 103')).toBe('97168826103')
    expect(normalizePhoneKey('068826103')).toBe('97168826103')
  })

  it('returns an empty key for blank input', () => {
    expect(normalizePhoneKey(null)).toBe('')
    expect(normalizePhoneKey(undefined)).toBe('')
    expect(normalizePhoneKey('   ')).toBe('')
    expect(normalizePhoneKey('n/a')).toBe('')
  })

  it('leaves numbers without a recognisable prefix alone', () => {
    expect(normalizePhoneKey('8826026')).toBe('8826026')
  })
})

describe('mapGooglePerson', () => {
  it('maps a full person onto Com_Customer fields', () => {
    const draft = mapGooglePerson({
      resourceName: 'people/c1',
      names: [{ displayName: 'Ahamed Ubaid', givenName: 'Ahamed', familyName: 'Ubaid', metadata: { primary: true } }],
      phoneNumbers: [{ value: '+971505877588' }, { value: '+971502662919' }],
      emailAddresses: [{ value: 'ahamed@example.com' }],
      addresses: [{ streetAddress: 'Near Top', city: 'Dhaid', country: 'United Arab Emirates' }],
      organizations: [{ name: 'Al Mahran Aluminum' }],
      urls: [{ value: 'https://example.com' }],
    })

    expect(draft).not.toBeNull()
    expect(draft).toMatchObject({
      resourceName: 'people/c1',
      firstname: 'Ahamed',
      lastname: 'Ubaid',
      phone1: '+971505877588',
      phone2: '+971502662919',
      email: 'ahamed@example.com',
      city: 'Dhaid',
      country: 'United Arab Emirates',
      address: 'Near Top',
      homePage: 'https://example.com',
      displayName: 'Ahamed Ubaid',
    })
  })

  it('drops duplicate phones that normalise to the same number', () => {
    const draft = mapGooglePerson({
      names: [{ givenName: 'Suhail' }],
      phoneNumbers: [{ value: '+971 50 123 4567' }, { value: '0501234567' }, { value: '0559998887' }],
    })

    expect(draft?.phone1).toBe('+971 50 123 4567')
    expect(draft?.phone2).toBe('0559998887')
  })

  it('falls back to the organisation name when there is no person name', () => {
    const draft = mapGooglePerson({
      organizations: [{ name: 'Prince Plastic' }],
      phoneNumbers: [{ value: '06 536 2772' }],
    })

    expect(draft?.firstname).toBe('Prince Plastic')
    expect(draft?.lastname).toBeNull()
    expect(draft?.displayName).toBe('Prince Plastic')
  })

  it('ignores placeholder names that contain no letters or digits', () => {
    const draft = mapGooglePerson({
      names: [{ givenName: '.', familyName: '-', displayName: '.' }],
      phoneNumbers: [{ value: '+971505877588' }],
    })

    expect(draft?.firstname).toBe('+971505877588')
    expect(draft?.lastname).toBeNull()
  })

  it('returns null when there is neither a name nor a phone', () => {
    expect(mapGooglePerson({ resourceName: 'people/c2' })).toBeNull()
  })
})

describe('annotateDuplicates', () => {
  const index = new Map<string, number>([
    ['p:971506280800', 1001],
    ['e:existing@example.com', 1002],
  ])

  const baseDraft = {
    resourceName: 'people/c1',
    firstname: 'Test',
    lastname: null,
    phone1: null as string | null,
    phone2: null as string | null,
    city: null,
    country: null,
    address: null,
    email: null as string | null,
    homePage: null,
    displayName: 'Test',
  }

  it('flags a phone match and records the existing customer id', () => {
    const [draft] = annotateDuplicates(
      [{ ...baseDraft, phone1: '050 628 0800' }],
      index,
    )

    expect(draft.isDuplicate).toBe(true)
    expect(draft.duplicateOfIdCustomer).toBe(1001)
  })

  it('falls back to an email match when no phone matches', () => {
    const [draft] = annotateDuplicates(
      [{ ...baseDraft, email: 'EXISTING@example.com' }],
      index,
    )

    expect(draft.isDuplicate).toBe(true)
    expect(draft.duplicateOfIdCustomer).toBe(1002)
  })

  it('leaves unknown contacts unflagged', () => {
    const [draft] = annotateDuplicates(
      [{ ...baseDraft, phone1: '+971500000000', email: 'new@example.com' }],
      index,
    )

    expect(draft.isDuplicate).toBe(false)
    expect(draft.duplicateOfIdCustomer).toBeNull()
  })
})

// ── Two-way sync mapping (customer ⇄ Google) ───────────────────────────────────

/** Customer row as the sync reads it from Com_Customer. */
function makeSyncRow(overrides: Partial<CustomerSyncRow> = {}): CustomerSyncRow {
  return {
    idCustomer: 42,
    firstname: 'Ahamed',
    lastname: 'Ubaid',
    phone1: '+971 50 587 7588',
    phone2: null,
    googleResourceName: null,
    googleETag: null,
    googleSyncedAt: 0,
    googleDirty: 1,
    ...overrides,
  }
}

describe('uniquePhones', () => {
  it('drops blanks and keeps order', () => {
    expect(uniquePhones('+971501234567', null, '  ', '+971509876543')).toEqual([
      '+971501234567',
      '+971509876543',
    ])
  })

  it('removes duplicates regardless of formatting', () => {
    expect(uniquePhones('+971 50 628 0800', '0506280800')).toEqual(['+971 50 628 0800'])
  })

  it('returns nothing when every value is blank', () => {
    expect(uniquePhones(null, undefined, '')).toEqual([])
  })
})

describe('isCustomerTag', () => {
  it('recognises the #IDCustomer tag', () => {
    expect(isCustomerTag('#42')).toBe(true)
    expect(isCustomerTag(' #7 ')).toBe(true)
  })

  it('rejects real family names and other formats', () => {
    expect(isCustomerTag('Ubaid')).toBe(false)
    expect(isCustomerTag('#abc')).toBe(false)
    expect(isCustomerTag('42')).toBe(false)
    expect(isCustomerTag(null)).toBe(false)
  })
})

describe('parseCustomerTagId', () => {
  it('reads the IDCustomer out of the tag', () => {
    expect(parseCustomerTagId('#42')).toBe(42)
    expect(parseCustomerTagId(' #7 ')).toBe(7)
  })

  it('returns null for real family names and unusable tags', () => {
    expect(parseCustomerTagId('Ubaid')).toBeNull()
    expect(parseCustomerTagId('#abc')).toBeNull()
    expect(parseCustomerTagId('#0')).toBeNull()
    expect(parseCustomerTagId(null)).toBeNull()
  })
})

describe('toGoogleContactCandidate', () => {
  it('exposes the #IDCustomer tag so the picker can resolve the customer', () => {
    const candidate = toGoogleContactCandidate({
      resourceName: 'people/c1051',
      names: [{ displayName: 'RU-51 #1051', givenName: 'RU-51', familyName: '#1051' }],
    })
    expect(candidate.customerTagId).toBe(1051)
    expect(candidate.displayName).toBe('RU-51 #1051')
  })

  it('leaves customerTagId null for a real last name', () => {
    const candidate = toGoogleContactCandidate({
      resourceName: 'people/c1',
      names: [{ displayName: 'Ahamed Ubaid', givenName: 'Ahamed', familyName: 'Ubaid' }],
    })
    expect(candidate.customerTagId).toBeNull()
  })
})

describe('customerGoogleName', () => {
  it('puts FirstName + LastName in the given name and #IDCustomer in the family name', () => {
    expect(customerGoogleName(makeSyncRow())).toEqual({
      givenName: 'Ahamed Ubaid',
      familyName: '#42',
    })
  })

  it('works without a last name', () => {
    expect(customerGoogleName(makeSyncRow({ lastname: null }))).toEqual({
      givenName: 'Ahamed',
      familyName: '#42',
    })
  })

  it('falls back to an id label when the name is blank', () => {
    expect(customerGoogleName(makeSyncRow({ firstname: '  ', lastname: null }))).toEqual({
      givenName: 'Customer 42',
      familyName: '#42',
    })
  })
})

describe('toGoogleCustomerPayload', () => {
  it('writes both phone numbers', () => {
    const payload = toGoogleCustomerPayload(
      makeSyncRow({ phone1: '+971501234567', phone2: '+971509876543' }),
    )

    expect(payload.names).toEqual([{ givenName: 'Ahamed Ubaid', familyName: '#42' }])
    expect(payload.phoneNumbers).toEqual([
      { value: '+971501234567' },
      { value: '+971509876543' },
    ])
  })

  it('sends an empty phone list when the customer has no numbers', () => {
    const payload = toGoogleCustomerPayload(makeSyncRow({ phone1: null, phone2: null }))
    expect(payload.phoneNumbers).toEqual([])
  })

  it('keeps Google phone numbers the app does not know about', () => {
    const payload = toGoogleCustomerPayload(makeSyncRow(), {
      phoneNumbers: [{ value: '+971 50 587 7588' }, { value: '+971 4 222 3333' }],
    })

    expect(payload.phoneNumbers).toEqual([
      { value: '+971 50 587 7588' },
      { value: '+971 4 222 3333' },
    ])
  })

  it('carries the existing etag so Google can reject stale writes', () => {
    expect(toGoogleCustomerPayload(makeSyncRow(), { etag: 'abc123' })).toHaveProperty(
      'etag',
      'abc123',
    )
  })

  it('omits the etag when there is no existing contact', () => {
    expect(toGoogleCustomerPayload(makeSyncRow(), null)).not.toHaveProperty('etag')
  })
})

describe('customerFromGooglePerson', () => {
  it('maps the given name to FirstName and the family name to LastName', () => {
    const mapped = customerFromGooglePerson({
      etag: 'etag-1',
      names: [{ givenName: 'Ahamed', familyName: 'Ubaid' }],
      phoneNumbers: [{ value: '+971505877588' }, { value: '+971509876543' }],
    })

    expect(mapped).toEqual({
      firstname: 'Ahamed',
      lastname: 'Ubaid',
      phone1: '+971505877588',
      phone2: '+971509876543',
      etag: 'etag-1',
    })
  })

  it('keeps the Google middle name as part of the given name', () => {
    const mapped = customerFromGooglePerson({
      names: [{ givenName: 'Kadrah Cold', middleName: 'Room', familyName: 'Bangali' }],
    })

    expect(mapped.firstname).toBe('Kadrah Cold Room')
    expect(mapped.lastname).toBe('Bangali')
  })

  it('strips our own #IDCustomer tag instead of using it as a last name', () => {
    const mapped = customerFromGooglePerson({
      names: [{ givenName: 'Ahamed Ubaid', familyName: '#42' }],
    })

    expect(mapped.firstname).toBe('Ahamed Ubaid')
    expect(mapped.lastname).toBeNull()
  })

  it('falls back to the display name when given/family are missing', () => {
    const mapped = customerFromGooglePerson({ names: [{ displayName: 'Prince Plastic' }] })
    expect(mapped.firstname).toBe('Prince Plastic')
  })

  it('falls back to the phone number as a last resort', () => {
    const mapped = customerFromGooglePerson({ phoneNumbers: [{ value: '+971505877588' }] })
    expect(mapped.firstname).toBe('+971505877588')
  })

  it('returns a null last name and no phones for an empty person', () => {
    expect(customerFromGooglePerson({})).toEqual({
      firstname: '',
      lastname: null,
      phone1: null,
      phone2: null,
      etag: null,
    })
  })
})

describe('describeGoogleError', () => {
  it('tells the user to reconnect on 401', () => {
    expect(describeGoogleError(401, '')).toMatch(/authorization expired/i)
  })

  it('explains the missing write permission on 403', () => {
    expect(describeGoogleError(403, '')).toMatch(/allow contact editing/i)
  })

  it('turns a 429 into wait-and-retry advice instead of a quota dump', () => {
    const message = describeGoogleError(429, '{"error":{"code":429}}')
    expect(message).toMatch(/quota/i)
    expect(message).toMatch(/wait about a minute/i)
    expect(message).not.toContain('429}')
  })

  it('includes the status and a truncated body otherwise', () => {
    const message = describeGoogleError(500, 'boom')
    expect(message).toContain('HTTP 500')
    expect(message).toContain('boom')
  })

  it('truncates a long error body', () => {
    const message = describeGoogleError(500, 'x'.repeat(400))
    expect(message.length).toBeLessThan(260)
  })
})

describe('listGoogleConnections paging', () => {
  const page = (body: unknown) =>
    ({
      ok: true,
      status: 200,
      json: async () => body,
      text: async () => JSON.stringify(body),
    }) as unknown as Response

  afterEach(() => {
    clearGoogleConnectionsCache()
    vi.unstubAllGlobals()
  })

  it('reads one page for a 200-contact preview and reuses it for the next call', async () => {
    const calls: string[] = []
    const people = Array.from({ length: 500 }, (_, index) => ({
      resourceName: `people/c${index}`,
      names: [{ givenName: `P${index}` }],
    }))
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        calls.push(String(url))
        return page({ connections: people, nextPageToken: 'next' })
      }),
    )

    const first = await listGoogleConnections('token-preview', { maxPages: 1, stopAfter: 200 })
    expect(first).toHaveLength(500)
    expect(calls).toHaveLength(1)

    // A second tap (another device, a reopened sheet) must not cost a read
    await listGoogleConnections('token-preview', { maxPages: 1, stopAfter: 200 })
    expect(calls).toHaveLength(1)
  })

  it('continues from the cached page token when the whole address book is requested', async () => {
    const calls: string[] = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        calls.push(String(url))
        return calls.length === 1
          ? page({ connections: [{ resourceName: 'people/c1' }], nextPageToken: 'next' })
          : page({ connections: [{ resourceName: 'people/c2' }] })
      }),
    )

    await listGoogleConnections('token-all', { maxPages: 1, stopAfter: 1 })
    expect(calls).toHaveLength(1)

    const all = await listGoogleConnections('token-all')
    expect(all.map((person) => person.resourceName)).toEqual(['people/c1', 'people/c2'])
    expect(calls).toHaveLength(2)
    expect(calls[1]).toContain('pageToken=next')
  })

  it('explains a quota rejection instead of leaking the raw body', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          ({
            ok: false,
            status: 429,
            json: async () => ({}),
            text: async () => '{"error":{"code":429,"status":"RESOURCE_EXHAUSTED"}}',
          }) as unknown as Response,
      ),
    )

    await expect(listGoogleConnections('token-429')).rejects.toThrow(/quota/i)
  })
})
