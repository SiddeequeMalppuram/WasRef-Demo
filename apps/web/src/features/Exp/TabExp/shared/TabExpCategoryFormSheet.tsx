//#region apps/web/src/features/Exp/TabExp/shared/TabExpCategoryFormSheet.tsx
/**
 * TabExpCategoryFormSheet — compact bottom-sheet form shared by Monthly and Yearly.
 *
 * Tab counterpart of ExpMonthlyForm / ExpYearlyForm:
 *   master (IDD + IDC + IDP + Category) -> Save -> Sub Items unlock
 *   sub add/edit (Supplier/Bill No/Description/VAT%/Amount/Disc/Paid/Finalized)
 *
 * Flow: pick Category -> Save master (creates idMonthly/idYearly) -> add sub
 * lines continuously. Totals are trigger-maintained, so the master is re-fetched
 * after every sub save. No delete actions (desktop-only).
 */
//#endregion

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
  getExpMonthlyDetail,
  getExpMonthlySubs,
  updateExpMonthly,
  updateExpMonthlySub,
  createExpYearly,
  createExpYearlyCategory,
  createExpYearlySub,
  getExpYearlyDetail,
  getExpYearlySubs,
  updateExpYearly,
  updateExpYearlySub,
} from '../../Exp.api'
import type {
  ExpLookup,
  ExpMonthlyDetailDTO,
  ExpMonthlySubDetailDTO,
  ExpYearlyDetailDTO,
  ExpYearlySubDetailDTO,
} from '../../Exp.types'
import {
  TabCheckbox,
  TabField,
  TabInput,
  TabNumberInput,
  TabSection,
  TabSelect,
} from './TabExpField'
import { TabExpRecordCard } from './TabExpRecordCard'
import { useTabExpLookups } from './useTabExpLookups'
import { blankMonthlySub, iddOptionLabel, recalcMonthlySub, type MonthlySubForm } from './utils'

// -- Props --------

interface TabExpCategoryFormSheetProps {
  isOpen: boolean
  onClose: () => void
  mode: 'monthly' | 'yearly'
  idd: number
  initialId?: number | null
  initialCategoryId?: number | null
  onSaved: () => void
}

type AnyDetail = ExpMonthlyDetailDTO | ExpYearlyDetailDTO
type AnySub = ExpMonthlySubDetailDTO | ExpYearlySubDetailDTO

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

function blankAmounts(): MasterAmounts {
  return { amount: 0, vAmount: 0, discount: 0, total: 0, paid: 0, balance: 0 }
}

// -- Component --------

