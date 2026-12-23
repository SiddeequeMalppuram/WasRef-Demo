import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  callConnectionHealth,
  getCallAudioStream,
  hasNativeCallBell,
  routeCallAudioToEarpiece,
  startCallBell,
  startIncomingRingtone,
  waitForIceGathering,
} from './ChatCall.utils'

describe('getCallAudioStream', () => {
  it('requests echo-cancelled audio for calls', async () => {
    const stream = {} as MediaStream
    const getUserMedia = vi.fn().mockResolvedValue(stream)

    await expect(getCallAudioStream({ getUserMedia })).resolves.toBe(stream)
    expect(getUserMedia).toHaveBeenCalledWith({
      audio: { echoCancellation: true },
      video: false,
    })
  })
})

function createFakeAudioContext() {
  const oscillators: Array<{ frequency: { value: number }; start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }> = []
  const gain = {
    gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
    connect: vi.fn(),
  }
  const context = {
    currentTime: 0,
    destination: {},
    createGain: vi.fn(() => gain),
    createOscillator: vi.fn(() => {
      const oscillator = { frequency: { value: 0 }, type: 'sine', connect: vi.fn(), start: vi.fn(), stop: vi.fn() }
      oscillators.push(oscillator)
      return oscillator
    }),
    resume: vi.fn(async () => undefined),
    close: vi.fn(async () => undefined),
  } as unknown as AudioContext
  return { context, oscillators }
}

describe('startIncomingRingtone (web fallback)', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('repeats a two-beep ring burst until stopped, then closes its audio context', async () => {
    vi.useFakeTimers()
    const { context, oscillators } = createFakeAudioContext()

    const stop = startIncomingRingtone(() => context)
    expect(oscillators.map((oscillator) => oscillator.frequency.value)).toEqual([1000, 750, 1000, 750])
    expect(context.resume).toHaveBeenCalledOnce()

    await vi.advanceTimersByTimeAsync(2000)
    expect(oscillators).toHaveLength(8)

    stop()
    await vi.advanceTimersByTimeAsync(4000)
    expect(oscillators).toHaveLength(8)
    expect(context.close).toHaveBeenCalledOnce()
  })
})

describe('startCallBell', () => {
  it('uses the WebAudio chime outside the Android shell', async () => {
    vi.useFakeTimers()
    expect(hasNativeCallBell()).toBe(false)
    const { context, oscillators } = createFakeAudioContext()

    const stop = startCallBell(() => context)
    expect(oscillators).toHaveLength(4)
    stop()
    expect(context.close).toHaveBeenCalledOnce()
    vi.useRealTimers()
  })
})

describe('routeCallAudioToEarpiece', () => {
  it('reports false outside the Android shell instead of calling the plugin', async () => {
    await expect(routeCallAudioToEarpiece()).resolves.toBe(false)
  })
})

describe('waitForIceGathering', () => {
  function fakePc(initial: RTCIceGatheringState) {
    const listeners = new Set<() => void>()
    const pc = {
      iceGatheringState: initial,
      addEventListener: (_type: string, fn: () => void) => listeners.add(fn),
      removeEventListener: (_type: string, fn: () => void) => listeners.delete(fn),
    }
    return {
      pc,
      finish: () => {
        pc.iceGatheringState = 'complete'
        for (const fn of [...listeners]) fn()
      },
    }
  }

  it('resolves when gathering completes and drops the listener', async () => {
    const { pc, finish } = fakePc('gathering')
    let done = false
    const pending = waitForIceGathering(pc).then(() => {
      done = true
    })
    await Promise.resolve()
    expect(done).toBe(false)
    finish()
    await pending
    expect(done).toBe(true)
  })

  it('resolves on timeout even if gathering never completes', async () => {
    vi.useFakeTimers()
    const { pc } = fakePc('gathering')
    let done = false
    const pending = waitForIceGathering(pc, 1500).then(() => {
      done = true
    })
    await vi.advanceTimersByTimeAsync(1500)
    await pending
    expect(done).toBe(true)
    vi.useRealTimers()
  })

  it('resolves immediately when gathering is already complete', async () => {
    const { pc } = fakePc('complete')
    await expect(waitForIceGathering(pc)).resolves.toBeUndefined()
  })
})

describe('callConnectionHealth', () => {
  it('treats failed / closed ICE as a lost call', () => {
    expect(callConnectionHealth('failed', 'failed')).toBe('lost')
    expect(callConnectionHealth('closed', 'closed')).toBe('lost')
    expect(callConnectionHealth('connected', 'failed')).toBe('lost')
  })

  it('treats disconnected as reconnecting so the hum can be muted first', () => {
    expect(callConnectionHealth('disconnected', 'disconnected')).toBe('reconnecting')
    expect(callConnectionHealth('connected', 'disconnected')).toBe('reconnecting')
  })

  it('keeps connecting / connected calls healthy', () => {
    expect(callConnectionHealth('connecting', 'checking')).toBe('healthy')
    expect(callConnectionHealth('connected', 'completed')).toBe('healthy')
  })
})
