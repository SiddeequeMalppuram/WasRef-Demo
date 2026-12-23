//#region apps/web/src/features/Exp/TabExp/Daily/TabExpDailyFormSheet.tsx
/**
 * TabExpDailyFormSheet — compact bottom-sheet form for Exp_Daily on mobile.
 *
 * Tab counterpart of ExpDailyForm:
 *   master (IDDate | Category | Bill No, Supplier, Cashier | Paid Date | VAT%) -> Save -> Sub Items unlock
 *   sub add/edit (Description/Qty/Rate/Amount/VAT%)
 *
 * Keep the create/update payloads in sync with ExpDailyForm.tsx.
 * No delete actions (desktop-only).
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
  createExpDaily,
  createExpDailyCategory,
  createExpDailySub,
  getExpDailyDetail,
  getExpDailySubs,
  updateExpDaily,
  updateExpDailySub,
} from '../../Exp.api'
import type { ExpDailyDetailDTO, ExpDailySubDetailDTO, ExpLookup } from '../../Exp.types'
import {
  TabCheckbox,
  TabField,
  TabInput,
  TabNumberInput,
  TabSection,
  TabSelect,
} from '../shared/TabExpField'
import { TabExpRecordCard } from '../shared/TabExpRecordCard'
import { useTabExpLookups } from '../shared/useTabExpLookups'
import {
  blankDailySub,
  dailySubTotal,
  iddOptionLabel,
  recalcDailySub,
  recalcDailySubAmount,
  type DailySubForm,
} from '../shared/utils'

// -- Props --------

interface TabExpDailyFormSheetProps {
  isOpen: boolean
  onClose: () => void
  idd: number
  initialDailyId?: number | null
  onSaved: () => void
}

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
  total: number
  paid: number
  balance: number
  finalized: boolean
}

function blankMaster(idd: number, idCashier: number, idPaid: number, idSupplier: number): MasterForm {
  return {
    idCategory: 0,
    idSupplier,
    idCashier,
    idPaid,
    billNo: '',
    vat: 0,
    amount: 0,
    vAmount: 0,
    discount: 0,
    total: 0,
    paid: 0,
    balance: 0,
    finalized: false,
  }
}

// -- Component --------

export function TabExpDailyFormSheet({
  isOpen,
  onClose,
  idd,
  initialDailyId,
  onSaved,
}: TabExpDailyFormSheetProps) {
  const user = useAuthStore((s) => s.user)
  const lookups = useTabExpLookups('daily')

  const [savedId, setSavedId] = useState<number | null>(null)
  const [workingIdd, setWorkingIdd] = useState<number>(idd)
  const [master, setMaster] = useState<MasterForm>(() => blankMaster(idd, 0, idd, 0))
  const [subs, setSubs] = useState<ExpDailySubDetailDTO[]>([])

  const [detailLoading, setDetailLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [subSaving, setSubSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [subForm, setSubForm] = useState<DailySubForm | null>(null)
  const [editingSubId, setEditingSubId] = useState<number | null>(null)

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

  // Create the category when it is not found in the lookup list
  const handleCreateCategory = async (term: string): Promise<number> => {
    const created = await createExpDailyCategory({ category: toTitleCase(term) })
    extraCatsRef.current = [...extraCatsRef.current, created]
    setExtraCats(extraCatsRef.current)
    return created.idCategory ?? 0
  }

  // -- Reset / preload when the sheet opens --------
  useEffect(() => {
    setCatOpen(false)
    if (!isOpen) return
    let cancelled = false
    setError(null)
    setSubForm(null)
    setEditingSubId(null)

    if (!initialDailyId) {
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
      return
    }

    setDetailLoading(true)
    void (async () => {
      try {
        const detail = await getExpDailyDetail(initialDailyId)
        if (cancelled) return
        setSavedId(detail.idDaily)
        setWorkingIdd(detail.idd)
        setMaster({
          idCategory: detail.idCategory,
          idSupplier: detail.idSupplier,
          idCashier: detail.idCashier,
          idPaid: detail.idPaid,
          billNo: detail.billNo ?? '',
          vat: detail.vat,
          amount: detail.amount,
          vAmount: detail.vAmount,
          discount: detail.discount,
          total: detail.total,
          paid: detail.paid,
          balance: detail.balance,
          finalized: detail.finalized !== 0,
        })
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
  }, [isOpen, initialDailyId, idd])

  // -- Refresh helpers --------
  const refreshDetail = useCallback(async (id: number) => {
    const detail: ExpDailyDetailDTO = await getExpDailyDetail(id)
    setMaster((prev) => ({
      ...prev,
      idCategory: detail.idCategory,
      idSupplier: detail.idSupplier,
      idCashier: detail.idCashier,
      idPaid: detail.idPaid,
      billNo: detail.billNo ?? '',
      vat: detail.vat,
      amount: detail.amount,
      vAmount: detail.vAmount,
      discount: detail.discount,
      total: detail.total,
      paid: detail.paid,
      balance: detail.balance,
      finalized: detail.finalized !== 0,
    }))
    setSubs(await getExpDailySubs(id))
  }, [])

  // -- Save master --------
  const handleSaveMaster = async () => {
    if (!master.idSupplier) {
      setError('Please select a supplier')
      return
    }
    try {
      setSaving(true)
      setError(null)
      const total = master.amount - master.discount + master.vAmount
      const balance = total - master.paid

      if (savedId !== null) {
        await updateExpDaily(savedId, {
          idd: workingIdd,
          idCategory: master.idCategory || null,
          idSupplier: master.idSupplier,
          idPaid: master.idPaid,
          idCashier: master.idCashier,
          billNo: master.billNo || null,
          discount: master.discount,
          paid: master.paid,
          vat: master.vat,
          total,
          balance,
          finalized: master.finalized ? 1 : 0,
        })
        await refreshDetail(savedId)
      } else {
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
        setSavedId(created.idDaily)
        setMaster((prev) => ({
          ...prev,
          amount: created.amount,
          vAmount: created.vAmount,
          total: created.total,
          balance: created.balance,
        }))
        setSubs([])
      }
      onSaved()
      toast.success('Saved successfully')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save daily expense')
    } finally {
      setSaving(false)
    }
  }

  // -- Sub add / edit --------
  const handleStartAddSub = () => {
    setEditingSubId(null)
    setSubForm(blankDailySub(master.vat))
  }

  const handleStartEditSub = (sub: ExpDailySubDetailDTO) => {
    setEditingSubId(sub.idDailySub)
    setSubForm({
      idDescriptionSub: sub.idDescriptionSub,
      qty: sub.qty,
      rate: sub.rate,
      amountSub: sub.amountSub,
      vatSub: sub.vatSub,
      vAmountSub: sub.vAmountSub,
    })
  }

  const handleSaveSub = async () => {
    if (!subForm || savedId === null) return
    if (!subForm.idDescriptionSub) {
      setError('Description is required')
      return
    }
    try {
      setSubSaving(true)
      setError(null)
      if (editingSubId !== null) {
        await updateExpDailySub(editingSubId, {
          idDescriptionSub: subForm.idDescriptionSub,
          qty: subForm.qty,
          rate: subForm.rate,
          amountSub: subForm.amountSub,
          vatSub: subForm.vatSub,
          vAmountSub: subForm.vAmountSub,
        })
      } else {
        await createExpDailySub({
          idDaily: savedId,
          idDescriptionSub: subForm.idDescriptionSub,
          qty: subForm.qty,
          rate: subForm.rate,
          amountSub: subForm.amountSub,
          vatSub: subForm.vatSub,
          vAmountSub: subForm.vAmountSub,
        })
      }
      await refreshDetail(savedId)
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
    setMaster((prev) => ({ ...prev, idSupplier: id }))
  }

  const liveTotal = master.amount - master.discount + master.vAmount
  const liveBalance = liveTotal - master.paid

  return (
    /* Sheet for  Daily Expense */
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent side="bottom" className="rounded-t-lg max-h-[92vh] overflow-y-auto gap-2 px-1.5 pb-4 pt-1">
        <SheetHeader className="w-full">
          {/* Title for  Daily Expense */}
          <SheetTitle className="w-full text-center text-base">
            Daily Expense{savedId ? ` — #${savedId}` : ' — New'}
          </SheetTitle>
        </SheetHeader>

        <div className="mt-1 space-y-2">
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
              <div className="w-6 h-6 animate-spin rounded-full border-4 border-sky-600 border-t-transparent" />
            </div>
          ) : (
            <>
              {/* Card for  Master */}
              <TabSection title="Daily Expense">
                <div className="grid grid-cols-3 gap-2">
                  <TabField label="IDDate" required htmlFor="exp-mobile-daily-idd">
                    {/* Select for  IDDate */}
                    <TabSelect
                      id="exp-mobile-daily-idd"
                      value={workingIdd}
                      onChange={(v) => setWorkingIdd(Number(v))}
                      options={lookups.idMain.map((d) => ({ value: d.IDDate, label: iddOptionLabel(d.IDDate) }))}
                    />
                  </TabField>
                  <TabField label="Category">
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
                  <TabField label="Bill No">
                    {/* Input for  Bill No */}
                    <TabInput
                      value={master.billNo}
                      uppercase
                      onChange={(v) => setMaster((prev) => ({ ...prev, billNo: v }))}
                    />
                  </TabField>
                </div>

                <TabField label="Supplier" required>
                  {/* AibCombobox for  Supplier */}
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
                </TabField>

                <div className="grid grid-cols-3 gap-2">
                  <TabField label="Cashier" htmlFor="exp-mobile-daily-cashier">
                    {/* Select for  Cashier */}
                    <TabSelect
                      id="exp-mobile-daily-cashier"
                      value={master.idCashier}
                      onChange={(v) => setMaster((prev) => ({ ...prev, idCashier: Number(v) }))}
                      options={lookups.cashierResources.map((r) => ({ value: r.idResources, label: r.resourceName }))}
                      allowEmpty
                      placeholder="Select cashier"
                    />
                  </TabField>
                  <TabField label="Paid Date" htmlFor="exp-mobile-daily-paid">
                    {/* Select for  Paid Date */}
                    <TabSelect
                      id="exp-mobile-daily-paid"
                      value={master.idPaid}
                      onChange={(v) => setMaster((prev) => ({ ...prev, idPaid: Number(v) }))}
                      options={lookups.idMain.map((d) => ({ value: d.IDDate, label: iddOptionLabel(d.IDDate) }))}
                    />
                  </TabField>
                  <TabField label="VAT%">
                    {/* Input for  VAT% */}
                    <TabNumberInput
                      value={master.vat}
                      onChange={(v) => setMaster((prev) => ({ ...prev, vat: v }))}
                    />
                  </TabField>
                </div>
              </TabSection>

              {/* Card for  Amounts */}
              <TabSection title="Amounts">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <TabField label="Amount">
                    {/* Input for  Amount (read-only) */}
                    <TabNumberInput value={master.amount} onChange={() => {}} readOnly />
                  </TabField>
                  <TabField label="VAT Amt">
                    {/* Input for  VAT Amt (read-only) */}
                    <TabNumberInput value={master.vAmount} onChange={() => {}} readOnly />
                  </TabField>
                  <TabField label="Discount">
                    {/* Input for  Discount */}
                    <TabNumberInput
                      value={master.discount}
                      onChange={(v) => setMaster((prev) => ({ ...prev, discount: v }))}
                    />
                  </TabField>
                  <TabField label="Total">
                    {/* Input for  Total (read-only) */}
                    <TabNumberInput value={liveTotal} onChange={() => {}} readOnly />
                  </TabField>
                  <TabField label="Paid">
                    {/* Input for  Paid */}
                    <TabNumberInput
                      value={master.paid}
                      onChange={(v) => setMaster((prev) => ({ ...prev, paid: v }))}
                    />
                  </TabField>
                  <TabField label="Balance">
                    {/* Input for  Balance (read-only) */}
                    <TabNumberInput value={liveBalance} onChange={() => {}} readOnly />
                  </TabField>
                </div>
                <TabCheckbox
                  checked={master.finalized}
                  onChange={(checked) => setMaster((prev) => ({ ...prev, finalized: checked }))}
                  label="Finalized"
                />
              </TabSection>

              {/* Button for  Save master */}
              <button
                type="button"
                onClick={handleSaveMaster}
                disabled={saving}
                className="w-full h-11 inline-flex items-center justify-center gap-2 bg-blue-600 text-white text-base font-semibold rounded-md shadow-sm active:bg-blue-700 transition-colors disabled:opacity-50"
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
                    if (editingSubId === sub.idDailySub) return null // rendered by the edit form below
                    return (
                      <TabExpRecordCard
                        key={sub.idDailySub}
                        id={sub.idDailySub}
                        title={sub.descriptionName || `Description #${sub.idDescriptionSub}`}
                        pairs={[
                          { label: 'Qty', value: formatDecimal(sub.qty) },
                          { label: 'Rate', value: formatDecimal(sub.rate) },
                          { label: 'Amt', value: formatDecimal(sub.amountSub) },
                          { label: 'VAT%', value: formatDecimal(sub.vatSub) },
                          { label: 'VAT Amt', value: formatDecimal(sub.vAmountSub) },
                          { label: 'Total', value: formatDecimal(sub.amountSub + sub.vAmountSub) },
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

                      <TabField label="Description" required>
                        {/* Select for  Description */}
                        <TabSelect
                          value={subForm.idDescriptionSub}
                          onChange={(v) =>
                            setSubForm((prev) => (prev ? { ...prev, idDescriptionSub: Number(v) } : prev))
                          }
                          options={lookups.descriptions.map((d) => ({
                            value: d.idDescriptionSub ?? 0,
                            label: d.descriptionSub ?? `#${d.idDescriptionSub}`,
                          }))}
                          allowEmpty
                          placeholder="Select description"
                        />
                      </TabField>

                      <div className="grid grid-cols-3 gap-2">
                        <TabField label="Qty">
                          {/* Input for  Qty */}
                          <TabNumberInput
                            value={subForm.qty}
                            onChange={(v) => setSubForm((prev) => (prev ? recalcDailySub({ ...prev, qty: v }) : prev))}
                          />
                        </TabField>
                        <TabField label="Rate">
                          {/* Input for  Rate */}
                          <TabNumberInput
                            value={subForm.rate}
                            onChange={(v) => setSubForm((prev) => (prev ? recalcDailySub({ ...prev, rate: v }) : prev))}
                          />
                        </TabField>
                        <TabField label="Amount">
                          {/* Input for  Amount */}
                          <TabNumberInput
                            value={subForm.amountSub}
                            onChange={(v) => setSubForm((prev) => (prev ? recalcDailySubAmount(prev, v) : prev))}
                          />
                        </TabField>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <TabField label="VAT%">
                          {/* Input for  VAT% */}
                          <TabNumberInput
                            value={subForm.vatSub}
                            onChange={(v) => setSubForm((prev) => (prev ? recalcDailySub({ ...prev, vatSub: v }) : prev))}
                          />
                        </TabField>
                        <TabField label="VAT Amt">
                          {/* Input for  VAT Amt (read-only) */}
                          <TabNumberInput value={subForm.vAmountSub} onChange={() => {}} readOnly />
                        </TabField>
                        <TabField label="Total">
                          {/* Input for  Total (read-only) */}
                          <TabNumberInput value={dailySubTotal(subForm)} onChange={() => {}} readOnly />
                        </TabField>
                      </div>

                      <div className="flex gap-2 pt-1">
                        {/* Button for  Cancel Sub */}
                        <button
                          type="button"
                          onClick={() => {
                            setSubForm(null)
                            setEditingSubId(null)
                          }}
                          disabled={subSaving}
                          className="flex-1 h-11 px-4 border border-gray-300 rounded-md text-base text-gray-700 active:bg-gray-100 transition-colors disabled:opacity-50"
                        >
                          Cancel
                        </button>
                        {/* Button for  Save Sub */}
                        <button
                          type="button"
                          onClick={handleSaveSub}
                          disabled={subSaving}
                          className="flex-1 h-11 px-4 bg-blue-600 text-white rounded-md text-base font-semibold shadow-sm active:bg-blue-700 transition-colors disabled:opacity-50"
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
                      className="w-full h-11 inline-flex items-center justify-center gap-1 border border-blue-300 bg-blue-50 text-blue-600 text-base font-semibold rounded-md active:bg-blue-100 transition-colors"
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
                className="w-full h-11 inline-flex items-center justify-center gap-2 border border-gray-300 text-base font-semibold rounded-md shadow-sm active:bg-gray-100 transition-colors"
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
