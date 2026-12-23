//#region web/src/features/Com/Customer/Tab/TabCustomerGoogle/TabCustomerDuplicatesSheet.tsx
/**
 * Find & merge duplicate customers.
 *
 * Opened from the Contacts sheet header. Lists the groups returned by
 * `GET /api/com-customers/duplicates` (same phone, or same name + city), lets the
 * staff member pick which row to keep, edit any member in the normal customer
 * sheet, and merge the rest into the keeper (`POST /api/com-customers/merge`
 * moves every reference — work orders, sales, bulk sales, capital, quotations,
 * contact persons — then deletes the duplicate).
 */
//#endregion

import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, GitMerge, Loader2, Pencil, RefreshCw, X } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { AibTooltip } from '@/core/AibComponents/AibTooltip'
import { formatPhone } from '@/lib/format'
import {
  getComCustomer,
  getDuplicateCustomerGroups,
  mergeCustomers,
} from '../../Customer.api'
import type { ComCustomerDTO, DuplicateCustomerGroup, DuplicateCustomerMember } from '../../Customer.types'
import { TabCustomerSheet } from '../TabCustomerSheet/TabCustomerSheet'

interface TabCustomerDuplicatesSheetProps {
  isOpen: boolean
  onClose: () => void
  /** Called after a successful merge so the caller can reload its customer list. */
  onMerged?: () => void
}