export function TabExpCategoryFormSheet({
  isOpen,
  onClose,
  mode,
  idd,
  initialId,
  initialCategoryId,
  onSaved,
}: TabExpCategoryFormSheetProps) {
  const user = useAuthStore((s) => s.user)
  const lookups = useTabExpLookups(mode)

  const [savedId, setSavedId] = useState<number | null>(null)
  const [workingIdd, setWorkingIdd] = useState<number>(idd)
  const [master, setMaster] = useState<MasterForm>({ idCategory: 0, idCashier: 0, idPaid: 0 })
  const [amounts, setAmounts] = useState<MasterAmounts>(blankAmounts)
  const [subs, setSubs] = useState<AnySub[]>([])

  const [detailLoading, setDetailLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [subSaving, setSubSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [subForm, setSubForm] = useState<MonthlySubForm | null>(null)
  const [editingSubId, setEditingSubId] = useState<number | null>(null)

  const [supplierSheetOpen, setSupplierSheetOpen] = useState(false)
  const [supplierInitialFirstName, setSupplierInitialFirstName] = useState('')

  // Category combobox: categories created in this session (merged into the lookup list)
  const isMonthly = mode === 'monthly'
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

  // Create the category when it is not found in the lookup list (Monthly / Yearly own lookups)
  const handleCreateCategory = async (term: string): Promise<number> => {
    const created = isMonthly
      ? await createExpMonthlyCategory({ category: toTitleCase(term) })
      : await createExpYearlyCategory({ category: toTitleCase(term) })
    extraCatsRef.current = [...extraCatsRef.current, created]
    setExtraCats(extraCatsRef.current)
    return created.idCategory ?? 0
  }

  const periodLabel = isMonthly
    ? `IDMonth ${Math.floor(workingIdd / 100) || '-'}`
    : `IDYear ${Math.floor(workingIdd / 10000) || '-'}`

  // -- Mode-aware data helpers (monthly vs yearly API) --------
  const getDetailById = useCallback(
    async (id: number): Promise<AnyDetail> =>
      isMonthly ? getExpMonthlyDetail(id) : getExpYearlyDetail(id),
    [isMonthly],
  )
  const getSubsById = useCallback(
    async (id: number): Promise<AnySub[]> =>
      isMonthly ? getExpMonthlySubs(id) : getExpYearlySubs(id),
    [isMonthly],
  )

  const applyAmounts = useCallback((detail: AnyDetail) => {
    setAmounts({
      amount: detail.amount,
      vAmount: detail.vAmount,
      discount: detail.discount,
      total: detail.total,
      paid: detail.paid,
      balance: detail.balance,
    })
  }, [])

  // -- Reset / preload when the sheet opens --------
  useEffect(() => {
    setCatOpen(false)
    if (!isOpen) return
    let cancelled = false
    setError(null)
    setSubForm(null)
    setEditingSubId(null)

    if (!initialId) {
      setSavedId(null)
      setWorkingIdd(idd)
      setMaster({
        idCategory: initialCategoryId ?? 0,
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
        const detail = await getDetailById(initialId)
        if (cancelled) return
        setSavedId(initialId)
        setWorkingIdd(detail.idd)
        setMaster({
          idCategory: detail.idCategory,
          idCashier: detail.idCashier,
          idPaid: detail.idPaid,
        })
        applyAmounts(detail)
        const subData = await getSubsById(initialId)
        if (!cancelled) setSubs(subData)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load record')
      } finally {
        if (!cancelled) setDetailLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialId, idd, initialCategoryId])

  // -- Refresh helpers --------
  const refreshSubs = useCallback(
    async (id: number) => {
      const data = await getSubsById(id)
      setSubs(data)
    },
    [getSubsById],
  )

  const refreshMaster = useCallback(
    async (id: number) => {
      const detail = await getDetailById(id)
      applyAmounts(detail)
    },
    [getDetailById, applyAmounts],
  )

  // -- Save master --------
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
        if (isMonthly) {
          await updateExpMonthly(savedId, {
            idd: workingIdd,
            idCashier: master.idCashier || null,
            idPaid: master.idPaid || null,
            idCategory: master.idCategory || null,
          })
        } else {
          await updateExpYearly(savedId, {
            idd: workingIdd,
            idCashier: master.idCashier || null,
            idPaid: master.idPaid || null,
            idCategory: master.idCategory || null,
          })
        }
        await refreshMaster(savedId)
      } else {
        const payload = {
          idd: workingIdd,
          idCashier: master.idCashier || null,
          idPaid: master.idPaid || null,
          idLogin: user?.idLogin ?? user?.id ?? 1,
          idCategory: master.idCategory || null,
        }
        if (isMonthly) {
          const created = await createExpMonthly({ ...payload, idMonth: Math.floor(workingIdd / 100) })
          setSavedId(created.idMonthly)
          applyAmounts(created)
        } else {
          const created = await createExpYearly({ ...payload, idYear: Math.floor(workingIdd / 10000) })
          setSavedId(created.idYearly)
          applyAmounts(created)
        }
        setSubs([])
      }
      onSaved()
      toast.success('Saved successfully')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save expense')
    } finally {
      setSaving(false)
    }
  }

  // -- Sub add / edit --------
  const handleStartAddSub = () => {
    setEditingSubId(null)
    setSubForm(blankMonthlySub())
  }

  const handleStartEditSub = (sub: AnySub) => {
    setEditingSubId((sub as ExpMonthlySubDetailDTO).idMonthlySub ?? (sub as ExpYearlySubDetailDTO).idYearlySub)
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
        if (isMonthly) {
          await updateExpMonthlySub(editingSubId, subPayload)
        } else {
          await updateExpYearlySub(editingSubId, subPayload)
        }
      } else {
        const createPayload = {
          ...subPayload,
          idd: workingIdd,
          idLogin: user?.idLogin ?? user?.id ?? 1,
        }
        if (isMonthly) {
          await createExpMonthlySub({ ...createPayload, idMonthly: savedId })
        } else {
          await createExpYearlySub({ ...createPayload, idYearly: savedId })
        }
      }
      await refreshSubs(savedId)
      await refreshMaster(savedId)
      setSubForm(null)
      setEditingSubId(null)
      onSaved()
      toast.success('Saved successfully')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save sub item')
    } finally {
      setSubSaving(false)
    }
  }

  // -- Options --------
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

  // -- Render --------
  const title = isMonthly ? 'Monthly Expense' : 'Yearly Expense'

  return (
    /* Sheet for  Monthly / Yearly Expense */
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent side="bottom" className="rounded-t-lg max-h-[92vh] overflow-y-auto px-4 pb-6 pt-2">
        <SheetHeader className="w-full">
          {/* Title for  {title} */}
          <SheetTitle className="w-full text-center text-base">
            {title}{savedId ? ` — #${savedId}` : ' — New'}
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
            <div className="flex items-center justify-center py-8">
              <div className="w-6 h-6 animate-spin rounded-full border-4 border-emerald-600 border-t-transparent" />
            </div>
          ) : (
            <>
              {/* Card for  Master */}
              <TabSection title={title}>
                <div className="grid grid-cols-2 gap-2">
                  <TabField label="IDDate" required htmlFor="exp-mobile-cat-idd">
                    {/* Select for  IDDate */}
                    <TabSelect
                      id="exp-mobile-cat-idd"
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
                  <TabField label="Cashier" required htmlFor="exp-mobile-cat-cashier">
                    {/* Select for  Cashier */}
                    <TabSelect
                      id="exp-mobile-cat-cashier"
                      value={master.idCashier}
                      onChange={(v) => setMaster((prev) => ({ ...prev, idCashier: Number(v) }))}
                      options={lookups.cashierResources.map((r) => ({ value: r.idResources, label: r.resourceName }))}
                      allowEmpty
                      placeholder="Select cashier"
                    />
                  </TabField>
                  <TabField label="Paid Date" required htmlFor="exp-mobile-cat-paid">
                    {/* Select for  Paid Date */}
                    <TabSelect
                      id="exp-mobile-cat-paid"
                      value={master.idPaid}
                      onChange={(v) => setMaster((prev) => ({ ...prev, idPaid: Number(v) }))}
                      options={lookups.idMain.map((d) => ({ value: d.IDDate, label: iddOptionLabel(d.IDDate) }))}
                    />
                  </TabField>
                </div>
                <div className="text-center text-xs font-semibold text-gray-600">{periodLabel}</div>
              </TabSection>

              {/* Card for  Totals (trigger-maintained) */}
              <TabSection title="Totals">
                <div className="grid grid-cols-2 gap-2">
                  <TabField label="Amount">
                    {/* Input for  Amount (read-only) */}
                    <TabNumberInput value={amounts.amount} onChange={() => {}} readOnly />
                  </TabField>
                  <TabField label="VAT Amt">
                    {/* Input for  VAT Amt (read-only) */}
                    <TabNumberInput value={amounts.vAmount} onChange={() => {}} readOnly />
                  </TabField>
                  <TabField label="Disc">
                    {/* Input for  Discount (read-only) */}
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
                    <div className="text-center py-4 text-sm text-gray-500">No sub items yet.</div>
                  ) : null}

                  {subs.map((sub) => {
                    const subId =
                      (sub as ExpMonthlySubDetailDTO).idMonthlySub ?? (sub as ExpYearlySubDetailDTO).idYearlySub
                    if (editingSubId === subId) {
                      return null // rendered by the edit form below
                    }
                    return (
                      <TabExpRecordCard
                        key={subId}
                        id={subId}
                        title={sub.supplierName || `Supplier #${sub.idSupplier}`}
                        subtitle={[sub.descriptionName, sub.billNo ? `Bill ${sub.billNo}` : ''].filter(Boolean).join(' · ')}
                        finalized={sub.finalized !== 0}
                        pairs={[
                          { label: 'VAT%', value: formatDecimal(sub.vat) },
                          { label: 'Amt', value: formatDecimal(sub.amountSub) },
                          { label: 'Disc', value: formatDecimal(sub.discountSub) },
                          { label: 'Total', value: formatDecimal(sub.totalSub) },
                          { label: 'Paid', value: formatDecimal(sub.paidSub) },
                          {
                            label: 'Bal',
                            value: formatDecimal(sub.balanceSub),
                            tone: sub.balanceSub > 0 ? 'danger' : 'success',
                          },
                        ]}
                        onSelect={() => handleStartEditSub(sub)}
                      />
                    )
                  })}

                  {subForm ? (
                    /* Card for  Sub item form */
                    <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 space-y-3">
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
                        <TabField label="Description" required>
                          {/* Select for  Description */}
                          <TabSelect
                            value={subForm.idDescription}
                            onChange={(v) => setSubForm((prev) => (prev ? { ...prev, idDescription: Number(v) } : prev))}
                            options={lookups.descriptions.map((d) => ({
                              value: d.idDescription ?? 0,
                              label: d.descriptionSub ?? `#${d.idDescription}`,
                            }))}
                            allowEmpty
                            placeholder="Select description"
                          />
                        </TabField>
                        <TabField label="Bill No">
                          {/* Input for  Bill No */}
                          <TabInput
                            value={subForm.billNo}
                            uppercase
                            onChange={(v) => setSubForm((prev) => (prev ? { ...prev, billNo: v } : prev))}
                          />
                        </TabField>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <TabField label="VAT%">
                          {/* Input for  VAT% */}
                          <TabNumberInput
                            value={subForm.vat}
                            onChange={(v) => setSubForm((prev) => (prev ? recalcMonthlySub({ ...prev, vat: v }) : prev))}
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
                        <TabField label="VAT Amt">
                          {/* Input for  VAT Amt (read-only) */}
                          <TabNumberInput value={recalcMonthlySub(subForm).vAmountSub} onChange={() => {}} readOnly />
                        </TabField>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <TabField label="Disc">
                          {/* Input for  Discount */}
                          <TabNumberInput
                            value={subForm.discountSub}
                            onChange={(v) =>
                              setSubForm((prev) => (prev ? recalcMonthlySub({ ...prev, discountSub: v }) : prev))
                            }
                          />
                        </TabField>
                        <TabField label="Total">
                          {/* Input for  Total (read-only) */}
                          <TabNumberInput value={recalcMonthlySub(subForm).totalSub} onChange={() => {}} readOnly />
                        </TabField>
                        <TabField label="Paid">
                          {/* Input for  Paid */}
                          <TabNumberInput
                            value={subForm.paidSub}
                            onChange={(v) =>
                              setSubForm((prev) => (prev ? recalcMonthlySub({ ...prev, paidSub: v }) : prev))
                            }
                          />
                        </TabField>
                        <TabField label="Balance">
                          {/* Input for  Balance (read-only) */}
                          <TabNumberInput value={recalcMonthlySub(subForm).balanceSub} onChange={() => {}} readOnly />
                        </TabField>
                      </div>

                      <TabCheckbox
                        checked={subForm.finalized}
                        onChange={(checked) => setSubForm((prev) => (prev ? { ...prev, finalized: checked } : prev))}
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
                <div className="text-center text-xs text-gray-500">Save the master to enable sub items.</div>
              )}

              {/* Button for  Done */}
              <button
                type="button"
                onClick={onClose}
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
  )
}
