//#region apps/web/src/features/Exp/TabExp/TabExpDaily/TabExpDailyFormSub.tsx
/**
 * TabExpDailyFormSub — the Sub Items region of TabExpDailyForm (Tab shell).
 *
 * Shows the "Save the master to enable sub items." hint until the master is saved,
 * then the Sub Items card.
 *
 * Hierarchy:
 *   Sub Items region
 *     ├─ Save master hint → "Save the master to enable sub items." (savedId === null)
 *     └─ Sub Items card (merged with the master card above — no gap)
 *          ├─ Empty hint        → "No sub items yet."
 *          ├─ Sub item row      → Description + Rate + Qty + Amount + chevron (tap → fold/unfold)
 *          │    └─ Sub item form (folded open between the rows under the tapped row)
 *          │         Description | Rate | Qty | Amount; a small transparent X icon is pinned
 *          │         at the card's top-right (both edit and new modes)
 *          ├─ Total row         → Total · count + sum of every sub item amount (amountSub + vAmountSub)
 *          ├─ New Sub Item form → blank form under the list (when adding)
 *          └─ Add Sub Item      → always visible; opens the blank new sub form
 *
 * All rows start folded; tapping a row unfolds its form beneath it and folds the
 * previously open row (single open at a time). Both modes auto-save:
 *   - existing row: any edited field PATCHes after 450ms (silent, serialized, signature-gated)
 *   - new row: once Description + a rate/amount value are present, POSTs after 450ms and swaps
 *     in a fresh blank row for continuous entry (Enter saves immediately)
 * Pending edits/creates flush on X, row switch, Add Sub Item and unmount (sheet close).
 * No Save/Cancel buttons and no delete actions (desktop-only).
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronRight, Plus, X } from 'lucide-react'
import { formatDecimal } from '@/core/lib/Aib.utils'
import { createExpDailySub, updateExpDailySub } from '../../Exp.api'
import type { ExpDailySubDetailDTO, ExpLookup } from '../../Exp.types'
import { TabField, TabNumberInput, TabSelect } from '../shared/TabExpField'
import {
  blankDailySub,
  recalcDailySub,
  recalcDailySubAmount,
  round2,
  type DailySubForm,
} from '../shared/utils'

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface TabExpDailyFormSubProps {
  /** Saved master id — null shows the "Save the master to enable sub items." hint. */
  savedId: number | null
  /** Sub items of the saved master (from getExpDailySubs). */
  subs: ExpDailySubDetailDTO[]
  /** Master IDDate (YYYYMMDD) — inherited by every sub item through the IDDaily foreign key. */
  defaultIdd: number
  /** Master VAT% — default VAT% for a new sub row. */
  defaultVat: number
  /** Sub-description lookup rows (idDescriptionSub → descriptionSub). */
  descriptions: ExpLookup[]
  /** Reload the master detail (subs + trigger-maintained amounts) and notify the panel. */
  onChanged: () => Promise<void>
  /** Surface or clear a save/validation message in the form's error banner. */
  onError: (message: string | null) => void
  /** Incremented by the parent when a master is created — opens the blank new-sub form. */
  autoOpenSubTick?: number
}

// -------------------------------------------------------------------------------
// -- Helpers: sub payload + signature (shared by manual save + auto-save) -------
// -------------------------------------------------------------------------------

/** Default 2-decimal money formats for every numeric payload field. */
const buildSubPayload = (form: DailySubForm) => ({
  idDescriptionSub: form.idDescriptionSub,
  qty: round2(form.qty),
  rate: round2(form.rate),
  amountSub: round2(form.amountSub),
  vatSub: round2(form.vatSub),
  vAmountSub: round2(form.vAmountSub),
})

const subSignature = (form: DailySubForm): string => JSON.stringify(buildSubPayload(form))

/** A new sub row is worth creating once it has a Description AND a real rate/amount value. */
const hasSubValue = (form: DailySubForm): boolean =>
  round2(form.amountSub) !== 0 || round2(form.rate) !== 0

const canAutoCreate = (form: DailySubForm): boolean =>
  form.idDescriptionSub > 0 && hasSubValue(form)

