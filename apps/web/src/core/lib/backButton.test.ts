/**
 * Unit tests for the Android back-gesture registry.
 * Pure module — the Capacitor listener and the Sheet wrapper are not exercised here.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'

import { backHandlerCount, pushBackHandler, runTopBackHandler } from './backButton'

/** Unregister functions to drain after each test (the registry is module state). */
const registered: Array<() => void> = []

/** Register a handler and remember how to remove it. */
function register(handler: () => void): () => void {
  const remove = pushBackHandler(handler)
  registered.push(remove)
  return remove
}

afterEach(() => {
  while (registered.length) registered.pop()?.()
  expect(backHandlerCount()).toBe(0)
})

describe('runTopBackHandler', () => {
  it('reports false when nothing is open', () => {
    expect(backHandlerCount()).toBe(0)
    expect(runTopBackHandler()).toBe(false)
  })

  it('runs the registered handler and reports true', () => {
    const handler = vi.fn()
    register(handler)

    expect(runTopBackHandler()).toBe(true)
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('closes the most recently opened overlay first (LIFO)', () => {
    const parent = vi.fn()
    const child = vi.fn()
    register(parent)
    register(child)

    expect(runTopBackHandler()).toBe(true)
    expect(child).toHaveBeenCalledTimes(1)
    expect(parent).not.toHaveBeenCalled()

    // The registry does not self-remove — the sheet closes and unregisters
    registered.pop()?.()
    expect(runTopBackHandler()).toBe(true)
    expect(parent).toHaveBeenCalledTimes(1)
  })

  it('stops running a handler once it is unregistered', () => {
    const handler = vi.fn()
    const remove = register(handler)
    remove()

    expect(backHandlerCount()).toBe(0)
    expect(runTopBackHandler()).toBe(false)
    expect(handler).not.toHaveBeenCalled()
  })
})

describe('pushBackHandler', () => {
  it('removes only its own entry when unmounted out of order', () => {
    const first = vi.fn()
    const second = vi.fn()
    const removeFirst = register(first)
    register(second)

    // The older sheet unmounts first — the newer one must stay on top
    removeFirst()
    expect(backHandlerCount()).toBe(1)

    expect(runTopBackHandler()).toBe(true)
    expect(second).toHaveBeenCalledTimes(1)
    expect(first).not.toHaveBeenCalled()
  })

  it('tolerates being unregistered twice', () => {
    const handler = vi.fn()
    const remove = register(handler)

    remove()
    expect(() => remove()).not.toThrow()
    expect(backHandlerCount()).toBe(0)
  })
})
