//#region web/src/features/Chat/ChatCallLayer.tsx
/**
 * ChatCallLayer — global WR-Chat audio call UI + WebRTC lifecycle.
 *
 * Mounted once in AppLayout:
 *   - polls /api/chat/calls/incoming every 2.5 s for ringing calls (while idle)
 *   - outgoing: getUserMedia → RTCPeerConnection offer → POST /calls → poll answer
 *   - incoming: Accept → getUserMedia → answer SDP → POST /calls/:id/answer
 *   - both: trickle ICE via /calls/:id/ice and poll the other side's candidates
 *   - overlay with Calling… / Incoming / Connected timer / Mute / End call
 *
 * Signaling is D1-polled (1.2 s) — no WebSocket server required. Uses a public
 * STUN server; peer-to-peer media works when NAT traversal succeeds (no TURN).
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { BellRing, Mic, MicOff, Phone, PhoneOff } from 'lucide-react'
import {
  CALL_DISCONNECT_GRACE_MS,
  callConnectionHealth,
  getCallAudioStream,
  routeCallAudioToEarpiece,
  startCallBell,
  waitForIceGathering,
} from './ChatCall.utils'
import { toast } from 'sonner'
import { useAuthStore } from '@/features/Auth'
import { pushBackHandler } from '@/core/lib/backButton'
import {
  addChatCallIce,
  answerChatCall,
  createChatCall,
  declineChatCall,
  endChatCall,
  getChatCall,
  getIncomingChatCalls,
} from './Chat.api'
import { useChatCallStore } from './ChatCall.store'
import { useChatStore } from './Chat.store'
import type { ChatCallDTO } from './Chat.types'

// -------------------------------------------------------------------------------
// -- Constants / helpers --------------------------------------------------------
// -------------------------------------------------------------------------------

type CallPhase = 'idle' | 'outgoing' | 'incoming' | 'connecting' | 'active'

const ICE_SERVERS: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }]

function displayName(person: { username: string; fullName?: string | null }): string {
  return (person.fullName || person.username || '').trim() || person.username
}

function initials(text: string): string {
  const parts = text.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

function formatElapsed(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

// -------------------------------------------------------------------------------
// -- ChatCallLayer --------------------------------------------------------------
// -------------------------------------------------------------------------------

export function ChatCallLayer() {
  const myId = useAuthStore((s) => s.user?.id ?? 0)
  const callRequest = useChatCallStore((s) => s.request)
  const clearRequest = useChatCallStore((s) => s.clearRequest)

  // -----------------------------------------------------------------------------
  // -- State and refs
  // -----------------------------------------------------------------------------

  const [phase, setPhase] = useState<CallPhase>('idle')
  const phaseRef = useRef<CallPhase>('idle')
  const [call, setCall] = useState<ChatCallDTO | null>(null)
  const [peerName, setPeerName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [muted, setMuted] = useState(false)
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [elapsed, setElapsed] = useState(0)

  const pcRef = useRef<RTCPeerConnection | null>(null)
  const localStreamRef = useRef<MediaStream | null>(null)
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null)
  const seenIceRef = useRef<Set<number>>(new Set())
  const pendingIceRef = useRef<string[]>([])
  const callIdRef = useRef<number | null>(null)
  const callConversationRef = useRef<number | null>(null)
  const answerAppliedRef = useRef(false)

  const changePhase = useCallback((next: CallPhase) => {
    phaseRef.current = next
    setPhase(next)
  }, [])

  const cleanupMedia = useCallback(() => {
    localStreamRef.current?.getTracks().forEach((track) => track.stop())
    localStreamRef.current = null
    pcRef.current?.close()
    pcRef.current = null
    if (remoteAudioRef.current) remoteAudioRef.current.srcObject = null
    seenIceRef.current = new Set()
    pendingIceRef.current = []
    callIdRef.current = null
    callConversationRef.current = null
    answerAppliedRef.current = false
    phaseRef.current = 'idle'
    setMuted(false)
    setStartedAt(null)
    setElapsed(0)
    setCall(null)
    setError(null)
    setPhase('idle')
  }, [])

  /** After a call ends, reopen WR-Chat on that conversation's thread. */
  const returnToChat = useCallback((idConversation: number | null | undefined) => {
    if (idConversation && idConversation > 0) {
      useChatStore.getState().open(idConversation)
    }
  }, [])

  /** Connection dropped: hide the dead call, release media, tell the other side. */
  const connectionLost = useCallback(
    (pc: RTCPeerConnection) => {
      if (pcRef.current !== pc) return
      const idCall = callIdRef.current
      const idConversation = callConversationRef.current
      toast.error('Call disconnected')
      cleanupMedia()
      if (idCall) void endChatCall(idCall).catch(() => {})
      returnToChat(idConversation)
    },
    [cleanupMedia, returnToChat],
  )

  /** React to ICE / connection changes: mute concealment noise while the link is
   *  down, end the call when ICE fails instead of running a dead-call timer. */
  const watchPeerConnection = useCallback(
    (pc: RTCPeerConnection) => {
      let graceTimer: number | null = null
      const clearGrace = () => {
        if (graceTimer !== null) {
          window.clearTimeout(graceTimer)
          graceTimer = null
        }
      }
      const onStateChange = () => {
        if (pcRef.current !== pc) {
          clearGrace()
          return
        }
        const health = callConnectionHealth(pc.connectionState, pc.iceConnectionState)
        if (health === 'lost') {
          clearGrace()
          connectionLost(pc)
        } else if (health === 'reconnecting') {
          // The remote audio element keeps playing concealment noise (a steady hum) without RTP.
          if (remoteAudioRef.current) remoteAudioRef.current.muted = true
          if (graceTimer === null) {
            graceTimer = window.setTimeout(() => {
              graceTimer = null
              if (pcRef.current === pc) connectionLost(pc)
            }, CALL_DISCONNECT_GRACE_MS)
          }
        } else {
          clearGrace()
          if (remoteAudioRef.current) remoteAudioRef.current.muted = false
        }
      }
      pc.onconnectionstatechange = onStateChange
      pc.oniceconnectionstatechange = onStateChange
    },
    [connectionLost],
  )

  // -----------------------------------------------------------------------------
  // -- Start an outgoing call (from the Chat sheet call button)
  // -----------------------------------------------------------------------------

  const startOutgoing = useCallback(
    async (request: { idConversation: number; calleeId: number; calleeName: string }) => {
      if (phaseRef.current !== 'idle') return
      setError(null)
      setPeerName(request.calleeName)
      let pc: RTCPeerConnection | null = null
      try {
        const stream = await getCallAudioStream()
        localStreamRef.current = stream
        changePhase('outgoing')

        /* Peer connection for  outgoing audio call */
        pc = new RTCPeerConnection({ iceServers: ICE_SERVERS })
        pcRef.current = pc
        watchPeerConnection(pc)
        stream.getTracks().forEach((track) => pc?.addTrack(track, stream))
        pc.ontrack = (event) => {
          const audio = remoteAudioRef.current
          if (!audio) return
          audio.srcObject = event.streams[0] ?? new MediaStream([event.track])
          audio.muted = false
          void audio.play().catch(() => {})
        }
        pc.onicecandidate = (event) => {
          if (!event.candidate) return
          const candidate = JSON.stringify(event.candidate.toJSON())
          const idCall = callIdRef.current
          if (idCall) {
            void addChatCallIce(idCall, candidate).catch(() => {})
          } else {
            pendingIceRef.current.push(candidate)
          }
        }

        const offer = await pc.createOffer({ offerToReceiveAudio: true })
        await pc.setLocalDescription(offer)
        await waitForIceGathering(pc)
        const sdp = pc.localDescription?.sdp ?? offer.sdp ?? ''
        const created = await createChatCall(request.idConversation, request.calleeId, sdp)
        callConversationRef.current = request.idConversation
        callIdRef.current = created.idCall
        setCall(created)

        // Flush ICE gathered before the call row existed
        const buffered = pendingIceRef.current
        pendingIceRef.current = []
        for (const candidate of buffered) {
          void addChatCallIce(created.idCall, candidate).catch(() => {})
        }
      } catch (err) {
        cleanupMedia()
        toast.error(
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Microphone permission is required for audio calls.'
            : err instanceof Error
              ? err.message
              : 'Could not start the audio call',
        )
      }
    },
    [changePhase, cleanupMedia, watchPeerConnection],
  )

  // Request from the WR-Chat sheet call button
  useEffect(() => {
    if (!callRequest) return
    clearRequest()
    void startOutgoing(callRequest)
  }, [callRequest, clearRequest, startOutgoing])

  // -----------------------------------------------------------------------------
  // -- Incoming call polling (global while app is open)
  // -----------------------------------------------------------------------------

  useEffect(() => {
    if (!myId) return
    let alive = true
    const pollIncoming = async () => {
      if (!alive) return
      try {
        if (phaseRef.current === 'idle') {
          const calls = await getIncomingChatCalls()
          if (!alive || phaseRef.current !== 'idle' || calls.length === 0) return
          const incoming = calls[0]
          callIdRef.current = incoming.idCall
          callConversationRef.current = incoming.idConversation
          setCall(incoming)
          setPeerName(displayName(incoming.caller))
          setError(null)
          changePhase('incoming')
        } else if (phaseRef.current === 'incoming' && callIdRef.current) {
          // Caller may cancel (or the call may time out) while ringing here
          const latest = await getChatCall(callIdRef.current)
          if (alive && latest.status !== 'ringing') {
            toast.info(latest.status === 'ended' ? 'Missed call' : 'Call ended')
            cleanupMedia()
          }
        }
      } catch {
        /* offline / transient — keep polling */
      }
    }
    void pollIncoming()
    const timer = window.setInterval(() => {
      void pollIncoming()
    }, 2500)
    return () => {
      alive = false
      window.clearInterval(timer)
    }
  }, [myId, changePhase, cleanupMedia])

  // -----------------------------------------------------------------------------
  // -- Signal polling for the active call (answer + ICE + status)
  // -----------------------------------------------------------------------------

  useEffect(() => {
    if (phase === 'idle' || phase === 'incoming') return
    const idCall = call?.idCall ?? callIdRef.current
    if (!idCall) return
    let alive = true
    const tick = async () => {
      try {
        const latest = await getChatCall(idCall)
        if (!alive) return
        const pc = pcRef.current
        if (pc) {
          for (const ice of latest.ice) {
            if (seenIceRef.current.has(ice.idIce)) continue
            seenIceRef.current.add(ice.idIce)
            if (ice.idUser === myId) continue
            try {
              await pc.addIceCandidate(JSON.parse(ice.candidate))
            } catch {
              /* ignore malformed / late candidate */
            }
          }
        }
        if (latest.status === 'accepted') {
          if (
            phaseRef.current === 'outgoing' &&
            !answerAppliedRef.current &&
            pc &&
            latest.answerSDP
          ) {
            answerAppliedRef.current = true
            await pc.setRemoteDescription({ type: 'answer', sdp: latest.answerSDP })
            setCall(latest)
            setStartedAt(latest.answeredAt ?? Math.floor(Date.now() / 1000))
            changePhase('active')
          }
        } else if (latest.status === 'declined' || latest.status === 'ended' || latest.status === 'missed') {
          if (phaseRef.current !== 'idle') {
            if (latest.status === 'declined') toast.info('Call declined')
            else if (latest.status === 'missed') toast.info('No answer')
            else if (phaseRef.current === 'active') toast.info('Call ended')
            cleanupMedia()
            returnToChat(latest.idConversation)
          }
        } else if (
          latest.status === 'ringing' &&
          phaseRef.current === 'outgoing' &&
          Math.floor(Date.now() / 1000) - latest.createdAt > 45
        ) {
          // Client-side ring timeout (also expired server-side)
          toast.info('No answer')
          cleanupMedia()
          void endChatCall(idCall).catch(() => {})
          returnToChat(latest.idConversation)
        }
      } catch {
        /* keep polling */
      }
    }
    void tick()
    const timer = window.setInterval(() => {
      void tick()
    }, 1200)
    return () => {
      alive = false
      window.clearInterval(timer)
    }
  }, [phase, call?.idCall, myId, changePhase, cleanupMedia, returnToChat])

  // -----------------------------------------------------------------------------
  // -- Call duration timer
  // -----------------------------------------------------------------------------

  useEffect(() => {
    if (phase !== 'active' || !startedAt) {
      setElapsed(0)
      return
    }
    const update = () => setElapsed(Math.max(0, Math.floor(Date.now() / 1000) - startedAt))
    update()
    const timer = window.setInterval(update, 1000)
    return () => window.clearInterval(timer)
  }, [phase, startedAt])

  // Ring while an incoming call is waiting for an answer: native CallBell
  // (device ringtone / vibration) in the Android and iOS apps, WebAudio chime
  // on the web.
  useEffect(() => {
    if (phase !== 'incoming') return
    try {
      return startCallBell()
    } catch {
      // Keep call controls usable if the bell cannot start.
    }
  }, [phase])

  // Native (Android + iOS): route the call audio to the earpiece (Chromium's
  // WebView default is the loudspeaker, which leaks back into the mic and echoes).
  useEffect(() => {
    if (phase === 'idle' || phase === 'incoming') return
    void routeCallAudioToEarpiece()
  }, [phase])

  // Hide the chat sheet while the call screen is up: tapping the portal overlay is
  // "outside" for Radix's modal Sheet, whose delayed dismiss callback would otherwise
  // close the chat right after End and swallow returnToChat. Reopened on call end.
  useEffect(() => {
    if (phase !== 'idle') useChatStore.getState().close()
  }, [phase])

  // Block Android back from leaving the app while a call overlay is up
  useEffect(() => {
    if (phase === 'idle') return
    return pushBackHandler(() => true)
  }, [phase])

  // -----------------------------------------------------------------------------
  // -- Incoming call actions
  // -----------------------------------------------------------------------------

  const acceptIncoming = async () => {
    if (!call || !call.offerSDP) return
    setError(null)
    changePhase('connecting')
    try {
      const stream = await getCallAudioStream()
      localStreamRef.current = stream
      callIdRef.current = call.idCall
      callConversationRef.current = call.idConversation

      /* Peer connection for  incoming audio call */
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS })
      pcRef.current = pc
      watchPeerConnection(pc)
      stream.getTracks().forEach((track) => pc.addTrack(track, stream))
      pc.ontrack = (event) => {
        const audio = remoteAudioRef.current
        if (!audio) return
        audio.srcObject = event.streams[0] ?? new MediaStream([event.track])
        audio.muted = false
        void audio.play().catch(() => {})
      }
      pc.onicecandidate = (event) => {
        if (!event.candidate) return
        const candidate = JSON.stringify(event.candidate.toJSON())
        void addChatCallIce(call.idCall, candidate).catch(() => {})
      }

      await pc.setRemoteDescription({ type: 'offer', sdp: call.offerSDP })
      const answer = await pc.createAnswer()
      await pc.setLocalDescription(answer)
      await waitForIceGathering(pc)
      const sdp = pc.localDescription?.sdp ?? answer.sdp ?? ''
      const answered = await answerChatCall(call.idCall, sdp)
      setCall(answered)
      setStartedAt(answered.answeredAt ?? Math.floor(Date.now() / 1000))
      changePhase('active')
    } catch (err) {
      cleanupMedia()
      toast.error(
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Microphone permission is required for audio calls.'
          : err instanceof Error
            ? err.message
            : 'Could not answer the call',
      )
    }
  }

  const declineIncoming = () => {
    const idCall = call?.idCall ?? callIdRef.current
    const idConversation = call?.idConversation ?? null
    cleanupMedia()
    if (idCall) void declineChatCall(idCall).catch(() => {})
    returnToChat(idConversation)
  }

  const hangUp = () => {
    const idCall = call?.idCall ?? callIdRef.current
    const idConversation = call?.idConversation ?? null
    // Close the call screen immediately; the API update is best-effort
    cleanupMedia()
    if (idCall) void endChatCall(idCall).catch(() => {})
    returnToChat(idConversation)
  }

  const toggleMute = () => {
    const stream = localStreamRef.current
    if (!stream) return
    const next = !muted
    stream.getAudioTracks().forEach((track) => {
      track.enabled = !next
    })
    setMuted(next)
  }

  // -----------------------------------------------------------------------------
  // -- Render
  // -----------------------------------------------------------------------------

  const statusText =
    phase === 'outgoing'
      ? 'Calling…'
      : phase === 'connecting'
        ? 'Connecting…'
        : phase === 'active'
          ? formatElapsed(elapsed)
          : phase === 'incoming'
            ? 'Incoming audio call'
            : ''

  return (
    <>
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

      {/* Portal to body so the call screen stacks above the Radix WR-Chat Sheet */}
      {phase !== 'idle'
        ? createPortal(
        <div className="pointer-events-auto fixed inset-0 z-[100000] flex flex-col items-center justify-between bg-slate-900/95 p-6 text-white">
          {/* Header for  call overlay */}
          <div className="pt-6 text-xs font-semibold uppercase tracking-wide text-sky-300">
            WR-Chat audio call
          </div>

          {/* Card for  peer identity */}
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="inline-flex h-24 w-24 items-center justify-center rounded-full bg-sky-600 text-3xl font-bold text-white shadow-lg">
              {initials(peerName || '?')}
            </div>
            {/* Name for  call peer */}
            <div className="text-2xl font-semibold">{peerName || 'Staff'}</div>
            {/* Text for  call status / timer */}
            <div className={`flex items-center justify-center gap-2 text-sm ${phase === 'active' ? 'tabular-nums text-emerald-300' : 'text-sky-200'}`}>
              {phase === 'incoming' ? <BellRing aria-hidden="true" className="h-4 w-4 animate-pulse" /> : null}
              {statusText}
            </div>
            {/* Text for  call error */}
            {error ? <div className="text-xs text-red-300">{error}</div> : null}
          </div>

          {/* Row for  call controls */}
          <div className="flex items-center gap-6 pb-10">
            {phase === 'incoming' ? (
              <>
                {/* Button for  Decline incoming call */}
                <button
                  type="button"
                  onClick={() => declineIncoming()}
                  aria-label="Decline call"
                  className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-red-600 text-white shadow-lg active:bg-red-700"
                >
                  <PhoneOff className="h-6 w-6" />
                </button>
                {/* Button for  Accept incoming call */}
                <button
                  type="button"
                  onClick={() => void acceptIncoming()}
                  aria-label="Accept call"
                  className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg active:bg-emerald-700"
                >
                  <Phone className="h-6 w-6" />
                </button>
              </>
            ) : (
              <>
                {/* Button for  Mute microphone */}
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
                  className={`inline-flex h-14 w-14 items-center justify-center rounded-full shadow-lg ${
                    muted ? 'bg-white text-slate-900' : 'bg-slate-700 text-white active:bg-slate-600'
                  }`}
                >
                  {muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                </button>
                {/* Button for  End call */}
                <button
                  type="button"
                  onClick={() => hangUp()}
                  aria-label="End call"
                  className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-red-600 text-white shadow-lg active:bg-red-700"
                >
                  <PhoneOff className="h-6 w-6" />
                </button>
              </>
            )}
          </div>
        </div>,
        document.body,
      )
        : null}
    </>
  )
}
