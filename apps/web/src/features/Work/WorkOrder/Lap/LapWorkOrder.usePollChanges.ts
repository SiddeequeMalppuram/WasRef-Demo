//#region web/src/features/Work/WorkOrder/Lap/LapWorkOrder.usePollChanges.ts
/**
 * Hook to poll for recently changed work orders via the changed-since endpoint.
 *
 * This enables "data update instantly from triggers" — when database triggers
 * update Work_Work aggregates, the UpdatedAt column is set. Polling this
 * endpoint returns only the IDs of changed work orders, so we can refresh
 * just those rows instead of reloading everything.
 *
 * Sections:
 *   Imports                 → React hooks + Work.api poll endpoints
 *   Types                   → UseLapWorkOrderPollChangesOptions
 *   useLapWorkOrderPollChanges → cursors, poll callback, interval effect, manual controls
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useEffect, useRef, useCallback } from 'react'
import { getChangedSinceActive, getActiveWorkWork } from '../../Work.api'
import type { WorkWorkActiveDTO } from '../../Work.types'

// -------------------------------------------------------------------------------
// -- Types ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface UseLapWorkOrderPollChangesOptions {
  /** Polling interval in ms (default: 10000 = 10s) */
  intervalMs?: number
  /** Callback when changed work orders are detected */
  onChangesDetected?: (changedOrders: WorkWorkActiveDTO[]) => void
  /** Whether polling is active */
  enabled?: boolean
}

// -------------------------------------------------------------------------------
// -- useLapWorkOrderPollChanges -------------------------------------------------
// -------------------------------------------------------------------------------

export function useLapWorkOrderPollChanges({
  intervalMs = 10000,
  onChangesDetected,
  enabled = true,
}: UseLapWorkOrderPollChangesOptions) {
  // -----------------------------------------------------------------------------
  // -- State: poll cursor (seconds) + interval handle ---------------------------
  // -----------------------------------------------------------------------------

  const lastPollRef = useRef<number>(Math.floor(Date.now() / 1000))
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // -----------------------------------------------------------------------------
  // -- Callback: poll changed-since, then hydrate each changed order ------------
  // -----------------------------------------------------------------------------

  const poll = useCallback(async () => {
    try {
      const since = lastPollRef.current
      const result = await getChangedSinceActive(since)

      if (result.changedIds.length > 0) {
        // Fetch the full work order data for each changed ID
        const changedOrders: WorkWorkActiveDTO[] = []
        for (const id of result.changedIds) {
          const order = await getActiveWorkWork(id)
          if (order) {
            changedOrders.push(order)
          }
        }

        // Update the last poll timestamp to the current time
        lastPollRef.current = Math.floor(Date.now() / 1000)

        if (changedOrders.length > 0 && onChangesDetected) {
          onChangesDetected(changedOrders)
        }
      } else {
        // No changes, just update the timestamp
        lastPollRef.current = Math.floor(Date.now() / 1000)
      }
    } catch {
      // Silently fail — polling should be resilient
    }
  }, [onChangesDetected])

  // -----------------------------------------------------------------------------
  // -- Effect: interval setup, cleanup on unmount / disable ---------------------
  // -----------------------------------------------------------------------------

  useEffect(() => {
    if (!enabled) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
      return
    }

    // Initial poll after a short delay (don't hammer immediately on mount)
    const initialTimeout = setTimeout(() => poll(), intervalMs)

    // Set up polling interval
    intervalRef.current = setInterval(poll, intervalMs)

    return () => {
      clearTimeout(initialTimeout)
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [poll, intervalMs, enabled])

  // -----------------------------------------------------------------------------
  // -- Handlers: manual poll + cursor reset -------------------------------------
  // -----------------------------------------------------------------------------

  /** Manually trigger a poll */
  const pollNow = useCallback(() => {
    poll()
  }, [poll])

  /** Reset the last poll timestamp (useful after a manual refresh) */
  const resetLastPoll = useCallback(() => {
    lastPollRef.current = Math.floor(Date.now() / 1000)
  }, [])

  return { pollNow, resetLastPoll }
}
