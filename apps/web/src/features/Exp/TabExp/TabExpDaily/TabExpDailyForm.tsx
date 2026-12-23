//#region apps/web/src/features/Exp/TabExp/TabExpDaily/TabExpDailyForm.tsx
/**
 * TabExpDailyForm — the add/edit bottom sheet for Exp_Daily (Tab shell).
 *
 * Split out of TabExpDailyModel: the model owns the panel (header + cards) and passes
 * isOpen / editId / idd in; the form owns the master + sub-item state,
 * saving, supplier creation and inline category creation.
 *
 * Hierarchy (Form portion of TabExpDailyModel):
 *     └─ Form   Title → #ID — Supplier name
 *               Line-1 → master Cashier | Paid Date | VAT% | Finalized (one line, changeable)
 *               Line-2 → Vat(Read-Only) | Disc(Changeable) | Net(Read-Only) | Paid(Changeable) | Balance(Read-Only) (one line)
 *               Line-3 → IDDate | Category | Bill No (one line)
 *               Line-4 → Supplier (one line)
 *                   → Save Master (new record only — hidden once saved)
 *                   → Sub Items (TabExpDailyFormSub — see TabExpDailyFormSub.tsx)
 *
 * Auto-find / auto-save: picking an IDDate + Category that already exists loads that master
 * (and its subs). Once a master is loaded/saved, every editable field change PATCHes
 * automatically (debounced, flushed on Done) — there is no Update Master button.
 *
 * Numbers: Gross = Amount + VatAmt; Net = Gross - Disc (= Total); Balance = Net - Paid (client-computed).
 * No delete actions (desktop-only).
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, Save } from 'lucide-react'
import { toast } from 'sonner'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { AibComboSupplier } from '@/core/AibComponents/AibCombobox'
import type { AibComboSupplierOption } from '@/core/AibComponents/AibCombobox'
import { AibTabCombo } from '@/core/AibComponents/AibTabCombo'
import { SupplierSheet } from '@/features/Com/Supplier/SupplierSheet/SupplierSheet'
import { useAuthStore } from '@/features/Auth'
import { toTitleCase } from '@/core/lib/Aib.utils'
import {
  createExpDaily,
  createExpDailyCategory,
  getExpDailyByDay,
  getExpDailyDetail,
  getExpDailySubs,
  updateExpDaily,
} from '../../Exp.api'
import type { ExpDailyDetailDTO, ExpDailySubDetailDTO, ExpLookup } from '../../Exp.types'
import {
  TabCheckbox,
  TabField,
  TabInput,
  TabNumberInput,
  TabSelect,
} from '../shared/TabExpField'
import { useTabExpLookups } from '../shared/useTabExpLookups'
import { iddOptionLabel } from '../shared/utils'
import { TabExpDailyFormSub } from './TabExpDailyFormSub'

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface TabExpDailyFormProps {
  /** Sheet open state (owned by TabExpDailyModel). */
  isOpen: boolean
  /** Close request from the Sheet (overlay/back) or the Done button. */
  onClose: () => void
  /** Working IDDate (YYYYMMDD) — default for a new master. */
  idd: number
  /** Record to edit; null when adding a new master. */
  editId: number | null
  /** Fired after a master or sub-item save (parent refreshes totals + cards). */
  onSaved: () => void
}

// -------------------------------------------------------------------------------
// -- Helpers: MasterForm shape + blank factory -----------------------------------
// -------------------------------------------------------------------------------

interface MasterForm {
  idCategory: number
  idSupplier: number
  idCashier: number
  idPaid: number
  billNo: string
  vat: number
  amount: number
  vAmount: number
  discount: number
  paid: number
  finalized: boolean
}

const blankMaster = (idd: number, idCashier: number, idPaid: number, idSupplier: number): MasterForm => ({
  idCategory: 0,
  idSupplier,
  idCashier,
  idPaid,
  billNo: '',
  vat: 0,
  amount: 0,
  vAmount: 0,
  discount: 0,
  paid: 0,
  finalized: false,
})

