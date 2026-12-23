//#region apps/web/src/features/Cap/CapStake/CapStakeModel.tsx
/**
 * CapStakeModel — Viewer for Cap_Stake family (Stake + Paid + Invest).
 *
 * Loads 3 day-bucketed lists:
 *   - Cap_Stake (profit allocations)
 *   - Cap_StakePaid (stake payments)
 *   - Cap_StakeInvest (invest / withdrawal)
 *
 * Each section has its own Table + Add New / Edit Form toggled by buttons.
 * Minimal but functional — mirrors ExpEmpModel toggle pattern.
 */
//#endregion

import { useCallback, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AibCardError } from '@/core/AibComponents/AibCard'
import {
  getCapStakeByDay,
  getCapStakeInvestByDay,
  getCapStakePaidByDay,
} from '@/features/Cap/Cap.api'
import type {
  CapStakeDetailDTO,
  CapStakeInvestDetailDTO,
  CapStakePaidDetailDTO,
} from '@/features/Cap/Cap.types'
import { CapStakeForm } from './CapStakeForm'
import { CapStakeInvestForm } from './CapStakeInvestForm'
import { CapStakeInvestTable } from './CapStakeInvestTable'
import { CapStakePaidForm } from './CapStakePaidForm'
import { CapStakePaidTable } from './CapStakePaidTable'
import { CapStakeTable } from './CapStakeTable'

// -- Props --------

interface CapStakeModelProps {
  idd: number
  onSaved: () => void
  onClose: () => void
}

// -- Component --------

