//#region apps/web/src/features/Exp/TabExp/TabExpMonthly/TabExpMonthlyModel.tsx
/**
 * TabExpMonthlyModel — self-contained Tab (mobile) monthly-expense viewer and editor.
 *
 * Independent of ExpMonthlyModel / TabExpMonthlyFormSheet / TabExpCategoryCardList:
 * owns its own state, category summary cards, record cards and add/edit bottom sheet.
 * Reuses only the Exp API client, pure sub-line helpers and low-level field primitives.
 *
 * Hierarchy:
 *   Monthly Expense
 *     ├─ Header      → Add New (left) + Monthly Expense (centered)
 *     ├─ Categories  → one tap card per Category (whole-month aggregate); totals row
 *     ├─ Records     → tap a category to drill into its masters (tap a record → edit)
 *     └─ Form        → master (Category | IDDate | Cashier | Paid Date)
 *                      → read-only Amount/VatAmt/Disc/Total/Paid/Balance
 *                      → Save Master → Sub Items (Add Sub Item / tap to edit) → Done
 *
 * Enter chain (sub form):
 *   Supplier → Bill No → Description → VAT% → Amount → Disc → Paid → Save Sub.
 *
 * Sub line: vAmountSub = amountSub × VAT% / 100; totalSub = amountSub + vAmountSub - discountSub;
 * balanceSub = totalSub - paidSub. Master amounts are trigger-maintained (read-only here).
 * No delete actions (desktop-only).
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, Plus, Save, X } from 'lucide-react'
import { toast } from 'sonner'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { AibComboSupplier } from '@/core/AibComponents/AibCombobox'
import type { AibComboSupplierOption } from '@/core/AibComponents/AibCombobox'
import { AibTabCombo } from '@/core/AibComponents/AibTabCombo'
import { SupplierSheet } from '@/features/Com/Supplier/SupplierSheet/SupplierSheet'
import { useAuthStore } from '@/features/Auth'
import { formatDecimal, toTitleCase } from '@/core/lib/Aib.utils'
import {
  createExpMonthly,
  createExpMonthlyCategory,
  createExpMonthlySub,
  getExpMonthlyByDay,
  getExpMonthlyDetail,
  getExpMonthlySubs,
  updateExpMonthly,
  updateExpMonthlySub,
} from '../../Exp.api'
import type {
  ExpLookup,
  ExpMonthlyDetailDTO,
  ExpMonthlySubDetailDTO,
} from '../../Exp.types'
import {
  TabCheckbox,
  TabField,
  TabInput,
  TabNumberInput,
  TabSection,
  TabSelect,
} from '../shared/TabExpField'
import { useTabExpLookups } from '../shared/useTabExpLookups'
import {
  blankMonthlySub,
  iddOptionLabel,
  recalcMonthlySub,
  type MonthlySubForm,
} from '../shared/utils'

// -------------------------------------------------------------------------------
// -- Props / form shapes ---------------------------------------------------------
// -------------------------------------------------------------------------------

interface TabExpMonthlyModelProps {
  /** Working IDDate (YYYYMMDD) whose month's records are shown. */
  idd: number
  /** Fired after a master or sub-item save so the parent refreshes its totals. */
  onSaved: () => void
  /** Optional close action rendered in the header. */
  onClose?: () => void
}

interface MasterForm {
  idCategory: number
  idCashier: number
  idPaid: number
}

interface MasterAmounts {
  amount: number
  vAmount: number
  discount: number
  total: number
  paid: number
  balance: number
}

interface CategoryRow {
  idCategory: number
  categoryName: string
  count: number
  amount: number
  vAmount: number
  discount: number
  total: number
  paid: number
  balance: number
}

const blankAmounts = (): MasterAmounts => ({
  amount: 0,
  vAmount: 0,
  discount: 0,
  total: 0,
  paid: 0,
  balance: 0,
})

// -------------------------------------------------------------------------------
// -- TabExpMonthlyModel ----------------------------------------------------------
// -------------------------------------------------------------------------------

