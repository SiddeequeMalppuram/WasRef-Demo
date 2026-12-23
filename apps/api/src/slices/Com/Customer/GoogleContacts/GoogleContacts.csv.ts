//#region src/slices/Com/Customer/GoogleContacts/GoogleContacts.csv.ts
/**
 * Google Contacts CSV import — the alternative to the live People API.
 *
 * contacts.google.com → Export → "Google CSV" produces a file whose headers are
 * exactly the ones the admin notebooks in `apps/Administration/Base/GoogleContact/`
 * already write (First Name, Phone 1 - Value, E-mail 1 - Value, …).
 *
 * Instead of a separate mapping table, each row is reshaped into the same
 * `GooglePerson` object the People API returns, so `mapGooglePerson()` and
 * `annotateDuplicates()` are reused verbatim — one mapping, two transports.
 *
 * Hierarchy:
 *   parseCsv          → RFC 4180 parser (quotes, escaped quotes, embedded newlines, CRLF, BOM)
 *   csvRowsToPeople   → header lookup → GooglePerson[]
 */
//#endregion

import type { GooglePerson } from './GoogleContacts.types.js'

// -------------------------------------------------------------------------------
// -- CSV parser -----------------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Parse RFC 4180 CSV into a matrix of strings.
 * Handles quoted fields, doubled quotes (""), embedded commas/newlines, CRLF and a BOM.
 */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false

  // Strip the UTF-8 BOM that Google exports and Excel round-trips add
  const input = text.replace(/^\uFEFF/, '')

  for (let i = 0; i < input.length; i += 1) {
    const char = input[i]

    if (inQuotes) {
      if (char === '"') {
        if (input[i + 1] === '"') {
          field += '"'
          i += 1
        } else {
          inQuotes = false
        }
      } else {
        field += char
      }
      continue
    }

    if (char === '"') {
      inQuotes = true
    } else if (char === ',') {
      row.push(field)
      field = ''
    } else if (char === '\r') {
      // handled by the \n branch; a lone \r also ends the record
      if (input[i + 1] !== '\n') {
        row.push(field)
        rows.push(row)
        row = []
        field = ''
      }
    } else if (char === '\n') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else {
      field += char
    }
  }

  // Trailing field/row without a newline
  if (field.length > 0 || row.length > 0) {
    row.push(field)
    rows.push(row)
  }

  return rows.filter((entry) => entry.some((cell) => cell.trim() !== ''))
}

// -------------------------------------------------------------------------------
// -- Header helpers -------------------------------------------------------------
// -------------------------------------------------------------------------------

/** Locate a column by header name, case- and space-insensitively. */
function makeLocator(header: string[]) {
  const normalised = header.map((cell) => cell.trim().toLowerCase())
  return (name: string): number => normalised.indexOf(name.trim().toLowerCase())
}

/** Read a cell, returning undefined for blank values. */
function cell(row: string[], index: number): string | undefined {
  if (index < 0) return undefined
  const value = (row[index] ?? '').trim()
  return value === '' ? undefined : value
}

/**
 * Google packs several values into one cell, separated by " ::: "
 * (e.g. `+971 50 747 9070 ::: +971 56 558 7241`). Split those so each
 * phone/email becomes its own entry — otherwise the digits run together.
 */
function splitMulti(value: string | undefined): string[] {
  if (!value) return []
  return value
    .split(':::')
    .map((part) => part.trim())
    .filter((part) => part !== '')
}

// -------------------------------------------------------------------------------
// -- Row → GooglePerson ---------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Reshape Google-CSV rows into People-API-shaped persons.
 * The first row must be the header row.
 */
export function csvRowsToPeople(rows: string[][]): GooglePerson[] {
  if (rows.length < 2) return []

  const header = rows[0]
  const at = makeLocator(header)

  // Column indexes resolved once for the whole file
  const col = {
    firstName: at('First Name'),
    middleName: at('Middle Name'),
    lastName: at('Last Name'),
    organization: at('Organization Name'),
    email1: at('E-mail 1 - Value'),
    email2: at('E-mail 2 - Value'),
    website1: at('Website 1 - Value'),
    addressStreet: at('Address 1 - Street'),
    addressExtended: at('Address 1 - Extended Address'),
    addressCity: at('Address 1 - City'),
    addressCountry: at('Address 1 - Country'),
    addressFormatted: at('Address 1 - Formatted'),
    notes: at('Notes'),
  }

  const phoneColumns = Array.from({ length: 9 }, (_, i) => at(`Phone ${i + 1} - Value`))
  const phoneLabels = Array.from({ length: 9 }, (_, i) => at(`Phone ${i + 1} - Label`))

  const people: GooglePerson[] = []

  for (let index = 1; index < rows.length; index += 1) {
    const row = rows[index]

    const firstName = cell(row, col.firstName)
    const middleName = cell(row, col.middleName)
    const lastName = cell(row, col.lastName)
    const organization = cell(row, col.organization)

    const phones = phoneColumns
      .flatMap((phoneColumn, position) =>
        splitMulti(cell(row, phoneColumn)).map((value) => ({
          value,
          type: cell(row, phoneLabels[position]),
        })),
      )

    const emails = [cell(row, col.email1), cell(row, col.email2)]
      .flatMap((value) => splitMulti(value))
      .map((value) => ({ value }))

    if (!firstName && !lastName && !organization && phones.length === 0 && emails.length === 0) {
      continue
    }

    people.push({
      // Synthesised so the preview has a stable key; index keeps it unique per file
      resourceName: `csv/${index}`,
      names: [
        {
          givenName: firstName,
          familyName: lastName,
          unstructuredName: [firstName, middleName, lastName].filter(Boolean).join(' ') || undefined,
        },
      ],
      phoneNumbers: phones,
      emailAddresses: emails,
      organizations: organization ? [{ name: organization }] : undefined,
      addresses: [{
        streetAddress: cell(row, col.addressStreet),
        extendedAddress: cell(row, col.addressExtended),
        city: cell(row, col.addressCity),
        country: cell(row, col.addressCountry),
        formattedValue: cell(row, col.addressFormatted),
      }],
      urls: [{ value: cell(row, col.website1) }],
    })
  }

  return people
}