// -------------------------------------------------------------------------------
// -- TabExpDailyFormSub ---------------------------------------------------------
// -------------------------------------------------------------------------------

export function TabExpDailyFormSub({
  savedId,
  subs,
  defaultVat,
  descriptions,
  onChanged,
  onError,
  autoOpenSubTick = 0,
}: TabExpDailyFormSubProps) {
  // -----------------------------------------------------------------------------
  // -- State ---------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const [subSaving, setSubSaving] = useState(false)
  const [subForm, setSubForm] = useState<DailySubForm | null>(null)
  const [editingSubId, setEditingSubId] = useState<number | null>(null)
  const descWrapRef = useRef<HTMLDivElement>(null)

  // Auto-save refs (existing sub rows persist themselves, like the master sheet; new rows auto-create)
  const lastSavedSubSigRef = useRef<string>('')
  const lastCreatedSigRef = useRef<string>('')
  const subInFlightRef = useRef(false)
  const queuedSubRef = useRef<{ id: number; form: DailySubForm } | null>(null)
  const subFormRef = useRef<DailySubForm | null>(subForm)
  const editingSubIdRef = useRef<number | null>(editingSubId)
  subFormRef.current = subForm
  editingSubIdRef.current = editingSubId

  // After Save Master creates a master, open the blank new-sub form automatically and focus Description
  useEffect(() => {
    if (autoOpenSubTick === 0 || savedId === null) return
    setEditingSubId(null)
    lastSavedSubSigRef.current = ''
    lastCreatedSigRef.current = ''
    setSubForm(blankDailySub(defaultVat))
    const timer = setTimeout(() => {
      descWrapRef.current?.querySelector('select')?.focus()
    }, 80)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOpenSubTick, savedId])

  // -----------------------------------------------------------------------------
  // -- Handlers: auto-save an existing sub row (debounced, serialized) -----------
  // -----------------------------------------------------------------------------

  // PATCH an existing sub row when its payload differs from what was last saved.
  // Serialized: a change typed while a PATCH is in flight queues one follow-up save.
  const persistExistingSub = useCallback(
    async function persist(id: number, form: DailySubForm): Promise<boolean> {
      if (!form.idDescriptionSub) return true
      const sig = subSignature(form)
      if (subInFlightRef.current) {
        queuedSubRef.current = { id, form }
        return true
      }
      if (editingSubIdRef.current === id && sig === lastSavedSubSigRef.current) return true
      subInFlightRef.current = true
      setSubSaving(true)
      let ok = true
      try {
        await updateExpDailySub(id, buildSubPayload(form))
        if (editingSubIdRef.current === id) lastSavedSubSigRef.current = sig
        onError(null)
        await onChanged()
      } catch (err) {
        ok = false
        onError(err instanceof Error ? err.message : 'Failed to save sub item')
      } finally {
        subInFlightRef.current = false
        setSubSaving(false)
        const queued = queuedSubRef.current
        queuedSubRef.current = null
        if (queued) void persist(queued.id, queued.form)
      }
      return ok
    },
    [onChanged, onError],
  )

  // Any editable change on an open EXISTING row schedules a silent PATCH (450ms debounce)
  useEffect(() => {
    if (savedId === null || editingSubId === null || !subForm) return
    if (!subForm.idDescriptionSub) return
    if (subSignature(subForm) === lastSavedSubSigRef.current) return
    const timer = window.setTimeout(() => {
      void persistExistingSub(editingSubId, subForm)
    }, 450)
    return () => window.clearTimeout(timer)
  }, [savedId, editingSubId, subForm, persistExistingSub])

  // POST a new sub row once the blank form has a Description plus a rate/amount (450ms debounce,
  // silent). On success the form swaps to a fresh blank row for continuous entry.
  const createNewSub = useCallback(
    async function create(form: DailySubForm): Promise<boolean> {
      if (savedId === null || !canAutoCreate(form)) return true
      if (subInFlightRef.current) return false
      const sig = subSignature(form)
      if (sig === lastCreatedSigRef.current) return true
      lastCreatedSigRef.current = sig
      subInFlightRef.current = true
      setSubSaving(true)
      try {
        await createExpDailySub({ idDaily: savedId, ...buildSubPayload(form) })
        onError(null)
        await onChanged()
        // Continuous entry: replace the just-saved values with a fresh blank row
        setSubForm((prev) => (prev && subSignature(prev) === sig ? blankDailySub(defaultVat) : prev))
        setTimeout(() => {
          descWrapRef.current?.querySelector('select')?.focus()
        }, 80)
        return true
      } catch (err) {
        lastCreatedSigRef.current = ''
        onError(err instanceof Error ? err.message : 'Failed to save sub item')
        return false
      } finally {
        subInFlightRef.current = false
        setSubSaving(false)
      }
    },
    [savedId, defaultVat, onChanged, onError],
  )

  // Any editable change on an open NEW row schedules a silent create (450ms debounce)
  useEffect(() => {
    if (savedId === null || editingSubId !== null || !subForm) return
    if (!canAutoCreate(subForm)) return
    if (subSignature(subForm) === lastCreatedSigRef.current) return
    const timer = window.setTimeout(() => {
      void createNewSub(subForm)
    }, 450)
    return () => window.clearTimeout(timer)
  }, [savedId, editingSubId, subForm, createNewSub])

  // Flush a pending edit/create immediately (X / switching rows / closing the sheet)
  const flushPendingForm = async () => {
    const id = editingSubIdRef.current
    const form = subFormRef.current
    if (!form) return
    if (id !== null) await persistExistingSub(id, form)
    else if (canAutoCreate(form)) await createNewSub(form)
  }

  const flushRef = useRef(flushPendingForm)
  flushRef.current = flushPendingForm

  // Flush on unmount (sheet close) so a just-typed edit is not lost
  useEffect(() => {
    return () => {
      void flushRef.current()
    }
  }, [])

  // -----------------------------------------------------------------------------
  // -- Handlers: start add / edit / toggle row / save sub item -------------------
  // -----------------------------------------------------------------------------

  const handleStartAddSub = () => {
    void flushPendingForm()
    setEditingSubId(null)
    lastSavedSubSigRef.current = ''
    lastCreatedSigRef.current = ''
    setSubForm(blankDailySub(defaultVat))
  }

  const handleStartEditSub = (sub: ExpDailySubDetailDTO) => {
    const next: DailySubForm = {
      idDescriptionSub: sub.idDescriptionSub,
      qty: sub.qty,
      rate: sub.rate,
      amountSub: sub.amountSub,
      vatSub: sub.vatSub,
      vAmountSub: sub.vAmountSub,
    }
    lastSavedSubSigRef.current = subSignature(next)
    setEditingSubId(sub.idDailySub)
    setSubForm(next)
  }

  // Fold/unfold a row: tapping the open row closes it; tapping another row moves the form under it
  const handleToggleEditSub = (sub: ExpDailySubDetailDTO) => {
    if (editingSubId === sub.idDailySub) {
      void flushPendingForm()
      setSubForm(null)
      setEditingSubId(null)
      return
    }
    void flushPendingForm()
    handleStartEditSub(sub)
  }

  // Fold the form: existing rows flush their pending auto-save, new rows flush a valid auto-create
  const handleCancelSub = () => {
    void flushPendingForm()
    setSubForm(null)
    setEditingSubId(null)
  }

  // Enter / IME Done inside the inline sub form saves the row (the keyboard can hide the buttons on Tab)
  const handleFormKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Enter') return
    const target = e.target as HTMLElement
    if (target.tagName === 'BUTTON' || target.tagName === 'TEXTAREA') return
    e.preventDefault()
    void handleSaveSub()
  }

  const handleSaveSub = async () => {
    if (!subForm || savedId === null) return
    if (!subForm.idDescriptionSub) {
      onError('Description is required')
      return
    }
    // Existing row — edits auto-save; Enter just flushes and folds it
    if (editingSubId !== null) {
      const ok = await persistExistingSub(editingSubId, subForm)
      if (ok) {
        setSubForm(null)
        setEditingSubId(null)
      }
      return
    }
    // New row — same auto-create path (Enter skips the 450ms debounce and keeps the blank form open)
    await createNewSub(subForm)
  }

  // -----------------------------------------------------------------------------
  // -- Render --------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  // Master not saved yet — sub items stay locked
  if (savedId === null) {
    return (
      /* Card for  Save master hint */
      <div className="text-center text-xs text-cyan-100">Save the master to enable sub items.</div>
    )
  }

  // -----------------------------------------------------------------------------
  // -- Derived: inline sub form (shared by row edit + new sub) -------------------
  // -----------------------------------------------------------------------------

  // Shared inline sub form (rendered under the tapped row or under the list for a new sub)
  const subsTotal = subs.reduce((sum, sub) => sum + sub.amountSub + sub.vAmountSub, 0)

  const renderSubForm = () =>
    subForm ? (
      /* Card for  Sub item form */
      <div
        className="relative rounded-xl border border-sky-300 bg-sky-100 p-1 shadow-sm space-y-1"
        onKeyDown={handleFormKeyDown}
      >
        {/* Button for  Close sub form (small transparent X pinned top-right; both modes auto-save) */}
        <button
          type="button"
          onClick={handleCancelSub}
          aria-label="Close sub item"
          disabled={subSaving && editingSubId === null}
          className="absolute right-0.5 top-0.5 z-10 inline-flex h-5 w-5 items-center justify-center rounded bg-transparent text-gray-600 active:bg-gray-300/50 transition-colors disabled:opacity-50"
        >
          <X className="h-3 w-3" />
        </button>

        {/* Card for  Sub item form line: Description | Rate | Qty | Amount (full width; close X overlays top-right) */}
        <div
          className="grid gap-1 items-end"
          style={{ gridTemplateColumns: '1.8fr 1fr 0.7fr 1.2fr' }}
        >
          {/* Card for  Description field */}
          <TabField label="Description" required>
            {/* Select for  Description */}
            <div ref={descWrapRef} className="w-full">
              <TabSelect
                value={subForm.idDescriptionSub}
                onChange={(v) =>
                  setSubForm((prev) => (prev ? { ...prev, idDescriptionSub: Number(v) } : prev))
                }
                options={descriptions.map((d) => ({
                  value: d.idDescriptionSub ?? 0,
                  label: d.descriptionSub ?? `#${d.idDescriptionSub}`,
                }))}
                allowEmpty
                placeholder="Select description"
                className="px-0.5"
              />
            </div>
          </TabField>
          {/* Card for  Rate field */}
          <TabField label="Rate">
            {/* Input for  Rate */}
            <TabNumberInput
              value={subForm.rate}
              onChange={(v) =>
                setSubForm((prev) => (prev ? recalcDailySub({ ...prev, rate: v }) : prev))
              }
              className="px-0.5"
            />
          </TabField>
          {/* Card for  Qty field */}
          <TabField label="Qty">
            {/* Input for  Qty */}
            <TabNumberInput
              value={subForm.qty}
              onChange={(v) =>
                setSubForm((prev) => (prev ? recalcDailySub({ ...prev, qty: v }) : prev))
              }
              className="px-0.5"
            />
          </TabField>
          {/* Card for  Amount field */}
          <TabField label="Amount">
            {/* Input for  Amount */}
            <TabNumberInput
              value={subForm.amountSub}
              onChange={(v) =>
                setSubForm((prev) => (prev ? recalcDailySubAmount(prev, v) : prev))
              }
              className="px-0.5"
            />
          </TabField>
        </div>
      </div>
    ) : null

  return (
    /* Card for  Sub Items (merged with the master card above — no gap) */
    <div className="-mt-2 space-y-1 rounded-b-lg border border-t-0 border-gray-200 bg-sky-300 px-1 pb-1 pt-0.5">
      {/* ======================================================================== */}
      {/* Empty — "No sub items yet." hint                                         */}
      {/* ======================================================================== */}
      {subs.length === 0 && !subForm ? (
        /* Card for  Empty sub items */
        <div className="text-center py-6 text-sm text-gray-500">No sub items yet.</div>
      ) : null}

      {/* ======================================================================== */}
      {/* List — TOTAL bar + folded rows; tapping a row unfolds its form below     */}
      {/* ======================================================================== */}
      {subs.length > 0 ? (
        /* Card for  Sub items list (rounded, bordered like the budget list) */
        <div className="mb-1 overflow-hidden rounded-md border border-sky-300 bg-sky-200 shadow-sm">
          {/* Rows — one per sub item; tapping a row swaps it into the inline edit form */}
          {subs.map((sub) => {
            const isOpen = editingSubId === sub.idDailySub
            return (
              /* Card for  Sub item (row, or inline edit form while open) */
              <div key={sub.idDailySub}>
                {isOpen && subForm ? (
                  /* Card for  Inline edit form (replaces the row while open) */
                  <div className="border-t border-sky-300 bg-sky-100 p-0.5">
                    {renderSubForm()}
                  </div>
                ) : (
                  /* Button for  Sub item row (tap → edit inline) */
                  <button
                    type="button"
                    onClick={() => handleToggleEditSub(sub)}
                    aria-expanded={false}
                    aria-label={`Edit sub item #${sub.idDailySub}`}
                    className="flex w-full items-center justify-between gap-2 border-t border-sky-300 bg-sky-200 pl-1 pr-1 py-1 min-h-[30px] text-left transition-colors active:bg-sky-300"
                  >
                    {/* Label for  Sub description */}
                    <span className="min-w-0 pl-1 truncate text-xs font-bold uppercase text-gray-700">
                      {sub.descriptionName || `Description #${sub.idDescriptionSub}`}
                    </span>
                    {/* Rate | Qty | Amount + chevron */}
                    <span className="inline-flex shrink-0 items-center gap-1 tabular-nums">
                      {/* Label for  Rate */}
                      <span className="text-xs font-semibold text-gray-600">
                        {/* Label for  Rate prefix */}
                        <span className="text-sky-600">Rate </span>
                        {formatDecimal(sub.rate)}
                      </span>
                      {/* Label for  Qty */}
                      <span className="text-xs font-semibold text-gray-600">
                        {/* Label for  Qty prefix */}
                        <span className="text-sky-600">Qty </span>
                        {formatDecimal(sub.qty)}
                      </span>
                      {/* Label for  Sub total */}
                      <span className="text-xs font-bold text-red-500">
                        {formatDecimal(sub.amountSub + sub.vAmountSub)}
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-gray-700 transition-transform" />
                    </span>
                  </button>
                )}
              </div>
            )
          })}

          {/* Row for  Total sum of all sub items */}
          <div className="flex w-full items-center justify-between gap-2 border-t border-sky-300 bg-sky-200 pl-1 pr-1 py-1 min-h-[30px]">
            {/* Label for  Total + item count */}
            <span className="min-w-0 pl-1 text-xs font-bold uppercase text-gray-700">
              Total <span className="text-gray-500">· {subs.length}</span>
            </span>
            {/* Value for  Total sum */}
            <span className="text-xs font-bold tabular-nums text-red-500">{formatDecimal(subsTotal)}</span>
          </div>
        </div>
      ) : null}

      {/* ======================================================================== */}
      {/* New Sub Item form (no row selected)                                      */}
      {/* ======================================================================== */}
      {editingSubId === null && subForm ? (
        /* Card for  New Sub Item form */
        <div className="mb-2">{renderSubForm()}</div>
      ) : null}

      {/* Button for  Add Sub Item (always visible — opens the blank new sub form) */}
      <button
        type="button"
        onClick={handleStartAddSub}
        disabled={subSaving}
        className="w-full h-11 inline-flex items-center justify-center gap-1 border border-blue-300 bg-blue-50 text-blue-600 text-base font-semibold rounded-md active:bg-blue-100 transition-colors disabled:opacity-50"
      >
        <Plus className="w-5 h-5" /> Add Sub Item
      </button>
    </div>
  )
}
