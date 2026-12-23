//#region web/src/features/Com/Customer/hooks/useGoogleSession.ts
/**
 * useGoogleSession — one Google OAuth session shared by every contact action.
 *
 * The API holds the client secret, so the app only ever sees a short-lived
 * `state` handle: the consent screen opens in a Custom Tab, the API exchanges
 * the code on its public callback, and the app polls until the token is stored.
 * Every Google write/read then passes that `state` — the token itself never
 * reaches the WebView.
 *
 * Reuse: while the session is `ready` (15 minutes, the API TTL) every Google
 * action is silently authenticated. Once Google answers 401 the caller calls
 * `reset()` and the next action re-opens consent.
 *
 * Background safety: a poll fired while the app is behind the Custom Tab is
 * answered by the API but never delivered to the paused WebView, so it rejects
 * with "Failed to fetch". Polls are therefore gated on `appStateChange`, and
 * transient transport failures are retried instead of ending the session.
 *
 * Hierarchy:
 *   State      → phase, error, state handle
 *   Action     → withSession (ensure consent → run the callback)
 *   Lifecycle  → reset, cancel, unmount cleanup
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useCallback, useEffect, useRef, useState } from 'react'
import { App as CapApp } from '@capacitor/app'
import { Browser } from '@capacitor/browser'

import { isNativePlatform } from '@/core/lib/Aib.env'

import { describeError, isTransientNetworkError } from '../Customer.utils'
import {
  cancelGoogleImportSession,
  pollGoogleImportSession,
  startGoogleImportSession,
} from '../Customer.api'

// -------------------------------------------------------------------------------
// -- Constants ------------------------------------------------------------------
// -------------------------------------------------------------------------------

/** Poll cadence while the consent tab is open. */
const POLL_INTERVAL_MS = 2000
/** Matches the API's 15-minute SESSION_TTL_SECONDS — only foreground polls count. */
const POLL_MAX_ATTEMPTS = 450
/** Consecutive transport failures tolerated before giving up. */
const POLL_MAX_NETWORK_FAILURES = 6

// -------------------------------------------------------------------------------
// -- Types ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

export type GoogleSessionPhase = 'idle' | 'waiting' | 'ready'

export interface UseGoogleSessionResult {
  /** idle → no session · waiting → consent tab open · ready → token stored */
  phase: GoogleSessionPhase
  /** Last failure (consent error, timeout, expired token) */
  error: string | null
  /** Clear the error banner without touching the session */
  clearError: () => void
  /**
   * Run `action` with a ready session id, opening consent first when needed.
   * Rejects when the user cancels or Google fails; the caller shows the message.
   */
  withSession: <T>(action: (state: string) => Promise<T>) => Promise<T>
  /** Forget the current session so the next action re-consents (e.g. after 401). */
  reset: () => void
  /** Close the consent tab and drop the session server-side. */
  cancel: () => void
}

// -------------------------------------------------------------------------------
// -- useGoogleSession -----------------------------------------------------------
// -------------------------------------------------------------------------------

