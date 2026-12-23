import { describe, expect, it } from 'vitest'
import { generateToken, resolveJwtSecret, resolveRequestJwtSecret, verifyToken } from './jwt.js'

const payload = { userId: 7, username: 'operator', role: 'user' }

describe('runtime JWT secrets', () => {
  it('fails closed when the Worker binding is absent', () => {
    expect(() => resolveJwtSecret('worker')).toThrow(/JWT_SECRET/)
    expect(() => resolveRequestJwtSecret({ DB: {} })).toThrow(/JWT_SECRET/)
  })

  it('uses the supplied Worker binding', () => {
    expect(resolveJwtSecret('worker', 'worker-secret')).toBe('worker-secret')
  })

  it('verifies tokens only with the secret that signed them', () => {
    const token = generateToken(payload, 'first-secret')
    expect(verifyToken(token, 'first-secret')).toMatchObject(payload)
    expect(() => verifyToken(token, 'different-secret')).toThrow(/Invalid or expired token/)
  })
})
