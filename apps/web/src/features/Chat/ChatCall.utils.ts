//#region web/src/features/Chat/ChatCall.utils.ts
/**
 * Incoming-call bell helpers for WR-Chat calls.
 *
 * Native (Capacitor shell, Android + iOS): the CallBell plugin rings and vibrates
 * natively (Android: device ringtone on STREAM_RING; iOS: system alert + vibration),
 * so the bell is still audible when the media stream is captured or rerouted.
 * Web / desktop: a WebAudio chime stands in for the native bell.
 */
//#endregion

import { Capacitor, registerPlugin } from '@capacitor/core'

interface CallBellNative {
  start(): Promise<void>
  stop(): Promise<void>
  routeEarpiece(): Promise<{ ok: boolean }>
  routeSpeaker(): Promise<{ ok: boolean }>
}

const CallBell = registerPlugin<CallBellNative>('CallBell')

const RING_PERIOD_MS = 2000

/** Request call audio with echo cancellation enabled on the device capture path. */
export function getCallAudioStream(
  mediaDevices: Pick<MediaDevices, 'getUserMedia'> = navigator.mediaDevices,
): Promise<MediaStream> {
  return mediaDevices.getUserMedia({
    audio: { echoCancellation: true },
    video: false,
  })
}

/** How long an ICE "disconnected" state may last before the call is treated as lost. */
export const CALL_DISCONNECT_GRACE_MS = 6000

export type CallConnectionHealth = 'healthy' | 'reconnecting' | 'lost'

/**
 * Map the RTCPeerConnection / ICE states onto what the call UI should do:
 * stay silent and wait for recovery on a transient disconnect; end the call
 * once ICE has failed (otherwise the stale audio keeps playing concealment
 * noise — a steady hum — behind a running call timer).
 */
export function callConnectionHealth(
  connectionState: RTCPeerConnectionState | undefined,
  iceConnectionState?: RTCIceConnectionState,
): CallConnectionHealth {
  if (connectionState === 'failed' || connectionState === 'closed' || iceConnectionState === 'failed') {
    return 'lost'
  }
  if (connectionState === 'disconnected' || iceConnectionState === 'disconnected') {
    return 'reconnecting'
  }
  return 'healthy'
}

/** True inside the Capacitor native shell (native CallBell on Android and iOS). */
export function hasNativeCallBell(): boolean {
  return Capacitor.isNativePlatform()
}

/**
 * Resolve once ICE gathering finishes (or after `timeoutMs`) so that
 * `pc.localDescription.sdp` already carries the `a=candidate` lines inline.
 * Older peers that only read the SDP of the answer/offer (and ignore the
 * per-candidate rows) can still connect when candidates sit in the SDP.
 */
export function waitForIceGathering(pc: Pick<RTCPeerConnection, 'iceGatheringState' | 'addEventListener' | 'removeEventListener'>, timeoutMs = 1500): Promise<void> {
  if (pc.iceGatheringState === 'complete') return Promise.resolve()
  return new Promise((resolve) => {
    let settled = false
    const finish = () => {
      if (settled) return
      settled = true
      pc.removeEventListener('icegatheringstatechange', onChange)
      globalThis.clearTimeout(timer)
      resolve()
    }
    const onChange = () => {
      if (pc.iceGatheringState === 'complete') finish()
    }
    const timer = globalThis.setTimeout(finish, timeoutMs)
    pc.addEventListener('icegatheringstatechange', onChange)
  })
}

/**
 * Send the connected call's audio to the earpiece (or a connected headset)
 * instead of the loudspeaker — Chromium's WebView WebRTC default is the speaker,
 * which leaks back into the mic and echoes when you talk continuously.
 */
export function routeCallAudioToEarpiece(): Promise<boolean> {
  if (!hasNativeCallBell()) return Promise.resolve(false)
  return CallBell.routeEarpiece()
    .then((result) => !!result?.ok)
    .catch(() => false)
}

/** Schedule one "ring-ring" burst of two decaying two-tone beeps. */
function ringBurst(context: AudioContext, at: number) {
  const tones: Array<[frequency: number, peak: number, offset: number]> = [
    [1000, 0.32, 0],
    [750, 0.18, 0],
    [1000, 0.32, 0.45],
    [750, 0.18, 0.45],
  ]

  for (const [frequency, peak, offset] of tones) {
    const startsAt = at + offset
    const oscillator = context.createOscillator()
    const envelope = context.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.value = frequency
    envelope.gain.setValueAtTime(0.0001, startsAt)
    envelope.gain.linearRampToValueAtTime(peak, startsAt + 0.015)
    envelope.gain.exponentialRampToValueAtTime(0.0001, startsAt + 0.4)
    oscillator.connect(envelope)
    envelope.connect(context.destination)
    oscillator.start(startsAt)
    oscillator.stop(startsAt + 0.42)
  }
}

/** WebAudio fallback bell — repeats a two-beep "ring-ring" until stopped. */
export function startIncomingRingtone(
  createContext: () => AudioContext = () => new AudioContext(),
): () => void {
  const context = createContext()
  let stopped = false

  const ring = () => {
    if (stopped) return
    ringBurst(context, context.currentTime)
  }

  void context.resume().catch(() => {})
  ring()
  const timer = globalThis.setInterval(ring, RING_PERIOD_MS)

  return () => {
    if (stopped) return
    stopped = true
    globalThis.clearInterval(timer)
    void context.close().catch(() => {})
  }
}

/**
 * Start the incoming-call bell. Android uses the native ringtone + vibration;
 * browsers use the WebAudio chime. Returns a stop function that silences both.
 */
export function startCallBell(createContext?: () => AudioContext): () => void {
  let stopped = false
  let stopWeb: (() => void) | null = null

  if (hasNativeCallBell()) {
    void CallBell.start().catch(() => {
      if (!stopped) stopWeb = startIncomingRingtone(createContext)
    })
  } else {
    stopWeb = startIncomingRingtone(createContext)
  }

  return () => {
    if (stopped) return
    stopped = true
    stopWeb?.()
    if (hasNativeCallBell()) void CallBell.stop().catch(() => {})
  }
}
