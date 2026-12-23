/**
 * Unit tests for the Work card status tint helper (pure function, node env).
 * Work_Status is a user-editable lookup, so the tone is matched by label keywords.
 */
import { describe, expect, it } from 'vitest'

import { workStatusCardTone } from './Work.utils'

describe('workStatusCardTone', () => {
  it('maps the seeded Work_Status labels to distinct very light tints', () => {
    expect(workStatusCardTone('Scheduled').card).toBe('bg-sky-50')
    expect(workStatusCardTone('Attended').card).toBe('bg-lime-50')
    expect(workStatusCardTone('Shop').card).toBe('bg-violet-50')
    expect(workStatusCardTone('Site').card).toBe('bg-amber-50')
    expect(workStatusCardTone('Vehicle').card).toBe('bg-orange-50')
    expect(workStatusCardTone('Delayed').card).toBe('bg-red-100')
    expect(workStatusCardTone('Finished').card).toBe('bg-green-100')
  })

  it('matches labels case-insensitively and by keyword', () => {
    expect(workStatusCardTone('finished early').card).toBe('bg-green-100')
    expect(workStatusCardTone('IN PROGRESS').card).toBe('bg-lime-50')
    expect(workStatusCardTone('Cancelled').card).toBe('bg-fuchsia-50')
  })

  it('falls back to white for custom or missing statuses', () => {
    expect(workStatusCardTone('Custom Review')).toEqual({ card: 'bg-white', border: 'border-slate-200' })
    expect(workStatusCardTone('')).toEqual({ card: 'bg-white', border: 'border-slate-200' })
    expect(workStatusCardTone(null)).toEqual({ card: 'bg-white', border: 'border-slate-200' })
    expect(workStatusCardTone(undefined)).toEqual({ card: 'bg-white', border: 'border-slate-200' })
  })
})
