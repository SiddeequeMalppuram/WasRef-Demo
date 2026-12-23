import { describe, expect, it } from 'vitest'
import { decodeJwtPayload, getTokenExpiryMs, isTokenExpired } from './session'

/** Build an unsigned JWT-shaped token: only the payload matters to these helpers. */
function makeToken(payload: Record<string, unknown>): string {
  const encode = (value: string) => {
    const utf8 = new TextEncoder().encode(value)
    let binary = ''
    for (const byte of utf8) binary += String.fromCharCode(byte)
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  }
  return `${encode('{"alg":"HS256","typ":"JWT"}')}.${encode(JSON.stringify(payload))}.signature`
}

describe('decodeJwtPayload', () => {
  it('reads the payload claims of a JWT', () => {
    const token = makeToken({ userId: 3, username: 'Suhailah', role: 'user', exp: 1_800_000_000 })
    expect(decodeJwtPayload(token)).toMatchObject({ userId: 3, username: 'Suhailah', role: 'user', exp: 1_800_000_000 })
  })

  it('reads non-ASCII names from the payload', () => {
    const token = makeToken({ username: 'عبدالله' })
    expect(decodeJwtPayload(token)?.username).toBe('عبدالله')
  })

  it('returns null for a missing or malformed token', () => {
    expect(decodeJwtPayload(null)).toBeNull()
    expect(decodeJwtPayload('')).toBeNull()
    expect(decodeJwtPayload('not-a-jwt')).toBeNull()
    expect(decodeJwtPayload('header.@@@.signature')).toBeNull()
  })
})

describe('getTokenExpiryMs', () => {
  it('converts the exp claim to milliseconds', () => {
    expect(getTokenExpiryMs(makeToken({ exp: 1_800_000_000 }))).toBe(1_800_000_000_000)
  })

  it('returns null when the payload has no exp', () => {
    expect(getTokenExpiryMs(makeToken({ username: 'no-exp' }))).toBeNull()
  })
})

describe('isTokenExpired', () => {
  it('is true once exp has passed', () => {
    const token = makeToken({ exp: 1_800_000_000 })
    expect(isTokenExpired(token, 1_800_000_001_000)).toBe(true)
  })

  it('is false while exp is still in the future', () => {
    const token = makeToken({ exp: 1_800_000_000 })
    expect(isTokenExpired(token, 1_799_999_999_000)).toBe(false)
  })

  it('is true for a missing, unreadable or unparseable token', () => {
    expect(isTokenExpired(null)).toBe(true)
    expect(isTokenExpired('garbage')).toBe(true)
  })

  it('is false for a readable token without exp (only the API can reject it)', () => {
    expect(isTokenExpired(makeToken({ username: 'no-exp' }), 1_800_000_000_000)).toBe(false)
  })
})