export function TabExpMonthlyModel({ idd, onSaved, onClose }: TabExpMonthlyModelProps) {
  const user = useAuthStore((s) => s.user)
  const lookups = useTabExpLookups('monthly')

  // Previous master records for the working month
  const [existing, setExisting] = useState<ExpMonthlyDetailDTO[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Category drill-down
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null)

  // Form state
  const [formOpen, setFormOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [savedId, setSavedId] = useState<number | null>(null)
  const [workingIdd, setWorkingIdd] = useState<number>(idd)
  const [master, setMaster] = useState<MasterForm>({ idCategory: 0, idCashier: 0, idPaid: 0 })
  const [amounts, setAmounts] = useState<MasterAmounts>(blankAmounts)
  const [subs, setSubs] = useState<ExpMonthlySubDetailDTO[]>([])
  const [detailLoading, setDetailLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [subSaving, setSubSaving] = useState(false)
  const [subForm, setSubForm] = useState<MonthlySubForm | null>(null)
  const [editingSubId, setEditingSubId] = useState<number | null>(null)

  // Supplier creation
  const [supplierSheetOpen, setSupplierSheetOpen] = useState(false)
  const [supplierInitialFirstName, setSupplierInitialFirstName] = useState('')

  // Category combobox: categories created in this session (merged into the lookup list)
  const [catOpen, setCatOpen] = useState(false)
  const [extraCats, setExtraCats] = useState<ExpLookup[]>([])
  const extraCatsRef = useRef<ExpLookup[]>([])
  const categoryOptions = useMemo(
    () =>
      [...extraCats, ...lookups.categories]
        .filter((c, i, arr) => arr.findIndex((x) => x.idCategory === c.idCategory) === i)
        .map((c) => ({ value: c.idCategory ?? 0, label: c.category ?? `#${c.idCategory}` })),
    [extraCats, lookups.categories],
  )

  const handleCreateCategory = async (term: string): Promise<number> => {
    const created = await createExpMonthlyCategory({ category: toTitleCase(term) })
    extraCatsRef.current = [...extraCatsRef.current, created]
    setExtraCats(extraCatsRef.current)
    return created.idCategory ?? 0
  }

  // ---------------------------------------------------------------------------
  // -- Category aggregate (whole-month group of masters by Category) ------------
  // ---------------------------------------------------------------------------

  const categoryRows = useMemo<CategoryRow[]>(() => {
    const map = new Map<number, CategoryRow>()
    for (const rec of existing) {
      const key = rec.idCategory
      const row = map.get(key) ?? {
        idCategory: key,
        categoryName: rec.categoryName || `#${key}`,
        count: 0,
        amount: 0,
        vAmount: 0,
        discount: 0,
        total: 0,
        paid: 0,
        balance: 0,
      }
      row.count += 1
      row.amount += Number(rec.amount) || 0
      row.vAmount += Number(rec.vAmount) || 0
      row.discount += Number(rec.discount) || 0
      row.total += Number(rec.total) || 0
      row.paid += Number(rec.paid) || 0
      row.balance += Number(rec.balance) || 0
      map.set(key, row)
    }
    return [...map.values()]
  }, [existing])

  const categoryTotals = useMemo(() => {
    const t = { count: 0, amount: 0, vAmount: 0, discount: 0, total: 0, paid: 0, balance: 0 }
    for (const row of categoryRows) {
      t.count += row.count
      t.amount += row.amount
      t.vAmount += row.vAmount
      t.discount += row.discount
      t.total += row.total
      t.paid += row.paid
      t.balance += row.balance
    }
    return t
  }, [categoryRows])

  const drillRecords = useMemo(
    () =>
      selectedCategoryId === null
        ? []
        : existing.filter((r) => r.idCategory === selectedCategoryId),
    [existing, selectedCategoryId],
  )

  // ---------------------------------------------------------------------------
  // -- Load previous records ---------------------------------------------------
  // ---------------------------------------------------------------------------

  const refreshExisting = useCallback(async () => {
    setExisting(await getExpMonthlyByDay(idd))
  }, [idd])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    refreshExisting()
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load previous monthly records')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [refreshExisting])

  // ---------------------------------------------------------------------------
  // -- Reset / preload when the form sheet opens --------------------------------
  // ---------------------------------------------------------------------------

  useEffect(() => {
    setCatOpen(false)
    if (!formOpen) return
    let cancelled = false
    setError(null)
    setSubForm(null)
    setEditingSubId(null)

    if (editId === null) {
      setSavedId(null)
      setWorkingIdd(idd)
      setMaster({
        idCategory: selectedCategoryId ?? 0,
        idCashier: user?.idCashier ?? 0,
        idPaid: user?.idp ?? idd,
      })
      setAmounts(blankAmounts())
      setSubs([])
      return
    }

    setDetailLoading(true)
    void (async () => {
      try {
        const detail = await getExpMonthlyDetail(editId)
        if (cancelled) return
        setSavedId(detail.idMonthly)
        setWorkingIdd(detail.idd)
        setMaster({
          idCategory: detail.idCategory,
          idCashier: detail.idCashier,
          idPaid: detail.idPaid,
        })
        setAmounts({
          amount: detail.amount,
          vAmount: detail.vAmount,
          discount: detail.discount,
          total: detail.total,
          paid: detail.paid,
          balance: detail.balance,
        })
        const subData = await getExpMonthlySubs(detail.idMonthly)
        if (!cancelled) setSubs(subData)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load monthly expense')
      } finally {
        if (!cancelled) setDetailLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formOpen, editId, idd])

  const refreshDetail = useCallback(async (id: number) => {
    const detail = await getExpMonthlyDetail(id)
    setAmounts({
      amount: detail.amount,
      vAmount: detail.vAmount,
      discount: detail.discount,
      total: detail.total,
      paid: detail.paid,
      balance: detail.balance,
    })
    setSubs(await getExpMonthlySubs(id))
  }, [])

  // ---------------------------------------------------------------------------
  // -- Open / close form -------------------------------------------------------
  // ---------------------------------------------------------------------------

  const handleAddNew = () => {
    setSelectedCategoryId(null)
    setEditId(null)
    setFormOpen(true)
  }

  const handleEdit = (record: ExpMonthlyDetailDTO) => {
    setEditId(record.idMonthly)
    setFormOpen(true)
  }

  const handleClose = () => {
    setFormOpen(false)
    setEditId(null)
  }

  // ---------------------------------------------------------------------------
  // -- Save master ------------------------------------------------------------
  // ---------------------------------------------------------------------------

  const handleSaveMaster = async () => {
    if (!(workingIdd > 0)) {
      setError('IDD is required')
      return
    }
    if (!(master.idCashier > 0)) {
      setError('IDC is required')
      return
    }
    if (!(master.idPaid > 0)) {
      setError('IDP is required')
      return
    }
    if (!(master.idCategory > 0)) {
      setError('Category is required')
      return
    }
    try {
      setSaving(true)
      setError(null)
      if (savedId !== null) {
        await updateExpMonthly(savedId, {
          idd: workingIdd,
          idCashier: master.idCashier || null,
          idPaid: master.idPaid || null,
          idCategory: master.idCategory || null,
        })
        await refreshDetail(savedId)
      } else {
        const created = await createExpMonthly({
          idMonth: Math.floor(workingIdd / 100),
          idd: workingIdd,
          idCashier: master.idCashier || null,
          idPaid: master.idPaid || null,
          idLogin: user?.idLogin ?? user?.id ?? 1,
          idCategory: master.idCategory || null,
        })
        setSavedId(created.idMonthly)
        setAmounts({
          amount: created.amount,
          vAmount: created.vAmount,
          discount: created.discount,
          total: created.total,
          paid: created.paid,
          balance: created.balance,
        })
        setSubs([])
      }
      onSaved()
      void refreshExisting()
      toast.success('Saved successfully')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save monthly expense')
    } finally {
      setSaving(false)
    }
  }

  // ---------------------------------------------------------------------------
  // -- Sub items --------------------------------------------------------------
  // ---------------------------------------------------------------------------

  const handleStartAddSub = () => {
    setEditingSubId(null)
    setSubForm(blankMonthlySub())
  }

  const handleStartEditSub = (sub: ExpMonthlySubDetailDTO) => {
    setEditingSubId(sub.idMonthlySub)
    setSubForm({
      idSupplier: sub.idSupplier,
      idDescription: sub.idDescription,
      billNo: sub.billNo ?? '',
      vat: sub.vat,
      amountSub: sub.amountSub,
      vAmountSub: sub.vAmountSub,
      discountSub: sub.discountSub,
      totalSub: sub.totalSub,
      paidSub: sub.paidSub,
      balanceSub: sub.balanceSub,
      finalized: sub.finalized !== 0,
    })
  }

  const handleSaveSub = async () => {
    if (!subForm || savedId === null) return
    if (!subForm.idSupplier || !subForm.idDescription) {
      setError('Supplier and Description are required')
      return
    }
    try {
      setSubSaving(true)
      setError(null)
      const recalculated = recalcMonthlySub(subForm)
      const subPayload = {
        idPaid: master.idPaid || workingIdd,
        idCashier: master.idCashier,
        idSupplier: subForm.idSupplier,
        billNo: subForm.billNo || null,
        idDescription: subForm.idDescription,
        vat: subForm.vat,
        amountSub: subForm.amountSub,
        vAmountSub: recalculated.vAmountSub,
        discountSub: subForm.discountSub,
        totalSub: recalculated.totalSub,
        paidSub: subForm.paidSub,
        balanceSub: recalculated.balanceSub,
        finalized: subForm.finalized ? 1 : 0,
      }
      if (editingSubId !== null) {
        await updateExpMonthlySub(editingSubId, subPayload)
      } else {
        await createExpMonthlySub({
          ...subPayload,
          idMonthly: savedId,
          idd: workingIdd,
          idLogin: user?.idLogin ?? user?.id ?? 1,
        })
      }
      await refreshDetail(savedId)
      setSubForm(null)
      setEditingSubId(null)
      onSaved()
      void refreshExisting()
      toast.success('Saved successfully')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save sub item')
    } finally {
      setSubSaving(false)
    }
  }

  // ---------------------------------------------------------------------------
  // -- Supplier options -------------------------------------------------------
  // ---------------------------------------------------------------------------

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
    setSubForm((prev) => (prev ? { ...prev, idSupplier: id } : prev))
  }

  // ---------------------------------------------------------------------------
  // -- Render -----------------------------------------------------------------
  // ---------------------------------------------------------------------------

  return (
    <div className="mt-1 mb-1 space-y-0 border-t pt-0">
      {/* AibCard for  Error */}
      {error && (
        <div className="flex items-center gap-2 rounded-md border border-destructive-bg bg-destructive-bg px-3 py-2 text-sm text-destructive">
          {/* Icon for  Error */}
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Header: Add New (left) + Monthly Expense (centered) + optional Close (right) */}
      <div className="relative flex items-center gap-2 bg-emerald-50 border-b border-emerald-100 px-1 py-1">
        {/* Button for  Add New */}
        <button
          type="button"
          onClick={handleAddNew}
          className="inline-flex h-9 items-center gap-1 rounded-md border border-emerald-300 bg-white px-2.5 text-sm font-semibold text-emerald-700 shadow-sm active:bg-emerald-50 transition-colors"
        >
          <Plus className="w-4 h-4" /> Add New
        </button>
        {/* Title for  Monthly Expense */}
        <span className="absolute left-1/2 -translate-x-1/2 text-base font-semibold text-slate-900">Monthly Expense</span>
        {onClose ? (
          /* Button for  Close */
          <button
            type="button"
            onClick={onClose}
            aria-label="Close monthly expenses"
            className="ml-auto inline-flex h-9 items-center gap-1 rounded-md border border-gray-300 bg-white px-2.5 text-sm font-semibold text-gray-600 shadow-sm active:bg-gray-50 transition-colors"
          >
            <X className="w-4 h-4" /> Close
          </button>
        ) : null}
      </div>

      {loading ? (
        /* Card for  Loading */
        <div className="flex items-center justify-center py-6">
          <div className="h-6 w-6 animate-spin rounded-full border-4 border-emerald-600 border-t-transparent" />
        </div>
      ) : (
        /* Card for  Previous records */
        <div className="mt-0 p-0 space-y-2">
          {selectedCategoryId !== null ? (
            <>
              {/* Button for  All Categories */}
              <button
                type="button"
                onClick={() => setSelectedCategoryId(null)}
                className="w-full h-9 rounded-md border border-emerald-300 bg-emerald-50 text-sm font-semibold text-emerald-700 shadow-sm active:bg-emerald-100 transition-colors"
              >
                All Categories
              </button>
              {drillRecords.length === 0 ? (
                /* Card for  Empty */
                <div className="py-6 text-center text-sm text-gray-500">No records in this category.</div>
              ) : (
                drillRecords.map((rec) => (
                  /* Card for  Monthly Expense record (tap → edit; emerald accent edge) */
                  <button
                    key={rec.idMonthly}
                    type="button"
                    onClick={() => handleEdit(rec)}
                    aria-label={`Edit monthly expense #${rec.idMonthly}`}
                    className="w-full rounded-xl border border-emerald-200 border-l-4 border-l-emerald-500 bg-white shadow-sm overflow-hidden text-left transition-colors active:bg-emerald-50"
                  >
                    {/* Card for  Tap body (min 44px touch target) */}
                    <div className="min-h-[44px] px-2 py-2">
                      {/* Label for  Record title */}
                      <div className="flex items-center gap-2 min-w-0">
                        {/* Badge for  Record ID */}
                        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold tabular-nums text-slate-600 ring-1 ring-slate-200">
                          #{rec.idMonthly}
                        </span>
                        {/* Label for  Category name */}
                        <span className="min-w-0 truncate text-[13px] font-semibold text-slate-900">
                          {rec.categoryName || `#${rec.idCategory}`}
                        </span>
                        {/* Label for  Record date */}
                        <span className="ml-auto shrink-0 text-[11px] font-semibold text-slate-500 tabular-nums">
                          {rec.iddFormatted}
                        </span>
                      </div>
                      {/* Label for  Record summary */}
                      <div className="mt-1 grid grid-cols-4 gap-1 text-center text-[11px] tabular-nums">
                        <span>
                          <span className="font-bold text-emerald-600">Amt </span>
                          <span className="font-bold text-gray-900">{formatDecimal(rec.amount)}</span>
                        </span>
                        <span>
                          <span className="font-bold text-emerald-600">Disc </span>
                          <span className="font-bold text-gray-900">{formatDecimal(rec.discount)}</span>
                        </span>
                        <span>
                          <span className="font-bold text-emerald-600">Total </span>
                          <span className="font-bold text-gray-900">{formatDecimal(rec.total)}</span>
                        </span>
                        <span>
                          <span className="font-bold text-emerald-600">Bal </span>
                          <span className="font-bold text-gray-900">{formatDecimal(rec.balance)}</span>
                        </span>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </>
          ) : categoryRows.length === 0 ? (
            /* Card for  Empty */
            <div className="py-6 text-center text-sm text-gray-500">No monthly expenses for this month.</div>
          ) : (
            <>
              {/* Label for  Tap hint */}
              <div className="text-center text-xs text-gray-500">Tap a category to open its records.</div>
              {categoryRows.map((row) => {
                const active = selectedCategoryId === row.idCategory
                return (
                  /* Card for  Category row (tap → drill down; emerald accent edge) */
                  <button
                    key={row.idCategory}
                    type="button"
                    onClick={() => setSelectedCategoryId(active ? null : row.idCategory)}
                    aria-label={`Open ${row.categoryName} records`}
                    className={`w-full rounded-xl border border-emerald-200 border-l-4 border-l-emerald-500 bg-white shadow-sm overflow-hidden text-left transition-colors active:bg-emerald-50 ${
                      active ? 'ring-2 ring-emerald-200' : ''
                    }`}
                  >
                    {/* Card for  Tap body (min 44px touch target) */}
                    <div className="min-h-[44px] px-2 py-2">
                      {/* Label for  Category title */}
                      <div className="flex items-center gap-2 min-w-0">
                        {/* Label for  Category name */}
                        <span className="min-w-0 truncate text-[13px] font-bold text-slate-900">{row.categoryName}</span>
                        {/* Badge for  Record count */}
                        <span className="ml-auto shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold tabular-nums text-slate-600 ring-1 ring-slate-200">
                          {row.count}
                        </span>
                      </div>
                      {/* Label for  Category totals */}
                      <div className="mt-1 grid grid-cols-2 gap-x-2 gap-y-0.5 text-[11px] tabular-nums">
                        <div className="flex justify-between gap-1">
                          <span className="font-bold text-emerald-600">Amount :</span>
                          <span className="font-bold text-gray-900">{formatDecimal(row.amount)}</span>
                        </div>
                        <div className="flex justify-between gap-1">
                          <span className="font-bold text-emerald-600">VatAmt :</span>
                          <span className="font-bold text-gray-900">{formatDecimal(row.vAmount)}</span>
                        </div>
                        <div className="flex justify-between gap-1">
                          <span className="font-bold text-emerald-600">Disc :</span>
                          <span className="font-bold text-gray-900">{formatDecimal(row.discount)}</span>
                        </div>
                        <div className="flex justify-between gap-1">
                          <span className="font-bold text-emerald-600">Total :</span>
                          <span className="font-bold text-gray-900">{formatDecimal(row.total)}</span>
                        </div>
                        <div className="flex justify-between gap-1">
                          <span className="font-bold text-emerald-600">Paid :</span>
                          <span className="font-bold text-gray-900">{formatDecimal(row.paid)}</span>
                        </div>
                        <div className="flex justify-between gap-1">
                          <span className="font-bold text-emerald-600">Balance :</span>
                          <span className={`font-bold ${row.balance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                            {formatDecimal(row.balance)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </button>
                )
              })}

              {categoryRows.length > 1 ? (
                /* Card for  Category totals (emerald tint like the read-only tiles) */
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-2 shadow-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    {/* Label for  Totals title */}
                    <span className="text-[13px] font-bold text-slate-900">Total</span>
                    {/* Badge for  Record count */}
                    <span className="ml-auto shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold tabular-nums text-slate-600 ring-1 ring-slate-200">
                      {categoryTotals.count}
                    </span>
                  </div>
                  <div className="mt-1 grid grid-cols-2 gap-x-2 gap-y-0.5 text-[11px] tabular-nums">
                    <div className="flex justify-between gap-1">
                      <span className="font-bold text-emerald-600">Amount :</span>
                      <span className="font-bold text-gray-900">{formatDecimal(categoryTotals.amount)}</span>
                    </div>
                    <div className="flex justify-between gap-1">
                      <span className="font-bold text-emerald-600">VatAmt :</span>
                      <span className="font-bold text-gray-900">{formatDecimal(categoryTotals.vAmount)}</span>
                    </div>
                    <div className="flex justify-between gap-1">
                      <span className="font-bold text-emerald-600">Disc :</span>
                      <span className="font-bold text-gray-900">{formatDecimal(categoryTotals.discount)}</span>
                    </div>
                    <div className="flex justify-between gap-1">
                      <span className="font-bold text-emerald-600">Total :</span>
                      <span className="font-bold text-gray-900">{formatDecimal(categoryTotals.total)}</span>
                    </div>
                    <div className="flex justify-between gap-1">
                      <span className="font-bold text-emerald-600">Paid :</span>
                      <span className="font-bold text-gray-900">{formatDecimal(categoryTotals.paid)}</span>
                    </div>
                    <div className="flex justify-between gap-1">
                      <span className="font-bold text-emerald-600">Balance :</span>
                      <span className={`font-bold ${categoryTotals.balance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                        {formatDecimal(categoryTotals.balance)}
                      </span>
                    </div>
                  </div>
                </div>
              ) : null}
            </>
          )}
        </div>
      )}

      {/* Sheet for  Add / Edit Monthly Expense */}
      <Sheet open={formOpen} onOpenChange={(open) => { if (!open) handleClose() }}>
        <SheetContent side="bottom" className="rounded-t-lg max-h-[92vh] overflow-y-auto px-4 pb-6 pt-2">
          <SheetHeader className="w-full">
            {/* Title for  Monthly Expense */}
            <SheetTitle className="w-full text-center text-base">
              Monthly Expense{savedId ? ` — #${savedId}` : ' — New'}
            </SheetTitle>
          </SheetHeader>

          <div className="mt-2 space-y-3">
            {/* AibCard for  Error */}
            {error ? (
              <div className="flex items-center gap-2 rounded-md border border-destructive-bg bg-destructive-bg px-3 py-2 text-sm text-destructive">
                {/* Icon for  Error */}
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            ) : null}

            {detailLoading ? (
              /* Card for  Loading detail */
              <div className="flex items-center justify-center py-8">
                <div className="w-6 h-6 animate-spin rounded-full border-4 border-emerald-600 border-t-transparent" />
              </div>
            ) : (
              <>
                {/* Card for  Master */}
                <TabSection title="Monthly Expense">
                  <div className="grid grid-cols-2 gap-2">
                    <TabField label="IDDate" required htmlFor="tab-exp-monthly-idd">
                      {/* Select for  IDDate */}
                      <TabSelect
                        id="tab-exp-monthly-idd"
                        value={workingIdd}
                        onChange={(v) => setWorkingIdd(Number(v))}
                        options={lookups.idMain.map((d) => ({ value: d.IDDate, label: iddOptionLabel(d.IDDate) }))}
                      />
                    </TabField>
                    <TabField label="Category" required>
                      {/* AibTabCombo for  Category (type a new name to create it) */}
                      <AibTabCombo<number>
                        value={master.idCategory || null}
                        onChange={(val) => setMaster((prev) => ({ ...prev, idCategory: val == null ? 0 : Number(val) }))}
                        options={categoryOptions}
                        allowCreate
                        createOnEnter
                        allowClear={false}
                        onCreate={handleCreateCategory}
                        placeholder="Select category"
                        className="w-full"
                        dropdownClassName="text-base"
                        openOnFocus={false}
                        open={catOpen}
                        onOpenChange={setCatOpen}
                      />
                    </TabField>
                    <TabField label="Cashier" htmlFor="tab-exp-monthly-cashier">
                      {/* Select for  Cashier */}
                      <TabSelect
                        id="tab-exp-monthly-cashier"
                        value={master.idCashier}
                        onChange={(v) => setMaster((prev) => ({ ...prev, idCashier: Number(v) }))}
                        options={lookups.cashierResources.map((r) => ({ value: r.idResources, label: r.resourceName }))}
                        allowEmpty
                        placeholder="Select cashier"
                      />
                    </TabField>
                    <TabField label="Paid Date" htmlFor="tab-exp-monthly-paid">
                      {/* Select for  Paid Date */}
                      <TabSelect
                        id="tab-exp-monthly-paid"
                        value={master.idPaid}
                        onChange={(v) => setMaster((prev) => ({ ...prev, idPaid: Number(v) }))}
                        options={lookups.idMain.map((d) => ({ value: d.IDDate, label: iddOptionLabel(d.IDDate) }))}
                      />
                    </TabField>
                  </div>
                </TabSection>

                {/* Card for  Amounts (trigger-maintained) */}
                <TabSection title="Amounts">
                  <div className="grid grid-cols-3 gap-2">
                    <TabField label="Amount">
                      {/* Input for  Amount (read-only) */}
                      <TabNumberInput value={amounts.amount} onChange={() => {}} readOnly />
                    </TabField>
                    <TabField label="VAT Amt">
                      {/* Input for  VAT Amt (read-only) */}
                      <TabNumberInput value={amounts.vAmount} onChange={() => {}} readOnly />
                    </TabField>
                    <TabField label="Disc">
                      {/* Input for  Disc (read-only) */}
                      <TabNumberInput value={amounts.discount} onChange={() => {}} readOnly />
                    </TabField>
                    <TabField label="Total">
                      {/* Input for  Total (read-only) */}
                      <TabNumberInput value={amounts.total} onChange={() => {}} readOnly />
                    </TabField>
                    <TabField label="Paid">
                      {/* Input for  Paid (read-only) */}
                      <TabNumberInput value={amounts.paid} onChange={() => {}} readOnly />
                    </TabField>
                    <TabField label="Balance">
                      {/* Input for  Balance (read-only) */}
                      <TabNumberInput value={amounts.balance} onChange={() => {}} readOnly />
                    </TabField>
                  </div>
                </TabSection>

                {/* Button for  Save master */}
                <button
                  type="button"
                  onClick={handleSaveMaster}
                  disabled={saving}
                  className="w-full h-12 inline-flex items-center justify-center gap-2 bg-blue-600 text-white text-base font-semibold rounded-md shadow-sm active:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  <Save className="w-5 h-5" /> {savedId ? 'Update Master' : 'Save Master'}
                </button>

                {/* Card for  Sub Items */}
                {savedId !== null ? (
                  <TabSection title="Sub Items">
                    {subs.length === 0 && !subForm ? (
                      /* Card for  Empty sub items */
                      <div className="text-center py-6 text-sm text-gray-500">No sub items yet.</div>
                    ) : null}

                    {subs.map((sub) => {
                      if (editingSubId === sub.idMonthlySub) return null
                      return (
                        /* Card for  Sub item record (tap → edit; blue accent edge) */
                        <button
                          key={sub.idMonthlySub}
                          type="button"
                          onClick={() => handleStartEditSub(sub)}
                          aria-label={`Edit sub item #${sub.idMonthlySub}`}
                          className="mb-2 w-full rounded-xl border border-blue-200 border-l-4 border-l-blue-500 bg-white shadow-sm overflow-hidden text-left transition-colors active:bg-blue-50"
                        >
                          {/* Card for  Tap body (min 44px touch target) */}
                          <div className="min-h-[44px] px-2 py-2">
                            <div className="flex items-center gap-2 min-w-0">
                              {/* Badge for  Sub ID */}
                              <span className="shrink-0 text-xs font-bold text-blue-600 tabular-nums">
                                #{sub.idMonthlySub}
                              </span>
                              {/* Label for  Supplier */}
                              <span className="min-w-0 truncate text-sm font-bold text-gray-900">
                                {sub.supplierName || `Supplier #${sub.idSupplier}`}
                              </span>
                              {/* Label for  Sub total */}
                              <span className="ml-auto shrink-0 text-xs font-semibold text-gray-800 tabular-nums">
                                {formatDecimal(sub.totalSub)}
                              </span>
                            </div>
                            {/* Label for  Sub summary */}
                            <div className="mt-1 grid grid-cols-4 gap-1 text-center text-[11px] tabular-nums">
                              <span className="min-w-0 truncate text-left font-semibold text-slate-700">
                                {sub.descriptionName || `#${sub.idDescription}`}
                              </span>
                              <span>
                                <span className="font-bold text-blue-600">VAT% </span>
                                <span className="font-bold text-gray-900">{formatDecimal(sub.vat)}</span>
                              </span>
                              <span>
                                <span className="font-bold text-blue-600">Amt </span>
                                <span className="font-bold text-gray-900">{formatDecimal(sub.amountSub)}</span>
                              </span>
                              <span>
                                <span className="font-bold text-blue-600">Paid </span>
                                <span className="font-bold text-gray-900">{formatDecimal(sub.paidSub)}</span>
                              </span>
                            </div>
                          </div>
                        </button>
                      )
                    })}

                    {subForm ? (
                      /* Card for  Sub item form */
                      <div className="rounded-xl border border-blue-200 bg-white p-2.5 shadow-sm space-y-3">
                        <div className="text-sm font-bold text-gray-900">
                          {editingSubId !== null ? `Edit Sub #${editingSubId}` : 'New Sub Item'}
                        </div>

                        <TabField label="Supplier" required>
                          {/* AibCombobox for  Supplier */}
                          <AibComboSupplier
                            value={subForm.idSupplier > 0 ? subForm.idSupplier : undefined}
                            onChange={(val) => setSubForm((prev) => (prev ? { ...prev, idSupplier: val } : prev))}
                            options={supplierOptions}
                            placeholder="Search supplier..."
                            className="w-full"
                            onCreateSupplier={(term) => {
                              setSupplierInitialFirstName(term)
                              setSupplierSheetOpen(true)
                            }}
                          />
                        </TabField>

                        <div className="grid grid-cols-2 gap-2">
                          <TabField label="Bill No">
                            {/* Input for  Bill No */}
                            <TabInput
                              value={subForm.billNo}
                              uppercase
                              onChange={(v) => setSubForm((prev) => (prev ? { ...prev, billNo: v } : prev))}
                            />
                          </TabField>
                          <TabField label="Description" required>
                            {/* Select for  Description */}
                            <TabSelect
                              value={subForm.idDescription}
                              onChange={(v) =>
                                setSubForm((prev) => (prev ? { ...prev, idDescription: Number(v) } : prev))
                              }
                              options={lookups.descriptions.map((d) => ({
                                value: d.idDescription ?? 0,
                                label: d.description ?? `#${d.idDescription}`,
                              }))}
                              allowEmpty
                              placeholder="Select description"
                            />
                          </TabField>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          <TabField label="VAT%">
                            {/* Input for  VAT% */}
                            <TabNumberInput
                              value={subForm.vat}
                              onChange={(v) =>
                                setSubForm((prev) => (prev ? recalcMonthlySub({ ...prev, vat: v }) : prev))
                              }
                            />
                          </TabField>
                          <TabField label="Amount">
                            {/* Input for  Amount */}
                            <TabNumberInput
                              value={subForm.amountSub}
                              onChange={(v) =>
                                setSubForm((prev) => (prev ? recalcMonthlySub({ ...prev, amountSub: v }) : prev))
                              }
                            />
                          </TabField>
                          <TabField label="Disc">
                            {/* Input for  Disc */}
                            <TabNumberInput
                              value={subForm.discountSub}
                              onChange={(v) =>
                                setSubForm((prev) => (prev ? recalcMonthlySub({ ...prev, discountSub: v }) : prev))
                              }
                            />
                          </TabField>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          <TabField label="Paid">
                            {/* Input for  Paid */}
                            <TabNumberInput
                              value={subForm.paidSub}
                              onChange={(v) =>
                                setSubForm((prev) => (prev ? recalcMonthlySub({ ...prev, paidSub: v }) : prev))
                              }
                            />
                          </TabField>
                          <TabField label="Total">
                            {/* Input for  Total (read-only) */}
                            <TabNumberInput value={subForm.totalSub} onChange={() => {}} readOnly />
                          </TabField>
                          <TabField label="Balance">
                            {/* Input for  Balance (read-only) */}
                            <TabNumberInput value={subForm.balanceSub} onChange={() => {}} readOnly />
                          </TabField>
                        </div>

                        <TabCheckbox
                          checked={subForm.finalized}
                          onChange={(checked) =>
                            setSubForm((prev) => (prev ? { ...prev, finalized: checked } : prev))
                          }
                          label="Finalized"
                        />

                        <div className="flex gap-2 pt-1">
                          {/* Button for  Cancel Sub */}
                          <button
                            type="button"
                            onClick={() => {
                              setSubForm(null)
                              setEditingSubId(null)
                            }}
                            disabled={subSaving}
                            className="flex-1 h-12 px-4 border border-gray-300 rounded-md text-base text-gray-700 active:bg-gray-100 transition-colors disabled:opacity-50"
                          >
                            Cancel
                          </button>
                          {/* Button for  Save Sub */}
                          <button
                            type="button"
                            onClick={handleSaveSub}
                            disabled={subSaving}
                            className="flex-1 h-12 px-4 bg-blue-600 text-white rounded-md text-base font-semibold shadow-sm active:bg-blue-700 transition-colors disabled:opacity-50"
                          >
                            {subSaving ? 'Saving...' : 'Save Sub Item'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* Button for  Add Sub Item */
                      <button
                        type="button"
                        onClick={handleStartAddSub}
                        className="w-full h-12 inline-flex items-center justify-center gap-1 border border-blue-300 bg-blue-50 text-blue-600 text-base font-semibold rounded-md active:bg-blue-100 transition-colors"
                      >
                        <Plus className="w-5 h-5" /> Add Sub Item
                      </button>
                    )}
                  </TabSection>
                ) : (
                  /* Card for  Save master hint */
                  <div className="text-center text-xs text-gray-500">Save the master to enable sub items.</div>
                )}

                {/* Button for  Done */}
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full h-12 inline-flex items-center justify-center gap-2 border border-gray-300 text-base font-semibold rounded-md shadow-sm active:bg-gray-100 transition-colors"
                >
                  <X className="w-5 h-5" /> Done
                </button>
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
    </div>
  )
}