export function CapStakeModel({ idd, onSaved, onClose }: CapStakeModelProps) {
  // Previous records
  const [stakes, setStakes] = useState<CapStakeDetailDTO[]>([])
  const [paidRows, setPaidRows] = useState<CapStakePaidDetailDTO[]>([])
  const [investRows, setInvestRows] = useState<CapStakeInvestDetailDTO[]>([])

  // UI state
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Form visibility + edit ids
  const [stakeFormOpen, setStakeFormOpen] = useState(false)
  const [stakeEditId, setStakeEditId] = useState<number | null>(null)

  const [paidFormOpen, setPaidFormOpen] = useState(false)
  const [paidEditId, setPaidEditId] = useState<number | null>(null)

  const [investFormOpen, setInvestFormOpen] = useState(false)
  const [investEditId, setInvestEditId] = useState<number | null>(null)

  // Active tab toggle: stake | paid | invest  (simple viewer: shows 3 tables; buttons toggle forms)
  const [activePanel, setActivePanel] = useState<'stake' | 'paid' | 'invest'>('stake')

  // -- Load previous records on mount --------
  const refreshExisting = useCallback(async () => {
    try {
      const [s, p, i] = await Promise.all([
        getCapStakeByDay(idd),
        getCapStakePaidByDay(idd),
        getCapStakeInvestByDay(idd),
      ])
      setStakes(s)
      setPaidRows(p)
      setInvestRows(i)
    } catch (err) {
      console.error('Failed to load previous stake records:', err)
      setError(err instanceof Error ? err.message : 'Failed to load previous stake records')
    }
  }, [idd])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    refreshExisting().finally(() => {
      if (!cancelled) setLoading(false)
    })
    return () => { cancelled = true }
  }, [refreshExisting])

  // -- Add New handlers --------
  const handleAddStake = () => { setStakeEditId(null); setStakeFormOpen(true) }
  const handleAddPaid = () => { setPaidEditId(null); setPaidFormOpen(true) }
  const handleAddInvest = () => { setInvestEditId(null); setInvestFormOpen(true) }

  // -- Edit handlers --------
  const handleEditStake = (rec: CapStakeDetailDTO) => { setStakeEditId(rec.idStake); setStakeFormOpen(true) }
  const handleEditPaid = (rec: CapStakePaidDetailDTO) => { setPaidEditId(rec.idStakePaid); setPaidFormOpen(true) }
  const handleEditInvest = (rec: CapStakeInvestDetailDTO) => { setInvestEditId(rec.idStakeInvest); setInvestFormOpen(true) }

  // -- After save: refresh tables + notify parent --------
  const handleStakeSaved = useCallback(() => { onSaved(); refreshExisting() }, [onSaved, refreshExisting])
  const handlePaidSaved = useCallback(() => { onSaved(); refreshExisting() }, [onSaved, refreshExisting])
  const handleInvestSaved = useCallback(() => { onSaved(); refreshExisting() }, [onSaved, refreshExisting])

  return (
    <div className="mt-1 mb-1 space-y-0 border-t pt-0">
      {/* AibCard for  Error */}
      {error && <AibCardError error={error} />}

      {/* Header: tabs Stake / Paid / Invest */}
      <div className="relative flex items-center h-8 bg-orange-500/15 px-0 gap-1">
        {/* Button for  Stake */}
        <Button
          variant={activePanel === 'stake' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setActivePanel('stake')}
          title="Stake profits (Alt+K)"
        >
          Stake
        </Button>
        {/* Button for  Paid */}
        <Button
          variant={activePanel === 'paid' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setActivePanel('paid')}
          title="Stake Paid"
        >
          Paid
        </Button>
        {/* Button for  Invest */}
        <Button
          variant={activePanel === 'invest' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setActivePanel('invest')}
          title="Stake Invest"
        >
          Invest
        </Button>
        <span className="absolute left-1/2 -translate-x-1/2 text-sm font-semibold hidden sm:inline">
          Capital Stake
        </span>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-6">
          <div className="w-6 h-6 animate-spin border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : (
        <>
          {/* CapStake panel */}
          {activePanel === 'stake' && (
            <div className="space-y-1">
              <div className="flex items-center h-7 bg-sky-500/10 px-0">
                {/* Button for  Add New Stake */}
                <Button variant="outline" size="sm" onClick={handleAddStake} title="Add a new stake profit allocation">
                  <Plus className="w-3 h-3 mr-1" /> Add New
                </Button>
                <span className="ml-3 text-xs font-semibold">Stake — Investor / Partner / Owner</span>
              </div>
              {/* CapStakeTable for  Previous Records */}
              <div className="mt-0 p-0">
                <CapStakeTable records={stakes} activeId={stakeEditId} onSelect={handleEditStake} />
              </div>
              {stakeFormOpen && (
                /* CapStakeForm for  Add New / Edit */
                <CapStakeForm
                  key={stakeEditId ?? 'new-stake'}
                  idd={idd}
                  initialStakeId={stakeEditId}
                  onSaved={handleStakeSaved}
                  onClose={() => { setStakeFormOpen(false); setStakeEditId(null) }}
                />
              )}
            </div>
          )}

          {/* CapStakePaid panel */}
          {activePanel === 'paid' && (
            <div className="space-y-1">
              <div className="flex items-center h-7 bg-violet-500/10 px-0">
                {/* Button for  Add New Paid */}
                <Button variant="outline" size="sm" onClick={handleAddPaid} title="Add a new stake payment">
                  <Plus className="w-3 h-3 mr-1" /> Add New
                </Button>
                <span className="ml-3 text-xs font-semibold">Stake Paid</span>
              </div>
              {/* CapStakePaidTable for  Previous Records */}
              <div className="mt-0 p-0">
                <CapStakePaidTable records={paidRows} activeId={paidEditId} onSelect={handleEditPaid} />
              </div>
              {paidFormOpen && (
                /* CapStakePaidForm for  Add New / Edit */
                <CapStakePaidForm
                  key={paidEditId ?? 'new-paid'}
                  idd={idd}
                  initialStakePaidId={paidEditId}
                  onSaved={handlePaidSaved}
                  onClose={() => { setPaidFormOpen(false); setPaidEditId(null) }}
                />
              )}
            </div>
          )}

          {/* CapStakeInvest panel */}
          {activePanel === 'invest' && (
            <div className="space-y-1">
              <div className="flex items-center h-7 bg-emerald-500/10 px-0">
                {/* Button for  Add New Invest */}
                <Button variant="outline" size="sm" onClick={handleAddInvest} title="Add a new stake invest">
                  <Plus className="w-3 h-3 mr-1" /> Add New
                </Button>
                <span className="ml-3 text-xs font-semibold">Stake Invest — Deposit / Withdrawal</span>
              </div>
              {/* CapStakeInvestTable for  Previous Records */}
              <div className="mt-0 p-0">
                <CapStakeInvestTable records={investRows} activeId={investEditId} onSelect={handleEditInvest} />
              </div>
              {investFormOpen && (
                /* CapStakeInvestForm for  Add New / Edit */
                <CapStakeInvestForm
                  key={investEditId ?? 'new-invest'}
                  idd={idd}
                  initialStakeInvestId={investEditId}
                  onSaved={handleInvestSaved}
                  onClose={() => { setInvestFormOpen(false); setInvestEditId(null) }}
                />
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