/** Signature of the user-editable master fields (used to detect pending auto-save changes). */
const masterSignature = (iddVal: number, m: MasterForm): string =>
  JSON.stringify({
    idd: iddVal,
    idCategory: m.idCategory,
    idSupplier: m.idSupplier,
    idCashier: m.idCashier,
    idPaid: m.idPaid,
    billNo: m.billNo,
    vat: m.vat,
    discount: m.discount,
    paid: m.paid,
    finalized: m.finalized,
  })

/** Map a loaded Exp_Daily detail DTO onto the form master shape. */
const masterFromDetail = (detail: ExpDailyDetailDTO): MasterForm => ({
  idCategory: detail.idCategory,
  idSupplier: detail.idSupplier,
  idCashier: detail.idCashier,
  idPaid: detail.idPaid,
  billNo: detail.billNo ?? '',
  vat: detail.vat,
  amount: detail.amount,
  vAmount: detail.vAmount,
  discount: detail.discount,
  paid: detail.paid,
  finalized: detail.finalized !== 0,
})

// -------------------------------------------------------------------------------
// -- TabExpDailyForm ------------------------------------------------------------
// -------------------------------------------------------------------------------

export function TabExpDailyForm({
  isOpen,
  onClose,
  idd,
  editId,
  onSaved,
}: TabExpDailyFormProps) {
  const user = useAuthStore((s) => s.user)
  const lookups = useTabExpLookups('daily')

  // -----------------------------------------------------------------------------
  // -- State ---------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  // Form-local state
  const [savedId, setSavedId] = useState<number | null>(null)
  const [workingIdd, setWorkingIdd] = useState<number>(idd)
  const [master, setMaster] = useState<MasterForm>(() => blankMaster(idd, 0, idd, 0))
  const [subs, setSubs] = useState<ExpDailySubDetailDTO[]>([])
  const [detailLoading, setDetailLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Bumped after Save Master creates the master → TabExpDailyFormSub opens the new-sub form
  const [autoOpenSubTick, setAutoOpenSubTick] = useState(0)

  // Supplier creation
  const [supplierSheetOpen, setSupplierSheetOpen] = useState(false)
  const [supplierInitialFirstName, setSupplierInitialFirstName] = useState('')

  // Category combobox: categories created in this session (merged into the lookup list)
  const [catOpen, setCatOpen] = useState(false)
  const [extraCats, setExtraCats] = useState<ExpLookup[]>([])
  const extraCatsRef = useRef<ExpLookup[]>([])

  // Auto-save / existing-master lookup refs
  const lastSavedSigRef = useRef<string>('')
  const savedIdRef = useRef<number | null>(null)
  const masterRef = useRef(master)
  const workingIddRef = useRef(workingIdd)
  const inFlightRef = useRef(false)
  const queuedRef = useRef(false)
  const categoryWrapRef = useRef<HTMLDivElement>(null)
  const supplierWrapRef = useRef<HTMLDivElement>(null)
  savedIdRef.current = savedId
  masterRef.current = master
  workingIddRef.current = workingIdd

  // -----------------------------------------------------------------------------
  // -- Handlers: required-field focus redirects ----------------------------------
  // -----------------------------------------------------------------------------

  // Focus the Category combobox (and open its dropdown) so the user can pick/create the category
  const focusCategory = () => {
    categoryWrapRef.current?.querySelector('input')?.focus()
    setCatOpen(true)
  }

  const focusSupplier = () => {
    supplierWrapRef.current?.querySelector('input')?.focus()
  }

  // Tapping/typing into Bill No or Supplier before Category is chosen redirects focus to Category
  const guardCategoryPointer = (e: React.PointerEvent) => {
    if (master.idCategory) return
    e.preventDefault()
    e.stopPropagation()
    focusCategory()
  }

  const guardCategoryFocus = (e: React.FocusEvent) => {
    if (master.idCategory) return
    e.stopPropagation()
    focusCategory()
  }

  const guardCategoryEnter = (e: React.KeyboardEvent) => {
    if (e.key !== 'Enter' || master.idCategory) return
    e.preventDefault()
    e.stopPropagation()
    focusCategory()
  }

  // -----------------------------------------------------------------------------
  // -- Derived: category options + inline category create ------------------------
  // -----------------------------------------------------------------------------

  const categoryOptions = useMemo(
    () =>
      [...extraCats, ...lookups.categories]
        .filter((c, i, arr) => arr.findIndex((x) => x.idCategory === c.idCategory) === i)
        .map((c) => ({ value: c.idCategory ?? 0, label: c.category ?? `#${c.idCategory}` })),
    [extraCats, lookups.categories],
  )

  const handleCreateCategory = async (term: string): Promise<number> => {
    const created = await createExpDailyCategory({ category: toTitleCase(term) })
    extraCatsRef.current = [...extraCatsRef.current, created]
    setExtraCats(extraCatsRef.current)
    return created.idCategory ?? 0
  }

  // -----------------------------------------------------------------------------
  // -- Effects: reset / preload when the form sheet opens ------------------------
  // -----------------------------------------------------------------------------

  useEffect(() => {
    setCatOpen(false)
    if (!isOpen) return
    let cancelled = false
    setError(null)
    setAutoOpenSubTick(0)

    if (editId === null) {
      setSavedId(null)
      setWorkingIdd(idd)
      setMaster(
        blankMaster(
          idd,
          user?.idCashier ?? 0,
          user?.idp ?? idd,
          lookups.suppliers[0]?.idSupplier ?? 1001,
        ),
      )
      setSubs([])
      lastSavedSigRef.current = ''
      return
    }

    setDetailLoading(true)
    void (async () => {
      try {
        const detail = await getExpDailyDetail(editId)
        if (cancelled) return
        const form = masterFromDetail(detail)
        setSavedId(detail.idDaily)
        setWorkingIdd(detail.idd)
        setMaster(form)
        lastSavedSigRef.current = masterSignature(detail.idd, form)
        const subData = await getExpDailySubs(detail.idDaily)
        if (!cancelled) setSubs(subData)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load daily expense')
      } finally {
        if (!cancelled) setDetailLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, editId, idd])

  // -----------------------------------------------------------------------------
  // -- Effect: Load existing master when IDDate + Category match (Add New) ------
  // -----------------------------------------------------------------------------

  useEffect(() => {
    if (!isOpen || savedId !== null || detailLoading) return
    if (!workingIdd || !master.idCategory) return
    let cancelled = false
    const idCategory = master.idCategory
    void (async () => {
      try {
        const dayRows = await getExpDailyByDay(workingIdd)
        if (cancelled) return
        const match = dayRows.find((r) => r.idCategory === idCategory)
        if (!match) return
        const detail = await getExpDailyDetail(match.idDaily)
        if (cancelled) return
        const subData = await getExpDailySubs(detail.idDaily)
        if (cancelled) return
        const form = masterFromDetail(detail)
        lastSavedSigRef.current = masterSignature(detail.idd, form)
        setSavedId(detail.idDaily)
        setWorkingIdd(detail.idd)
        setMaster(form)
        setSubs(subData)
        setError(null)
        onSaved()
        toast.success(`Loaded existing master #${detail.idDaily}`)
      } catch {
        /* lookup is best-effort — stay in new-record mode */
      }
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, savedId, detailLoading, workingIdd, master.idCategory])

  const refreshDetail = useCallback(async (id: number) => {
    const detail: ExpDailyDetailDTO = await getExpDailyDetail(id)
    // Only pull trigger-maintained amounts, keep any uncommitted user edits intact
    setMaster((prev) => ({ ...prev, amount: detail.amount, vAmount: detail.vAmount }))
    setSubs(await getExpDailySubs(id))
  }, [])

  // -----------------------------------------------------------------------------
  // -- Handlers: auto-save master + close ----------------------------------------
  // -----------------------------------------------------------------------------

  // Persist the editable master fields (PATCH) whenever they differ from the last saved signature
  const persistUpdate = useCallback(
    async function persist(m: MasterForm, iddVal: number) {
      const id = savedIdRef.current
      if (id === null || !m.idSupplier) return
      const sig = masterSignature(iddVal, m)
      if (sig === lastSavedSigRef.current) return
      if (inFlightRef.current) {
        queuedRef.current = true
        return
      }
      inFlightRef.current = true
      setSaving(true)
      try {
        const total = m.amount - m.discount + m.vAmount
        const balance = total - m.paid
        await updateExpDaily(id, {
          idd: iddVal,
          idCategory: m.idCategory || null,
          idSupplier: m.idSupplier,
          idPaid: m.idPaid,
          idCashier: m.idCashier,
          billNo: m.billNo || null,
          discount: m.discount,
          paid: m.paid,
          vat: m.vat,
          total,
          balance,
          finalized: m.finalized ? 1 : 0,
        })
        lastSavedSigRef.current = sig
        setError(null)
        onSaved()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to save daily expense')
      } finally {
        inFlightRef.current = false
        setSaving(false)
        if (queuedRef.current) {
          queuedRef.current = false
          void persist(masterRef.current, workingIddRef.current)
        }
      }
    },
    [onSaved],
  )

  // Debounced auto-save: any editable master change in edit mode PATCHes the record
  useEffect(() => {
    if (!isOpen || savedId === null || detailLoading) return
    if (masterSignature(workingIdd, master) === lastSavedSigRef.current) return
    const timer = window.setTimeout(() => {
      void persistUpdate(master, workingIdd)
    }, 450)
    return () => window.clearTimeout(timer)
  }, [isOpen, savedId, detailLoading, workingIdd, master, persistUpdate])

  // -- Handlers: open / close form -----------------------------------------------

  const handleClose = async () => {
    // Flush any debounced change before closing
    if (savedIdRef.current !== null) {
      await persistUpdate(masterRef.current, workingIddRef.current)
    }
    onClose()
  }

  // -----------------------------------------------------------------------------
  // -- Handlers: save master (new record — existing masters auto-save) ----------
  // -----------------------------------------------------------------------------

  const handleSaveMaster = async () => {
    if (savedId !== null) return
    if (!master.idCategory) {
      setError('Please select a category')
      focusCategory()
      return
    }
    if (!master.idSupplier) {
      setError('Please select a supplier')
      focusSupplier()
      return
    }
    try {
      setSaving(true)
      setError(null)
      const total = master.amount - master.discount + master.vAmount
      const balance = total - master.paid

      const created = await createExpDaily({
        idd: workingIdd,
        idPaid: master.idPaid,
        idCategory: master.idCategory || null,
        idSupplier: master.idSupplier,
        idLogin: user?.idLogin ?? user?.id ?? 1,
        idBatch: 1,
        idCashier: master.idCashier,
        billNo: master.billNo || null,
        amount: master.amount,
        vAmount: master.vAmount,
        discount: master.discount,
        total,
        paid: master.paid,
        balance,
        vat: master.vat,
        finalized: master.finalized ? 1 : 0,
      })
      lastSavedSigRef.current = masterSignature(workingIdd, master)
      setSavedId(created.idDaily)
      setMaster((prev) => ({
        ...prev,
        amount: created.amount,
        vAmount: created.vAmount,
      }))
      setSubs([])
      setAutoOpenSubTick((t) => t + 1)
      onSaved()
      toast.success('Saved successfully')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save daily expense')
    } finally {
      setSaving(false)
    }
  }

  // -----------------------------------------------------------------------------
  // -- Handlers: sub items (TabExpDailyFormSub) ----------------------------------
  // -----------------------------------------------------------------------------

  // Sub-item save landed: reload the master detail (subs + trigger-maintained amounts), then notify
  const handleSubChanged = async () => {
    if (savedId === null) return
    await refreshDetail(savedId)
    onSaved()
  }

  // -----------------------------------------------------------------------------
  // -- Handlers: supplier options + supplier create ------------------------------
  // -----------------------------------------------------------------------------

  const supplierOptions = useMemo<AibComboSupplierOption[]>(
    () =>
      lookups.suppliers.map((s) => ({
        value: s.idSupplier,
        label: s.supplierName || `${s.firstName ?? ''} ${s.lastName ?? ''}`.trim() || `#${s.idSupplier}`,
        data: {
          idSupplier: s.idSupplier,
          supplierName: s.supplierName ?? '',
          firstName: s.firstName ?? '',
          lastName: s.lastName ?? null,
          phone1: s.phone1 ?? null,
          phone2: s.phone2 ?? null,
          city: s.city ?? null,
          address: s.address ?? null,
          trn: s.trn ?? null,
        },
      })),
    [lookups.suppliers],
  )

  const handleSupplierCreated = async (id: number) => {
    await lookups.reloadSuppliers()
    setMaster((prev) => ({ ...prev, idSupplier: id }))
  }

  // -----------------------------------------------------------------------------
  // -- Derived totals: live Gross / Net / Balance -------------------------------
  // -----------------------------------------------------------------------------

  const liveGross = master.amount + master.vAmount
  const liveTotal = liveGross - master.discount
  const liveBalance = liveTotal - master.paid

  // Supplier name shown in the sheet title beside the ID Exp
  const selectedSupplierName = useMemo(() => {
    const s = lookups.suppliers.find((x) => x.idSupplier === master.idSupplier)
    if (!s) return ''
    return (
      s.supplierName ||
      `${s.firstName ?? ''} ${s.lastName ?? ''}`.trim() ||
      `#${s.idSupplier}`
    )
  }, [lookups.suppliers, master.idSupplier])

  // -----------------------------------------------------------------------------
  // -- Render --------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  return (
    /* Sheet for  Add / Edit Daily Expense */
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) handleClose() }}>
      <SheetContent
        side="bottom"
        className="rounded-t-lg max-h-[92vh] overflow-y-auto gap-0 px-1 pb-1 pt-1 bg-sky-500 [&>button]:text-white"
      >
        {/* ======================================================================== */}
        {/* Sheet header — Daily Expense — New / #ID — Supplier name                    */}
        {/* ======================================================================== */}
        <SheetHeader className=" px-0 py-0">
          {/* Title for  Daily Expense (ID Exp + Supplier name) */}
          <SheetTitle className="w-full truncate px-1 text-center text-base text-white">
            {savedId ? `#${savedId}` : 'New'}
            {selectedSupplierName ? ` - ${selectedSupplierName}` : ''}
          </SheetTitle>
        </SheetHeader>

        <div className="space-y-2">
          {/* ======================================================================== */}
          {/* Error banner — save / validation failure                                 */}
          {/* ======================================================================== */}
          {/* AibCard for  Error */}
          {error ? (
            <div
              className="flex items-center gap-2 rounded-md border border-destructive-bg bg-destructive-bg px-3 py-2 text-sm text-destructive"
            >
              {/* Icon for  Error */}
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          {detailLoading ? (
            /* Card for  Loading detail */
            <div className="flex items-center justify-center py-8">
              <div className="w-6 h-6 animate-spin rounded-full border-4 border-sky-600 border-t-transparent" />
            </div>
          ) : (
            <>
              {/* ======================================================================== */}
              {/* Master — lines 1-2 (defaults + live amounts row)                         */}
              {/* ======================================================================== */}
              {/* Card for  Line-1: Cashier | Paid Date | VAT% | Finalized (changeable) */}
              <div
                className="grid gap-1 items-end"
                style={{ gridTemplateColumns: '1.35fr 1.35fr 0.75fr 1.05fr' }}
              >
                <TabField label="Cashier" htmlFor="tab-exp-daily-cashier">
                  {/* Select for  Cashier */}
                  <TabSelect
                    id="tab-exp-daily-cashier"
                    value={master.idCashier}
                    onChange={(v) => setMaster((prev) => ({ ...prev, idCashier: Number(v) }))}
                    options={lookups.cashierResources.map((r) => ({ value: r.idResources, label: r.resourceName }))}
                    allowEmpty
                    placeholder="Select cashier"
                    className="px-1"
                  />
                </TabField>
                <TabField label="Paid Date" htmlFor="tab-exp-daily-paid">
                  {/* Select for  Paid Date */}
                  <TabSelect
                    id="tab-exp-daily-paid"
                    value={master.idPaid}
                    onChange={(v) => setMaster((prev) => ({ ...prev, idPaid: Number(v) }))}
                    options={lookups.idMain.map((d) => ({ value: d.IDDate, label: iddOptionLabel(d.IDDate) }))}
                    className="px-1"
                  />
                </TabField>
                <TabField label="VAT%">
                  {/* Input for  VAT% */}
                  <TabNumberInput
                    value={master.vat}
                    onChange={(v) => setMaster((prev) => ({ ...prev, vat: v }))}
                    className="px-1"
                  />
                </TabField>
                {/* Checkbox for  Finalized */}
                <TabCheckbox
                  checked={master.finalized}
                  onChange={(checked) => setMaster((prev) => ({ ...prev, finalized: checked }))}
                  label="Finalized"
                />
              </div>

              {/* Card for  Line-2: Vat(Read-Only) | Disc(Changeable) | Net(Read-Only) | Paid(Changeable) | Balance(Read-Only) */}
              <div
                className="grid gap-1"
                style={{ display: 'grid', gridTemplateColumns: '0.8fr 0.8fr 1.2fr 1.2fr 1.1fr' }}
              >
                <TabField label="Vat">
                  {/* Input for  Vat (read-only) */}
                  <TabNumberInput value={master.vAmount} onChange={() => {}} readOnly className="px-0.5" />
                </TabField>
                <TabField label="Disc">
                  {/* Input for  Disc */}
                  <TabNumberInput
                    value={master.discount}
                    onChange={(v) => setMaster((prev) => ({ ...prev, discount: v }))}
                    className="px-0.5"
                  />
                </TabField>
                <TabField label="Net">
                  {/* Input for  Net (Gross - Discount, read-only) */}
                  <TabNumberInput value={liveTotal} onChange={() => {}} readOnly className="px-0.5" />
                </TabField>
                <TabField label="Paid">
                  {/* Input for  Paid */}
                  <TabNumberInput
                    value={master.paid}
                    onChange={(v) => setMaster((prev) => ({ ...prev, paid: v }))}
                    className="px-0.5"
                  />
                </TabField>
                <TabField label="Balance">
                  {/* Input for  Balance (Net - Paid, read-only) */}
                  <TabNumberInput value={liveBalance} onChange={() => {}} readOnly className="px-0.5" />
                </TabField>
              </div>

              {/* ======================================================================== */}
              {/* Master — lines 3-4 (IDDate | Category | Bill No, Supplier)              */}
              {/* ======================================================================== */}
              {/* Card for  Master lines 3-4 (light-white background, merged into the Sub Items card below) */}
              <div
                className={`border border-blue-600 bg-sky-300 p-1 shadow-sm space-y-1 [&_label]:text-white ${
                  savedId !== null ? 'rounded-t-lg border-b-0' : 'rounded-lg'
                }`}
              >
                {/* Card for  Line-3: IDDate | Category | Bill No */}
                <div className="grid grid-cols-3 gap-1">
                  <TabField label="IDDate" required htmlFor="tab-exp-daily-idd">
                    {/* Select for  IDDate */}
                    <TabSelect
                      id="tab-exp-daily-idd"
                      value={workingIdd}
                      onChange={(v) => setWorkingIdd(Number(v))}
                      options={lookups.idMain.map((d) => ({ value: d.IDDate, label: iddOptionLabel(d.IDDate) }))}
                      className="px-1"
                    />
                  </TabField>
                  <TabField label="Category" required>
                    {/* AibTabCombo for  Category (type a new name to create it) */}
                    <div ref={categoryWrapRef}>
                      <AibTabCombo<number>
                        value={master.idCategory || null}
                        onChange={(val) =>
                          setMaster((prev) => ({ ...prev, idCategory: val == null ? 0 : Number(val) }))
                        }
                        options={categoryOptions}
                        allowCreate
                        createOnEnter
                        allowClear={false}
                        onCreate={handleCreateCategory}
                        placeholder="Select category"
                        className="w-full"
                        inputClassName="min-h-9 py-1"
                        dropdownClassName="text-base"
                        openOnFocus={false}
                        open={catOpen}
                        onOpenChange={setCatOpen}
                      />
                    </div>
                  </TabField>
                  <TabField label="Bill No">
                    {/* Input for  Bill No */}
                    <div
                      className="w-full"
                      onPointerDownCapture={guardCategoryPointer}
                      onFocusCapture={guardCategoryFocus}
                      onKeyDownCapture={guardCategoryEnter}
                    >
                      <TabInput
                        value={master.billNo}
                        uppercase
                        onChange={(v) => setMaster((prev) => ({ ...prev, billNo: v }))}
                        className="px-1"
                      />
                    </div>
                  </TabField>
                </div>

                {/* Card for  Line-4: Supplier */}
                <TabField label="Supplier" required>
                  {/* AibCombobox for  Supplier */}
                  <div
                    ref={supplierWrapRef}
                    className="w-full"
                    onPointerDownCapture={guardCategoryPointer}
                    onFocusCapture={guardCategoryFocus}
                    onKeyDownCapture={guardCategoryEnter}
                  >
                    <AibComboSupplier
                      value={master.idSupplier > 0 ? master.idSupplier : undefined}
                      onChange={(val) => setMaster((prev) => ({ ...prev, idSupplier: val }))}
                      options={supplierOptions}
                      placeholder="Search supplier..."
                      className="w-full"
                      onCreateSupplier={(term) => {
                        setSupplierInitialFirstName(term)
                        setSupplierSheetOpen(true)
                      }}
                    />
                  </div>
                </TabField>
              </div>

              {/* ======================================================================== */}
              {/* Actions — Save Master button (new record only; existing masters auto-save) */}
              {/* ======================================================================== */}
              {savedId === null ? (
                /* Button for  Save master */
                <button
                  type="button"
                  onClick={handleSaveMaster}
                  disabled={saving}
                  className="w-full h-11 inline-flex items-center justify-center gap-2 bg-blue-200 text-white text-base font-semibold rounded-md shadow-sm active:bg-blue-400 transition-colors disabled:opacity-50"
                >
                  <Save className="w-5 h-5" /> Save Master
                </button>
              ) : null}

              {/* ======================================================================== */}
              {/* Sub Items — sub cards + inline sub form (TabExpDailyFormSub)             */}
              {/* ======================================================================== */}
              {/* Card for  Sub Items (TabExpDailyFormSub) */}
              <TabExpDailyFormSub
                savedId={savedId}
                subs={subs}
                defaultIdd={workingIdd}
                defaultVat={master.vat}
                descriptions={lookups.descriptions}
                onChanged={handleSubChanged}
                onError={setError}
                autoOpenSubTick={autoOpenSubTick}
              />
            </>
          )}
        </div>

        {/* Sheet for  Supplier create */}
        <SupplierSheet
          isOpen={supplierSheetOpen}
          onClose={() => setSupplierSheetOpen(false)}
          onCreated={handleSupplierCreated}
          onUpdated={handleSupplierCreated}
          initialFirstName={supplierInitialFirstName}
        />
      </SheetContent>
    </Sheet>
  )
}
