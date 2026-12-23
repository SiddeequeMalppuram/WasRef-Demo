//#region web/src/features/Bot/Bot.store.test.ts
/**
 * Seed hand-over between a page and the assistant sheet: a page opens the sheet
 * with a ready question, the sheet consumes it exactly once, and a plain open
 * never replays the previous page's question.
 */
//#endregion

import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useBotChatStore } from './Bot.store'

describe('Bot.store seed hand-over', () => {
  beforeEach(() => {
    useBotChatStore.setState({ isOpen: false, seed: null })
  })

  it('opens plain without a seed and drops any stale seed', () => {
    useBotChatStore.getState().openWith({ text: 'Create customer Ali' })
    useBotChatStore.getState().open()

    const state = useBotChatStore.getState()
    expect(state.isOpen).toBe(true)
    expect(state.seed).toBeNull()
  })

  it('keeps the seeded question and the Google link until the sheet consumes it', () => {
    const createLinkedCustomer = vi.fn(async () => ({ idCustomer: 77, customerName: 'Ali', created: true }))

    useBotChatStore.getState().openWith({
      text: 'Create customer Ali with phone 0501234567',
      googleResourceName: 'people/c123',
      createLinkedCustomer,
    })

    const seeded = useBotChatStore.getState()
    expect(seeded.isOpen).toBe(true)
    expect(seeded.seed?.text).toBe('Create customer Ali with phone 0501234567')
    expect(seeded.seed?.googleResourceName).toBe('people/c123')
    expect(seeded.seed?.createLinkedCustomer).toBe(createLinkedCustomer)

    useBotChatStore.getState().consumeSeed()
    expect(useBotChatStore.getState().seed).toBeNull()
    expect(useBotChatStore.getState().isOpen).toBe(true)
  })

  it('clears the seed when the sheet closes', () => {
    useBotChatStore.getState().openWith({ text: 'Create customer Ali' })
    useBotChatStore.getState().close()

    const state = useBotChatStore.getState()
    expect(state.isOpen).toBe(false)
    expect(state.seed).toBeNull()
  })
})