export function TabCustomerDuplicatesSheet({ isOpen, onClose, onMerged }: TabCustomerDuplicatesSheetProps) {
  const [groups, setGroups] = useState<DuplicateCustomerGroup[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [keepByGroup, setKeepByGroup] = useState<Record<string, number>>({})
  const [mergingKey, setMergingKey] = useState<string | null>(null)
  const [editing, setEditing] = useState<ComCustomerDTO | null>(null)
  const [editLoadingId, setEditLoadingId] = useState<number | null>(null)

  // -- Load ------------------------------------------------------------------

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const found = await getDuplicateCustomerGroups()
      setGroups(found)
      setKeepByGroup(
        Object.fromEntries(found.map((group) => [group.key, group.suggestKeepId])),
      )
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load duplicates')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (isOpen) void load()
  }, [isOpen, load])

  // -- Actions ---------------------------------------------------------------

  const merge = async (group: DuplicateCustomerGroup) => {
    const keepId = keepByGroup[group.key] ?? group.suggestKeepId
    const mergeIds = group.members
      .map((member) => member.idCustomer)
      .filter((id) => id !== keepId)
    if (mergeIds.length === 0) return

    setMergingKey(group.key)
    setError(null)
    try {
      await mergeCustomers(keepId, mergeIds)
      onMerged?.()
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not merge these customers')
    } finally {
      setMergingKey(null)
    }
  }

  const edit = async (member: DuplicateCustomerMember) => {
    setEditLoadingId(member.idCustomer)
    setError(null)
    try {
      const customer = await getComCustomer(member.idCustomer)
      setEditing(customer)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not open that customer')
    } finally {
      setEditLoadingId(null)
    }
  }

  const phoneLine = (member: DuplicateCustomerMember) =>
    [member.phone1, member.phone2]
      .filter((phone): phone is string => Boolean(phone && phone.trim()))
      .map((phone) => formatPhone(phone))
      .join('  ·  ')

  // -- Render ----------------------------------------------------------------

  return (
    <>
      <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
        {/* Sheet for  Duplicate customers */}
        <SheetContent
          side="bottom"
          className="top-0 flex h-[100dvh] max-h-none w-full flex-col gap-0 rounded-none border-0 p-0 [&>button]:hidden"
        >
          {/* Card for  Duplicates header */}
          <SheetHeader className="shrink-0 px-4 py-2">
            <div className="flex min-h-9 items-center justify-between gap-2">
              <SheetTitle className="min-w-0 flex-1 truncate text-left text-base">
                Duplicate customers
              </SheetTitle>
              <div className="flex shrink-0 items-center gap-1">
                {/* Tooltip for Rescan duplicates */}
                <AibTooltip align="end" label="Scan again">
                  {/* Button for Rescan duplicates */}
                  <button
                    type="button"
                    onClick={() => void load()}
                    disabled={loading}
                    aria-label="Scan again"
                    className="flex min-h-9 min-w-9 items-center justify-center rounded-md border border-amber-200 bg-amber-50 text-amber-700 active:bg-amber-100 disabled:opacity-50"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                  </button>
                </AibTooltip>
                {/* Tooltip for Close duplicates */}
                <AibTooltip align="end" label="Close">
                  {/* Button for Close duplicates */}
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close duplicates"
                    className="flex min-h-9 min-w-9 items-center justify-center rounded-md border bg-white text-gray-600 active:bg-gray-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </AibTooltip>
              </div>
            </div>
          </SheetHeader>

          {/* Card for  Duplicates body */}
          <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-6">
            {/* AibCard for  Error */}
            {error && (
              <div className="mb-3 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {/* Card for  Empty state */}
            {!loading && groups.length === 0 && !error && (
              <p className="px-1 py-6 text-center text-sm text-slate-600">
                No duplicates found. Customers are matched on phone number (any format) and on the same name + city.
              </p>
            )}

            {groups.map((group) => {
              const keepId = keepByGroup[group.key] ?? group.suggestKeepId
              const busy = mergingKey === group.key
              return (
                <section key={group.key} className="mb-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                  {/* Label for  Duplicate group reason */}
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-800">
                      {group.reason}
                    </span>
                    <span className="text-xs text-slate-500">{group.members.length} records</span>
                  </div>

                  <div className="space-y-2">
                    {group.members.map((member) => {
                      const isKeeper = member.idCustomer === keepId
                      return (
                        <div
                          key={member.idCustomer}
                          className={`rounded-lg border p-2 ${isKeeper ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200 bg-white'}`}
                        >
                          <div className="flex items-start gap-2">
                            {/* Button for Keep this customer */}
                            <button
                              type="button"
                              onClick={() => setKeepByGroup((current) => ({ ...current, [group.key]: member.idCustomer }))}
                              aria-pressed={isKeeper}
                              aria-label={`Keep #${member.idCustomer}`}
                              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${isKeeper ? 'border-emerald-600 bg-emerald-600' : 'border-slate-300 bg-white'}`}
                            >
                              {isKeeper && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                            </button>

                            <div className="min-w-0 flex-1">
                              <div className="truncate text-sm font-semibold text-slate-900">
                                {member.name} <span className="font-normal text-slate-500">#{member.idCustomer}</span>
                              </div>
                              <div className="truncate text-xs text-slate-600">{phoneLine(member) || 'No phone'}</div>
                              <div className="truncate text-xs text-slate-500">
                                {member.city || 'No city'}
                                {' · '}
                                {member.workOrders} order{member.workOrders === 1 ? '' : 's'}
                                {member.hasGoogle ? ' · Google' : ''}
                                {isKeeper ? ' · keep this' : ''}
                              </div>
                            </div>

                            {/* Tooltip for Edit this customer */}
                            <AibTooltip align="end" label="Edit">
                              {/* Button for Edit this customer */}
                              <button
                                type="button"
                                onClick={() => void edit(member)}
                                aria-label={`Edit #${member.idCustomer}`}
                                className="flex min-h-8 min-w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 active:bg-slate-100"
                              >
                                {editLoadingId === member.idCustomer
                                  ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  : <Pencil className="h-3.5 w-3.5" />}
                              </button>
                            </AibTooltip>
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  {/* Button for Merge group into keeper */}
                  <button
                    type="button"
                    onClick={() => void merge(group)}
                    disabled={busy || mergingKey !== null}
                    className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white active:bg-slate-800 disabled:opacity-60"
                  >
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <GitMerge className="h-4 w-4" />}
                    {busy ? 'Merging…' : `Merge ${group.members.length - 1} into #${keepId}`}
                  </button>
                </section>
              )
            })}

            <p className="px-1 pt-1 text-center text-xs text-slate-500">
              Merging moves work orders, sales, bulk sales, capital, quotations and contact persons onto the kept
              customer, then deletes the duplicates.
            </p>
          </div>
        </SheetContent>
      </Sheet>

      {/* Sheet for Edit customer (opened from a duplicate row) */}
      <TabCustomerSheet
        isOpen={editing !== null}
        onClose={() => setEditing(null)}
        customer={editing}
        onUpdated={() => { setEditing(null); void load() }}
        onDeleted={() => { setEditing(null); void load(); onMerged?.() }}
      />
    </>
  )
}
