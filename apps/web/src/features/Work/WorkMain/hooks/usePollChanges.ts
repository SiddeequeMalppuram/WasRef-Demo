/**
 * Hook to poll for recently changed work orders via the changed-since endpoint.
 * 
 * This enables "data update instantly from triggers" — when database triggers
 * update Work_Work aggregates, the UpdatedAt column is set. Polling this
 * endpoint returns only the IDs of changed work orders, so we can refresh
 * just those rows instead of reloading everything.
 */

import { useEffect, useRef, useCallback } from 'react'
import { getChangedSince, getWorkWork } from '../../Work.api'
import type { WorkWorkDTO } from '../../Work.types'

interface UsePollChangesOptions {
  /** Polling interval in ms (default: 10000 = 10s) */
  intervalMs?: number
  /** Callback when changed work orders are detected */
  onChangesDetected?: (changedOrders: WorkWorkDTO[]) => void
  /** Whether polling is active */
  enabled?: boolean
}

export function usePollChanges({
  intervalMs = 10000,
  onChangesDetected,
  enabled = true,
}: UsePollChangesOptions) {
  const lastPollRef = useRef<number>(Math.floor(Date.now() / 1000))
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const poll = useCallback(async () => {
    try {
      const since = lastPollRef.current
      const result = await getChangedSince(since)

      if (result.changedIds.length > 0) {
        const changedOrders: WorkWorkDTO[] = []
        for (const id of result.changedIds) {
          const order = await getWorkWork(id)
          if (order) {
            changedOrders.push(order)
          }
        }

        lastPollRef.current = Math.floor(Date.now() / 1000)

        if (changedOrders.length > 0 && onChangesDetected) {
          onChangesDetected(changedOrders)
        }
      } else {
        lastPollRef.current = Math.floor(Date.now() / 1000)
      }
    } catch {
      // Silently fail — polling should be resilient
    }
  }, [onChangesDetected])

  useEffect(() => {
    if (!enabled) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
      return
    }

    const initialTimeout = setTimeout(() => poll(), intervalMs)

    intervalRef.current = setInterval(poll, intervalMs)

    return () => {
      clearTimeout(initialTimeout)
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [poll, intervalMs, enabled])

  const pollNow = useCallback(() => {
    poll()
  }, [poll])

  const resetLastPoll = useCallback(() => {
    lastPollRef.current = Math.floor(Date.now() / 1000)
  }, [])

  return { pollNow, resetLastPoll }
}