export function useGoogleSession(): UseGoogleSessionResult {
  const [phase, setPhase] = useState<GoogleSessionPhase>('idle')
  const [error, setError] = useState<string | null>(null)

  // Ready session handle (null while none)
  const stateRef = useRef<string | null>(null)
  // Session currently waiting on consent (also tracked for the resume listener)
  const pendingStateRef = useRef<string | null>(null)
  // In-flight consent promise, so two taps share one tab
  const pendingRef = useRef<Promise<string> | null>(null)
  // setInterval handle + counters
  const timerRef = useRef<number | null>(null)
  const attemptsRef = useRef(0)
  const networkFailuresRef = useRef(0)
  // Whether the WebView is in front; a request sent while paused never lands
  const appActiveRef = useRef(true)
  // Active poll resolver/rejecter, so cancel() can settle the awaiting action
  const settleRef = useRef<{ resolve: (state: string) => void; reject: (err: Error) => void } | null>(null)

  /** Stop the interval and forget the counters. */
  const stopPolling = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
    attemptsRef.current = 0
    networkFailuresRef.current = 0
  }, [])

  /** Close the Custom Tab — no-op on the web build. */
  const closeConsentTab = useCallback(() => {
    if (isNativePlatform()) {
      void Browser.close().catch(() => undefined)
    }
  }, [])

  /** Settle the awaiting action with a failure. */
  const failPending = useCallback(
    (message: string) => {
      stopPolling()
      settleRef.current?.reject(new Error(message))
      settleRef.current = null
      pendingRef.current = null
      setPhase('idle')
      setError(message)
      closeConsentTab()
    },
    [closeConsentTab, stopPolling],
  )

  /** One poll: pending → keep waiting, ready → resolve, error → fail. */
  const pollOnce = useCallback(
    async (state: string) => {
      // Never fire while the Custom Tab owns the screen
      if (!appActiveRef.current) return

      attemptsRef.current += 1
      if (attemptsRef.current > POLL_MAX_ATTEMPTS) {
        failPending('Timed out waiting for Google. Please try again.')
        return
      }

      try {
        const session = await pollGoogleImportSession(state)
        networkFailuresRef.current = 0

        if (session.status === 'ready') {
          stopPolling()
          stateRef.current = state
          setPhase('ready')
          settleRef.current?.resolve(state)
          settleRef.current = null
          pendingRef.current = null
          closeConsentTab()
          return
        }

        if (session.status === 'error') {
          failPending(session.error ?? 'Google authorization failed')
        }
      } catch (err) {
        if (
          isTransientNetworkError(err) &&
          networkFailuresRef.current + 1 < POLL_MAX_NETWORK_FAILURES
        ) {
          networkFailuresRef.current += 1
          return
        }
        failPending(describeError(err, 'Could not read the Google session'))
      }
    },
    [closeConsentTab, failPending, stopPolling],
  )

  // -----------------------------------------------------------------------------
  // -- Lifecycle listeners -------------------------------------------------------
  // -----------------------------------------------------------------------------

  // Catch up the moment the user returns from the Custom Tab
  useEffect(() => {
    let removeBrowser: (() => void) | undefined
    let removeApp: (() => void) | undefined

    if (isNativePlatform()) {
      Browser.addListener('browserFinished', () => {
        // The user came back early — check the session right away
        const state = pendingStateRef.current
        if (state) void pollOnce(state)
      })
        .then((handle) => {
          removeBrowser = () => void handle.remove()
        })
        .catch(() => undefined)
    }

    CapApp.addListener('appStateChange', ({ isActive }) => {
      appActiveRef.current = isActive
      if (!isActive) return
      // Resume: poll immediately instead of waiting for the next tick
      const state = pendingStateRef.current
      if (state) void pollOnce(state)
    })
      .then((handle) => {
        removeApp = () => void handle.remove()
      })
      .catch(() => undefined)

    return () => {
      removeBrowser?.()
      removeApp?.()
    }
    // pollOnce only touches refs and state setters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Never leave a timer behind
  useEffect(() => stopPolling, [stopPolling])

  // -----------------------------------------------------------------------------
  // -- Actions -------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const reset = useCallback(() => {
    stopPolling()
    stateRef.current = null
    pendingStateRef.current = null
    pendingRef.current = null
    settleRef.current = null
    setPhase('idle')
  }, [stopPolling])

  const cancel = useCallback(() => {
    const state = stateRef.current ?? pendingStateRef.current
    stopPolling()
    stateRef.current = null
    pendingStateRef.current = null
    settleRef.current?.reject(new Error('Google sign-in cancelled'))
    settleRef.current = null
    pendingRef.current = null
    setPhase('idle')
    closeConsentTab()
    if (state) void cancelGoogleImportSession(state).catch(() => undefined)
  }, [closeConsentTab, stopPolling])

  const withSession = useCallback(
    async <T,>(action: (state: string) => Promise<T>): Promise<T> => {
      // Reuse a live session
      if (stateRef.current && phase === 'ready') return action(stateRef.current)

      // Share one consent tab between concurrent taps
      if (!pendingRef.current) {
        setError(null)
        setPhase('waiting')

        pendingRef.current = (async () => {
          const session = await startGoogleImportSession()
          pendingStateRef.current = session.state
          stateRef.current = session.state

          if (isNativePlatform()) {
            await Browser.open({ url: session.authUrl })
          } else {
            window.open(session.authUrl, '_blank', 'noopener,noreferrer')
          }

          stopPolling()
          const ready = new Promise<string>((resolve, reject) => {
            settleRef.current = { resolve, reject }
          })
          timerRef.current = window.setInterval(() => {
            const state = pendingStateRef.current
            if (state) void pollOnce(state)
          }, POLL_INTERVAL_MS)
          return ready
        })().catch((err: unknown) => {
          // Start/open failed — surface it and allow a retry
          const message = err instanceof Error ? err.message : 'Could not start the Google sign-in'
          pendingRef.current = null
          stateRef.current = null
          pendingStateRef.current = null
          setPhase('idle')
          setError(message)
          throw err
        })
      }

      const state = await pendingRef.current
      return action(state)
    },
    [phase, pollOnce, stopPolling],
  )

  return {
    phase,
    error,
    clearError: () => setError(null),
    withSession,
    reset,
    cancel,
  }
}
