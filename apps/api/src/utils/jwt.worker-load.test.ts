import { describe, expect, it, vi } from 'vitest'

describe('Worker module initialization', () => {
  it('does not request random values while loading the JWT module', async () => {
    const randomUUID = vi.spyOn(globalThis.crypto, 'randomUUID')
    vi.resetModules()

    const jwt = await import('./jwt.js')
    expect(jwt.resolveJwtSecret('worker', 'worker-secret')).toBe('worker-secret')
    expect(randomUUID).not.toHaveBeenCalled()

    randomUUID.mockRestore()
  })
})
