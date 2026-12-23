/**
 * Unit tests for the Google Contacts CSV parser.
 * Pure functions — the parser must survive real Google exports (quoted commas,
 * embedded newlines, doubled quotes, BOM, CRLF).
 */
import { describe, expect, it } from 'vitest'

import { csvRowsToPeople, parseCsv } from './GoogleContacts.csv.js'

describe('parseCsv', () => {
  it('splits a simple file into rows and cells', () => {
    expect(parseCsv('a,b\n1,2')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ])
  })

  it('handles CRLF line endings', () => {
    expect(parseCsv('a,b\r\n1,2\r\n')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ])
  })

  it('strips a UTF-8 BOM from the first header', () => {
    expect(parseCsv('\uFEFFFirst Name,Last Name\nSuhail,Khan')[0][0]).toBe('First Name')
  })

  it('keeps commas inside quoted fields', () => {
    expect(parseCsv('name,address\n"Khan, Suhail","Sharjah, UAE"')).toEqual([
      ['name', 'address'],
      ['Khan, Suhail', 'Sharjah, UAE'],
    ])
  })

  it('keeps newlines inside quoted fields', () => {
    const rows = parseCsv('name,note\nSuhail,"line one\nline two"')
    expect(rows).toHaveLength(2)
    expect(rows[1][1]).toBe('line one\nline two')
  })

  it('unescapes doubled quotes', () => {
    expect(parseCsv('a\n"say ""hi"""')[1][0]).toBe('say "hi"')
  })

  it('drops fully blank rows', () => {
    expect(parseCsv('a\n1\n\n2\n')).toEqual([['a'], ['1'], ['2']])
  })
})

describe('csvRowsToPeople', () => {
  const header =
    'First Name,Middle Name,Last Name,Organization Name,Notes,Labels,' +
    'E-mail 1 - Label,E-mail 1 - Value,E-mail 2 - Label,E-mail 2 - Value,' +
    'Phone 1 - Label,Phone 1 - Value,Phone 2 - Label,Phone 2 - Value,' +
    'Address 1 - Label,Address 1 - Formatted,Address 1 - Street,Address 1 - City,' +
    'Address 1 - Country,Website 1 - Label,Website 1 - Value'

  it('maps the real Google Contacts columns', () => {
    // Column order follows the header above: First, Middle, Last, Organization,
    // Notes, Labels, E-mail 1 (label/value), E-mail 2 (label/value), Phone 1
    // (label/value), Phone 2 (label/value), Address 1 (label/formatted/street/
    // city/country), Website 1 (label/value).
    const people = csvRowsToPeople(
      parseCsv(
        `${header}\n` +
          'Ahamed,Abdul,Ubaid,Prince Plastic,,* myContacts,Home,ahamed@example.com,,,' +
          'Mobile,+971505877588,Home,0506629190,* Home,,"Near Top","Dhaid",' +
          'United Arab Emirates,Home,https://example.com',
      ),
    )

    expect(people).toHaveLength(1)
    const person = people[0]
    expect(person.names?.[0]).toMatchObject({
      givenName: 'Ahamed',
      familyName: 'Ubaid',
      unstructuredName: 'Ahamed Abdul Ubaid',
    })
    expect(person.phoneNumbers).toHaveLength(2)
    expect(person.phoneNumbers?.[0].value).toBe('+971505877588')
    expect(person.phoneNumbers?.[1].value).toBe('0506629190')
    expect(person.emailAddresses?.[0].value).toBe('ahamed@example.com')
    expect(person.organizations?.[0].name).toBe('Prince Plastic')
    expect(person.addresses?.[0]).toMatchObject({
      streetAddress: 'Near Top',
      city: 'Dhaid',
      country: 'United Arab Emirates',
    })
    expect(person.urls?.[0].value).toBe('https://example.com')
  })

  it('gives each row a unique resourceName', () => {
    const people = csvRowsToPeople(
      parseCsv(`${header}\nSuhail,,Khan,,,,\n,,,Acme Corp,,,,`),
    )
    expect(people.map((person) => person.resourceName)).toEqual(['csv/1', 'csv/2'])
  })

  it('splits Google multi-value cells on ":::"', () => {
    const people = csvRowsToPeople(
      parseCsv(
        `${header}\n` +
          'Usman,,Sabiya,,,,,,,,' +
          'Mobile,+971 50 747 9070 ::: +971 56 558 7241 ::: +971501015104,,,,,,,,,,',
      ),
    )

    expect(people[0].phoneNumbers?.map((phone) => phone.value)).toEqual([
      '+971 50 747 9070',
      '+971 56 558 7241',
      '+971501015104',
    ])
  })

  it('skips rows with no usable identity', () => {
    expect(csvRowsToPeople(parseCsv(`${header}\n,,,,,,,,,,,,,,,,,,,`))).toEqual([])
  })

  it('returns nothing for a header-only file', () => {
    expect(csvRowsToPeople(parseCsv(header))).toEqual([])
  })
})
