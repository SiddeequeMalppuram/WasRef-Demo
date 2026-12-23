//#region web/src/core/hooks/useSessionExpiry.ts
/**
 * Session expiry watchdog.
 *
 * The Capacitor shell can stay open for days, so a 24-hour JWT silently expires
 * mid-session. Nothing re-ran `checkAuth` in that case and the UI kept showing a
 * signed-in shell while every API call answered `401 Unauthorized`. This hook
 * re-checks the stored token's `exp` on mount, every 30 seconds, and whenever the
 * app returns to the foreground, then drops the session so AppLayout bounces to
 * the sign-in page with the "session expired" notice.
 */
//#endregion

import { useEffect } from 'react'
import { useAuthStore } from '@/features/Auth'
import { isTokenExpired } from '../lib/session'

/** Foreground timers are throttled on Android; 30 s keeps the bounce timely. */
const SESSION_CHECK_INTERVAL_MS = 30_000

export function useSessionExpiry(): void {
  const token = useAuthStore((state) => state.token)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const expireSession = useAuthStore((state) => state.expireSession)

  useEffect(() => {
    if (!token || !isAuthenticated) return

    const check = () => {
      if (isTokenExpired(token)) expireSession()
    }

    check()
    const intervalId = setInterval(check, SESSION_CHECK_INTERVAL_MS)

    // Returning from background can skip several timer ticks — re-check at once.
    const onVisibilityChange = () => {
      if (!document.hidden) check()
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      clearInterval(intervalId)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [token, isAuthenticated, expireSession])
}
