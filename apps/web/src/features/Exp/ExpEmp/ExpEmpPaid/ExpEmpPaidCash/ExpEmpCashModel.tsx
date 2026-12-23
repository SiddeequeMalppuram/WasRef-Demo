//#region apps/web/src/features/Exp/ExpEmp/ExpEmpPaid/ExpEmpPaidCash/ExpEmpCashModel.tsx
/**
 * ExpEmpCashModel — Read-only viewer for the Exp_EmpCash append-only event log.
 *
 * Shows the ExpEmpCashTable of cash delta records for the working IDD.
 * No Add New / Edit — the log is written only by Exp_EmpPaid triggers.
 */
//#endregion

import { useCallback, useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AibCardError } from '@/core/AibComponents/AibCard'
import { getExpEmpCashByDay, getExpEmpCashByPaidId } from '../../../Exp.api'
import type { ExpEmpCashDetailDTO } from '../../../Exp.types'
import { ExpEmpCashTable } from './ExpEmpCashTable'

// -- Props --------

interface ExpEmpCashModelProps {
  idd?: number
  idEmpPaid?: number | null
}

// -- Component --------

export function ExpEmpCashModel({ idd, idEmpPaid }: ExpEmpCashModelProps) {
  // Previous records for the selected day / paid record
  const [existing, setExisting] = useState<ExpEmpCashDetailDTO[]>([])

  // UI state
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // -- Load previous records on mount --------
  const refreshExisting = useCallback(async () => {
    try {
      const data =
        idEmpPaid != null
          ? await getExpEmpCashByPaidId(idEmpPaid)
          : idd != null
            ? await getExpEmpCashByDay(idd)
            : []
      setExisting(data)
    } catch (err) {
      console.error('Failed to load cash records:', err)
      setError(err instanceof Error ? err.message : 'Failed to load cash records')
    }
  }, [idd, idEmpPaid])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    refreshExisting().finally(() => {
      if (!cancelled) setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [refreshExisting])

  // -- Refresh handler --------
  const handleRefresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      await refreshExisting()
    } finally {
      setLoading(false)
    }
  }, [refreshExisting])

  return (
    <div className="mt-1 mb-1 space-y-0 border rounded-md p-2 bg-muted/20">
      {/* AibCard for  Error */}
      {error && <AibCardError error={error} />}

      {/* Header: Cash (centered) + Refresh (right) */}
      <div className="relative flex items-center h-8">
        <span className="absolute left-1/2 -translate-x-1/2 text-sm font-semibold">
          Cash
        </span>
        <div className="absolute right-0 flex items-center gap-1">
          {/* Button for  Refresh */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={loading}
            title="Refresh cash records"
          >
            <RefreshCw className={`w-3 h-3 mr-1 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </Button>
        </div>
      </div>
      {loading ? (
        <div className="flex items-center justify-center py-6">
          <div className="w-6 h-6 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : (
        <>
          {/* ExpEmpCashTable for  Previous Records */}
          <ExpEmpCashTable records={existing} />
        </>
      )}
    </div>
  )
}
