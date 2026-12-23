//#region web/src/features/Work/WorkOrder/Tab/TabWorkOrderWorkExpSheet.tsx
/**
 * TabWorkOrderWorkExpSheet — Combined bottom sheet for work products + work expenses
 * on mobile (opened by double-tapping the Work Exp tile).
 * Two internal tabs keep the existing touch-optimized cards and stacked add forms:
 *   Products → searchable AibComboProduct (tap card → edit form)
 *   Expenses → native selects (tap card → edit form)
 * Routes through the parent handleCreate/handleUpdate/handleDeleteWorkProduct and
 * handleCreate/handleUpdate/handleDeleteWorkWorkSubExpense.
 * Replaces the former TabWorkOrderWProdSheet + TabWorkOrderWExpSheet pair.
 * Opens with the Products tab's add form already expanded (cards stay above it), ready for
 * entry; switching tabs opens that tab's add form.
 *
 * Hierarchy:
 *   Sheet (bottom, max 92vh, sky tint)
 *     ├─ Header   → "Work Exp" heading + "ID : <id> - <customerName>" subheading
 *     │              + Amount (top-left) | IDProduct/IDExpense (top-center) | Payment (top-right)
 *     ├─ Tabs     → Products (n) | Expenses (n) (tap → opens that tab's add form)
 *     └─ Content
 *         ├─ Products tab → product cards (empty state | view card | edit card)
 *         │   └─ Add form → Product (AibComboProduct)
 *         │       ├─ Row 1  → Qty | Rate | Amount (computed, read-only)
 *         │       └─ Actions → Cancel | Save Product
 *         └─ Expenses tab → expense cards (empty state | view card | edit card)
 *             └─ Add form
 *                 ├─ Row 1  → Supplier | Description
 *                 ├─ Row 2  → Paid Date | Cashier
 *                 │           (Paid Date defaults to the current user's IDP; Cashier
 *                 │            defaults to the current user's idCashier and is locked;
 *                 │            double-click the Cashier select to unlock)
 *                 ├─ Row 3  → Expense | Paid
 *                 └─ Actions → Cancel | Save Expense
 *
 * Enter chains:
 *   Products → Product → Qty → Rate → Save Product
 *   Expenses → Supplier → Description → Paid Date → Cashier → Expense → Paid → Save Expense
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useCallback, useEffect, useRef, useState } from 'react'
import { Coins, CreditCard, Pencil, Plus } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Badge } from '@/components/ui/badge'
import { useAuthStore } from '../../../Auth'
import { AibComboProduct, type AibComboProductOption } from '@/core/AibComponents/AibCombobox'
import type { WorkProductDTO, WorkWorkSubExpenseDTO, WorkIDMainDTO } from '../../Work.types'
import type { ComResourceDTO } from '@/features/Com/Resources/Resources.types'
import type { ComSupplierDTO } from '@/features/Com/Supplier/Supplier.types'
import { formatDecimal } from '@/core/lib/Aib.utils'
import { getProdMarginProducts, getProdMarginProductByIdProduct } from '@/features/Prod/Prod.api'

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface TabWorkOrderWorkExpSheetProps {
  isOpen: boolean
  onClose: () => void
  workOrderId: number | null
  customerName?: string
  products: WorkProductDTO[]
  expenses: WorkWorkSubExpenseDTO[]
  idMain: WorkIDMainDTO[]
  allResources: ComResourceDTO[]
  suppliers: ComSupplierDTO[]
  onOpenAmount?: () => void
  onOpenPayment?: () => void
  onUpdateWorkProduct: (id: number, data: any) => void
  onCreateWorkProduct: (data: any) => void
  onDeleteWorkProduct: (id: number) => void
  onUpdateWorkWorkSubExpense: (id: number, data: any) => void
  onCreateWorkWorkSubExpense: (data: any) => void
  onDeleteWorkWorkSubExpense: (id: number) => void
}

type WorkExpTab = 'products' | 'expenses'

// -------------------------------------------------------------------------------
// -- TabWorkOrderWorkExpSheet ---------------------------------------------------
// -------------------------------------------------------------------------------

export function TabWorkOrderWorkExpSheet({
  isOpen,
  onClose,
  workOrderId,
  customerName = '',
  products,
  expenses,
  idMain,
  allResources,
  suppliers,
  onOpenAmount,
  onOpenPayment,
  onUpdateWorkProduct,
  onCreateWorkProduct,
  onDeleteWorkProduct,
  onUpdateWorkWorkSubExpense,
  onCreateWorkWorkSubExpense,
  onDeleteWorkWorkSubExpense,
}: TabWorkOrderWorkExpSheetProps) {
  // -----------------------------------------------------------------------------
  // -- Local state: active tab + product edit/add -------------------------------
  // -----------------------------------------------------------------------------

  const [activeTab, setActiveTab] = useState<WorkExpTab>('products')

  // Product edit state
  const [editingProductId, setEditingProductId] = useState<number | null>(null)
  const [editProductData, setEditProductData] = useState<Partial<WorkProductDTO>>({})

  // Product add state
  const [isAddingProduct, setIsAddingProduct] = useState(false)
  const [newProductData, setNewProductData] = useState<Partial<WorkProductDTO>>({})

  // Product options (searchable)
  const [productOptions, setProductOptions] = useState<AibComboProductOption[]>([])
  const loadedProductIdsRef = useRef<Set<number>>(new Set())

  // -----------------------------------------------------------------------------
  // -- Local state: expense edit/add + numeric focus ----------------------------
  // -----------------------------------------------------------------------------

  // Expense edit state
  const [editingExpenseId, setEditingExpenseId] = useState<number | null>(null)
  const [editExpenseData, setEditExpenseData] = useState<Partial<WorkWorkSubExpenseDTO>>({})

  // Expense add state
  const [isAddingExpense, setIsAddingExpense] = useState(false)
  const [newExpenseData, setNewExpenseData] = useState<Partial<WorkWorkSubExpenseDTO>>({})

  // Focus state (format numeric fields with 2 decimals when not editing)
  const [numFocus, setNumFocus] = useState<string | null>(null)

  // Cashier: defaults to the logged-in user's idCashier (set after login) and
  // stays locked until the Cashier select is double-clicked.
  const { user } = useAuthStore()
  const defaultCashier = user?.idCashier ?? 0
  const [cashierLocked, setCashierLocked] = useState(true)

  // Paid Date defaults to the logged-in user's IDP (rail user panel), falling
  // back to the first IDMain entry.
  const defaultPaidDate = user?.idp ?? (idMain.length > 0 ? idMain[0].IDDate : 0)

  // -----------------------------------------------------------------------------
  // -- Effect: reset form state on open / close / order change ------------------
  // -----------------------------------------------------------------------------

  // Open the sheet with the Products tab's add form ready; reset on close / order change
  useEffect(() => {
    if (isOpen) {
      setActiveTab('products')
      setEditingProductId(null)
      setEditProductData({})
      setIsAddingProduct(true)
      setNewProductData({ idWork: workOrderId ?? 0, idProduct: 0, qty: 1, pRate: 0, mRate: 0, pAmount: 0 })
      setEditingExpenseId(null)
      setEditExpenseData({})
      setIsAddingExpense(false)
      setNewExpenseData({})
      setNumFocus(null)
      handleProductSearch('')
    } else {
      setActiveTab('products')
      setEditingProductId(null)
      setEditProductData({})
      setIsAddingProduct(false)
      setNewProductData({})
      setEditingExpenseId(null)
      setEditExpenseData({})
      setIsAddingExpense(false)
      setNewExpenseData({})
      setNumFocus(null)
    }
  }, [isOpen, workOrderId])

  // -----------------------------------------------------------------------------
  // -- Products: search + load existing names -----------------------------------
  // -----------------------------------------------------------------------------

  const handleProductSearch = useCallback(async (searchTerm: string) => {
    try {
      const result = await getProdMarginProducts(searchTerm || undefined)
      const newOptions: AibComboProductOption[] = result.map((p) => ({
        value: p.idP,
        label: p.description ?? `#${p.idP}`,
        data: {
          idProduct: p.idProduct,
          idP: p.idP,
          barcode: p.barcode,
          description: p.description,
          mRate: p.mRate,
          pRate: p.pRate,
          sRate: p.sRate,
        },
      }))
      setProductOptions((prev) => {
        const existingIds = new Set(prev.map((o) => o.value))
        const uniqueNew = newOptions.filter((o) => !existingIds.has(o.value))
        return [...prev, ...uniqueNew]
      })
    } catch (err) {
      console.error('Failed to search products:', err)
    }
  }, [])

  useEffect(() => {
    const loadExistingProducts = async () => {
      const ids = [...new Set(products.map((p) => p.idProduct).filter((id) => id > 0))]
      if (ids.length === 0) return
      const toLoad = ids.filter((id) => !loadedProductIdsRef.current.has(id))
      if (toLoad.length === 0) return
      try {
        const results = await Promise.allSettled(
          toLoad.map((id) => getProdMarginProductByIdProduct(id))
        )
        const newOptions: AibComboProductOption[] = []
        results.forEach((result, idx) => {
          if (result.status === 'fulfilled' && result.value) {
            const p = result.value
            loadedProductIdsRef.current.add(toLoad[idx])
            newOptions.push({
              value: p.idP,
              label: p.description ?? `#${p.idP}`,
              data: {
                idProduct: p.idProduct,
                idP: p.idP,
                barcode: p.barcode,
                description: p.description,
                mRate: p.mRate,
                pRate: p.pRate,
                sRate: p.sRate,
              },
            })
          }
        })
        if (newOptions.length > 0) {
          setProductOptions((prev) => [...prev, ...newOptions])
        }
      } catch (err) {
        console.error('Failed to load existing products:', err)
      }
    }
    loadExistingProducts()
  }, [products])

  // -----------------------------------------------------------------------------
  // -- Helpers: product id accessor + product name lookup -----------------------
  // -----------------------------------------------------------------------------

  const getProductId = (product: WorkProductDTO): number => product.idWorkProduct ?? 0

  const getProductName = (idProduct?: number): string => {
    const opt = productOptions.find((o) => o.data?.idProduct === idProduct)
    return opt?.data?.description ? String(opt.data.description) : `#${String(idProduct)}`
  }

  // -----------------------------------------------------------------------------
  // -- Handlers: product add ----------------------------------------------------
  // -----------------------------------------------------------------------------

  const handleStartAddProduct = () => {
    setEditingProductId(null)
    setEditProductData({})
    setIsAddingProduct(true)
    setNewProductData({ idWork: workOrderId ?? 0, idProduct: 0, qty: 1, pRate: 0, mRate: 0, pAmount: 0 })
    handleProductSearch('')
  }

  const handleCancelAddProduct = () => {
    setIsAddingProduct(false)
    setNewProductData({})
  }

  const handleSaveNewProduct = () => {
    if ((newProductData.idProduct ?? 0) <= 0) return
    onCreateWorkProduct({
      idWork: workOrderId ?? 0,
      idProduct: newProductData.idProduct,
      qty: newProductData.qty ?? 1,
      pRate: newProductData.pRate ?? 0,
      mRate: newProductData.mRate ?? 0,
      pAmount: newProductData.pAmount ?? 0,
    })
    // Continuous entry: keep the add form open with a fresh template
    handleStartAddProduct()
  }

  // -----------------------------------------------------------------------------
  // -- Handlers: product edit ---------------------------------------------------
  // -----------------------------------------------------------------------------

  const handleStartEditProduct = (product: WorkProductDTO) => {
    setIsAddingProduct(false)
    setNewProductData({})
    setEditingProductId(getProductId(product))
    setEditProductData({ ...product })
    handleProductSearch('')
  }

  const handleCancelEditProduct = () => {
    setEditingProductId(null)
    setEditProductData({})
  }

  const handleSaveProduct = () => {
    if (!editingProductId) return
    onUpdateWorkProduct(editingProductId, {
      idProduct: editProductData.idProduct,
      qty: editProductData.qty,
      pRate: editProductData.pRate,
      mRate: editProductData.mRate,
      pAmount: editProductData.pAmount,
    })
    handleCancelEditProduct()
  }

  // -----------------------------------------------------------------------------
  // -- Helpers: expense id accessor, cashier list, labels -----------------------
  // -----------------------------------------------------------------------------

  const getExpenseId = (expense: WorkWorkSubExpenseDTO): number => expense.idWorkExpense ?? 0

  // Cashier options: Cashier-flagged resources + the current user's own resource
  const cashierResources = allResources.filter((r) => r.Cashier === 1 || r.idResources === defaultCashier)

  const getSupplierName = (idSupplier?: number): string => {
    const s = suppliers.find((x) => x.idSupplier === idSupplier)
    return s?.supplierName || `${s?.firstName ?? ''} ${s?.lastName ?? ''}`.trim() || '-'
  }

  const getCashierName = (idCashier?: number): string => {
    return cashierResources.find((r) => r.idResources === idCashier)?.resourceName ?? '-'
  }

  const getIdPaidLabel = (idPaid: number): string => {
    const s = String(idPaid ?? '')
    if (s.length !== 8) return s
    return `${s.slice(6, 8)}/${s.slice(4, 6)}/${s.slice(2, 4)}`
  }

  const numValue = (key: string, data: Partial<WorkWorkSubExpenseDTO>, field: keyof WorkWorkSubExpenseDTO) =>
    numFocus === key ? (data[field] ?? 0) : Number(data[field] ?? 0).toFixed(2)

  // -----------------------------------------------------------------------------
  // -- Handlers: expense add (Paid Date defaults to the user's IDP, Cashier to the user) --
  // -----------------------------------------------------------------------------

  const handleStartAddExpense = () => {
    setEditingExpenseId(null)
    setEditExpenseData({})
    setIsAddingExpense(true)
    setCashierLocked(true)
    setNewExpenseData({
      idWork: workOrderId ?? 0,
      idd: idMain.length > 0 ? idMain[0].IDDate : 0,
      idPaid: defaultPaidDate,
      idLogin: 0,
      idCashier: defaultCashier,
      idSupplier: suppliers[0]?.idSupplier ?? 0,
      expDescription: '',
      work_Exp: 0,
      work_ExpPaid: 0,
    })
  }

  const handleCancelAddExpense = () => {
    setIsAddingExpense(false)
    setNewExpenseData({})
  }

  const handleSaveNewExpense = () => {
    if (!newExpenseData.idSupplier) return
    onCreateWorkWorkSubExpense({ ...newExpenseData })
    // Continuous entry: keep the add form open with a fresh template
    handleStartAddExpense()
  }

  // -----------------------------------------------------------------------------
  // -- Handlers: expense edit ---------------------------------------------------
  // -----------------------------------------------------------------------------

  const handleStartEditExpense = (expense: WorkWorkSubExpenseDTO) => {
    setIsAddingExpense(false)
    setNewExpenseData({})
    setCashierLocked(true)
    setEditingExpenseId(getExpenseId(expense))
    setEditExpenseData({ ...expense })
  }

  const handleCancelEditExpense = () => {
    setEditingExpenseId(null)
    setEditExpenseData({})
  }

  const handleSaveExpense = () => {
    if (!editingExpenseId) return
    onUpdateWorkWorkSubExpense(editingExpenseId, {
      idPaid: editExpenseData.idPaid,
      idCashier: editExpenseData.idCashier,
      idSupplier: editExpenseData.idSupplier,
      expDescription: editExpenseData.expDescription,
      work_Exp: editExpenseData.work_Exp,
      work_ExpPaid: editExpenseData.work_ExpPaid,
    })
    handleCancelEditExpense()
  }

  // -----------------------------------------------------------------------------
  // -- Handler: tab switch (opens that tab's add form, clears the other tab) ----
  // -----------------------------------------------------------------------------

  const handleSelectTab = (tab: WorkExpTab) => {
    if (tab === activeTab) return
    setActiveTab(tab)
    if (tab === 'products') {
      setEditingExpenseId(null)
      setEditExpenseData({})
      setIsAddingExpense(false)
      setNewExpenseData({})
      setNumFocus(null)
      handleStartAddProduct()
    } else {
      setEditingProductId(null)
      setEditProductData({})
      setIsAddingProduct(false)
      setNewProductData({})
      handleStartAddExpense()
    }
  }

  // -----------------------------------------------------------------------------
  // -- Render helpers: shared input styles --------------------------------------
  // -----------------------------------------------------------------------------

  // Product fields (blue) — compact, tinted
  const inputClass = 'w-full h-9 px-2 border border-blue-200 rounded-md text-base bg-blue-50/40 text-gray-900 text-center focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400'
  const noSpinClass = `${inputClass} [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`

  // Expense fields (amber) — compact, tinted
  const expInputClass = 'w-full h-9 px-2 border border-amber-200 rounded-md text-base bg-amber-50/40 text-gray-900 text-center focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400'
  const expSelectClass = 'w-full h-9 px-2 border border-amber-200 rounded-md text-base bg-amber-50/40 text-gray-900 text-center focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400'
  const expNoSpinClass = `${expInputClass} [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`

  // -----------------------------------------------------------------------------
  // -- Enter chain: focus the next field ----------------------------------------
  // -----------------------------------------------------------------------------

  const focusField = (id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    const field = el instanceof HTMLInputElement || el instanceof HTMLSelectElement
      ? el
      : (el.querySelector('input, select, textarea') as HTMLInputElement | HTMLSelectElement | null)
    if (!field) return
    field.focus()
    // Enter / Tab navigation selects the value so the next keystroke overtypes it.
    // A tap never reaches focusField, so no Cut/Copy toolbar is raised.
    if (field instanceof HTMLInputElement) field.select()
  }

  const handleEnter = (e: React.KeyboardEvent, nextId: string) => {
    if (e.key !== 'Enter') return
    e.preventDefault()
    focusField(nextId)
  }

  // ArrowDown opens the native dropdown, Enter moves to the next field
  const handleSelectKeyDown = (e: React.KeyboardEvent<HTMLSelectElement>, nextId: string) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      try {
        e.currentTarget.showPicker?.()
      } catch {
        // showPicker may be unsupported/blocked — fall back to the native ArrowDown
      }
      return
    }
    handleEnter(e, nextId)
  }

  // -----------------------------------------------------------------------------
  // -- Shared product form fields (add + edit) ----------------------------------
  // -----------------------------------------------------------------------------

  const renderProductFields = (
    data: Partial<WorkProductDTO>,
    setData: React.Dispatch<React.SetStateAction<Partial<WorkProductDTO>>>,
    focusKeyPrefix: string,
  ) => (
    <div className="space-y-2">
      {/* Label for  Product */}
      <label className="block text-sm font-semibold text-blue-700 text-center">Product</label>
      {/* AibComboProduct for  Product */}
      <AibComboProduct
        className="w-full"
        placeholder="Search products..."
        value={data.idProduct && data.idProduct > 0 ? data.idProduct : undefined}
        options={productOptions}
        onSearch={handleProductSearch}
        onSelectEnter={() => focusField(`${focusKeyPrefix}-qty`)}
        onProductSelect={(productData) => {
          setData((prev) => ({
            ...prev,
            idProduct: productData.idProduct,
            pRate: productData.mRate ?? 0,
            pAmount: (productData.mRate ?? 0) * (prev.qty ?? 1),
          }))
        }}
      />

      {/* Card for  Qty + Rate + Amount (same line) */}
      <div className="grid grid-cols-3 gap-1.5">
        {/* Card for  Qty field */}
        <div>
          {/* Label for  Qty */}
          <label className="block text-sm font-semibold text-blue-700 text-center">Qty</label>
          {/* Input for  Qty */}
          <input
            id={`${focusKeyPrefix}-qty`}
            type="number"
            inputMode="decimal"
            step="0.01"
            value={data.qty ?? 1}
            onChange={(e) =>
              setData((prev) => ({
                ...prev,
                qty: Number(e.target.value),
                pAmount: (prev.pRate ?? 0) * Number(e.target.value),
              }))
            }
            onKeyDown={(e) => handleEnter(e, `${focusKeyPrefix}-rate`)}
            className={noSpinClass}
          />
        </div>
        {/* Card for  Rate field */}
        <div>
          {/* Label for  Rate */}
          <label className="block text-sm font-semibold text-blue-700 text-center">Rate</label>
          {/* Input for  Rate (PRate) */}
          <input
            id={`${focusKeyPrefix}-rate`}
            type="number"
            inputMode="decimal"
            step="0.01"
            value={data.pRate ?? 0}
            onChange={(e) =>
              setData((prev) => ({
                ...prev,
                pRate: Number(e.target.value),
                pAmount: Number(e.target.value) * (prev.qty ?? 1),
              }))
            }
            onKeyDown={(e) => handleEnter(e, `${focusKeyPrefix}-save`)}
            className={noSpinClass}
          />
        </div>
        {/* Card for  Amount field */}
        <div>
          {/* Label for  Amount */}
          <label className="block text-sm font-semibold text-blue-700 text-center">Amount</label>
          {/* Card for  Amount (PAmount, computed, read-only) */}
          <div className="flex h-9 items-center justify-center rounded-md border border-blue-200 bg-blue-100/60 px-1 text-sm font-bold text-blue-800 tabular-nums">
            {formatDecimal(data.pAmount ?? 0)}
          </div>
        </div>
      </div>
    </div>
  )

  // -----------------------------------------------------------------------------
  // -- Shared expense form fields (add + edit) ----------------------------------
  // -----------------------------------------------------------------------------

  const renderExpenseFields = (
    data: Partial<WorkWorkSubExpenseDTO>,
    setData: React.Dispatch<React.SetStateAction<Partial<WorkWorkSubExpenseDTO>>>,
    focusKeyPrefix: string,
  ) => (
    <div className="space-y-2">
      {/* Card for  Supplier + Description (same line) */}
      <div className="grid grid-cols-2 gap-1.5">
        {/* Card for  Supplier field */}
        <div>
          {/* Label for  Supplier */}
          <label className="block text-sm font-semibold text-amber-700 text-center">Supplier</label>
          {/* Select for  Supplier (IDSupplier) */}
          <select
            id={`${focusKeyPrefix}-supplier`}
            value={data.idSupplier ?? ''}
            onChange={(e) => setData((prev) => ({ ...prev, idSupplier: Number(e.target.value) }))}
            onKeyDown={(e) => handleSelectKeyDown(e, `${focusKeyPrefix}-description`)}
            className={expSelectClass}
          >
            <option value={0}>-</option>
            {suppliers.map((s) => (
              <option key={s.idSupplier} value={s.idSupplier}>
                {s.supplierName || `${s.firstName ?? ''} ${s.lastName ?? ''}`.trim() || `#${s.idSupplier}`}
              </option>
            ))}
          </select>
        </div>
        {/* Card for  Description field */}
        <div>
          {/* Label for  Description */}
          <label className="block text-sm font-semibold text-amber-700 text-center">Description</label>
          {/* Input for  Description */}
          <input
            id={`${focusKeyPrefix}-description`}
            type="text"
            value={data.expDescription ?? ''}
            onChange={(e) => setData((prev) => ({ ...prev, expDescription: e.target.value }))}
            onKeyDown={(e) => handleEnter(e, `${focusKeyPrefix}-paidDate`)}
            className={expInputClass}
          />
        </div>
      </div>

      {/* Card for  Paid Date + Cashier (same line) */}
      <div className="grid grid-cols-2 gap-1.5">
        {/* Card for  Paid Date field */}
        <div>
          {/* Label for  Paid Date */}
          <label className="block text-sm font-semibold text-amber-700 text-center">Paid Date</label>
          {/* Select for  Paid Date (IDPaid) */}
          <select
            id={`${focusKeyPrefix}-paidDate`}
            value={data.idPaid ?? ''}
            onChange={(e) => setData((prev) => ({ ...prev, idPaid: Number(e.target.value) }))}
            onKeyDown={(e) => handleSelectKeyDown(e, `${focusKeyPrefix}-cashier`)}
            className={expSelectClass}
          >
            {idMain.map((record) => {
              const s = String(record.IDDate)
              return (
                <option key={record.IDDate} value={record.IDDate}>
                  {s.slice(6, 8)}/{s.slice(4, 6)}/{s.slice(2, 4)}
                </option>
              )
            })}
            {/* Option for  Current Paid Date when it is not in the IDMain list (e.g. user IDP fallback) */}
            {data.idPaid && !idMain.some((record) => record.IDDate === data.idPaid) ? (
              <option value={data.idPaid}>{getIdPaidLabel(data.idPaid)}</option>
            ) : null}
          </select>
        </div>
        {/* Card for  Cashier field */}
        <div>
          {/* Label for  Cashier */}
          <label className="block text-sm font-semibold text-amber-700 text-center">Cashier</label>
          {/* Select for  Cashier (IDCashier, locked to the current user; double-click unlocks) */}
          <select
            id={`${focusKeyPrefix}-cashier`}
            value={data.idCashier ?? ''}
            title={cashierLocked ? 'Locked to the current user — double-click to change' : 'Cashier unlocked'}
            onMouseDown={(e) => { if (cashierLocked) e.preventDefault() }}
            onDoubleClick={() => setCashierLocked(false)}
            onChange={(e) => {
              if (cashierLocked) return
              setData((prev) => ({ ...prev, idCashier: Number(e.target.value) }))
            }}
            onKeyDown={(e) => {
              if (cashierLocked && (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === ' ')) {
                e.preventDefault()
                return
              }
              handleSelectKeyDown(e, `${focusKeyPrefix}-exp`)
            }}
            className={`${expSelectClass} ${cashierLocked ? 'bg-gray-100 text-gray-600' : ''}`}
          >
            <option value={0}>-</option>
            {cashierResources.map((r) => (
              <option key={r.idResources} value={r.idResources}>{r.resourceName}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Card for  Expense + Paid (same line) */}
      <div className="grid grid-cols-2 gap-1.5">
        {/* Card for  Expense field */}
        <div>
          {/* Label for  Expense */}
          <label className="block text-sm font-semibold text-amber-700 text-center">Expense</label>
          {/* Input for  Expense (Work_Exp) */}
          <input
            id={`${focusKeyPrefix}-exp`}
            type="number"
            inputMode="decimal"
            step="0.01"
            value={numValue(`${focusKeyPrefix}-exp`, data, 'work_Exp')}
            onFocus={() => setNumFocus(`${focusKeyPrefix}-exp`)}
            onBlur={() => setNumFocus(null)}
            onKeyDown={(e) => handleEnter(e, `${focusKeyPrefix}-paid`)}
            onChange={(e) => setData((prev) => ({ ...prev, work_Exp: Number(e.target.value) }))}
            className={expNoSpinClass}
          />
        </div>
        {/* Card for  Paid field */}
        <div>
          {/* Label for  Paid */}
          <label className="block text-sm font-semibold text-amber-700 text-center">Paid</label>
          {/* Input for  Paid (Work_ExpPaid) */}
          <input
            id={`${focusKeyPrefix}-paid`}
            type="number"
            inputMode="decimal"
            step="0.01"
            value={numValue(`${focusKeyPrefix}-paid`, data, 'work_ExpPaid')}
            onFocus={() => setNumFocus(`${focusKeyPrefix}-paid`)}
            onBlur={() => setNumFocus(null)}
            onKeyDown={(e) => handleEnter(e, `${focusKeyPrefix}-save`)}
            onChange={(e) => setData((prev) => ({ ...prev, work_ExpPaid: Number(e.target.value) }))}
            className={expNoSpinClass}
          />
        </div>
      </div>
    </div>
  )

  return (
    /* Sheet for  Work Exp (products + expenses) */
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent side="bottom" className="rounded-t-2xl max-h-[92vh] overflow-y-auto gap-1 px-1.5 pb-4 pt-1 bg-gradient-to-b from-sky-50 to-white border-t-2 border-t-sky-500">
        {/* ======================================================================== */}
        {/* Header — title + subheading + quick actions + active id                   */}
        {/* ======================================================================== */}
        {/* Card for  Sheet header */}
        <SheetHeader className="w-full">
          {/* Sheet for  Work Exp (heading + work/customer subheading) */}
          <SheetTitle className="w-full text-center text-lg font-bold text-sky-800">
            Work Exp
          </SheetTitle>
          {/* Subheading for  Work id + Customer name */}
          <p className="mx-auto w-fit rounded-full bg-sky-100 px-3 py-0.5 text-sm font-medium text-sky-700">
            {workOrderId ? `ID : ${workOrderId}` : ''}{customerName ? ` - ${customerName}` : ''}
          </p>

          {/* Card for  Quick actions (Amount left | active id center | Payment right) */}
          <div className="mt-1 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            {/* Button for  Amount sheet */}
            <button
              onClick={onOpenAmount}
              disabled={!workOrderId}
              className="inline-flex h-9 items-center justify-center gap-1.5 justify-self-start rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-sm font-semibold text-emerald-700 shadow-sm active:bg-emerald-100 disabled:opacity-50"
            >
              <Coins className="h-4 w-4" /> Amount
            </button>
            {/* Badge for  IDProduct / IDExpense (top center) */}
            <span className="whitespace-nowrap rounded-full bg-sky-100 px-3 py-0.5 text-xs font-bold text-sky-700">
              {activeTab === 'products' ? 'IDProduct' : 'IDExpense'} :{' '}
              <span className="tabular-nums text-sky-900">
                {activeTab === 'products'
                  ? (editingProductId ? `#${editingProductId}` : 'New')
                  : (editingExpenseId ? `#${editingExpenseId}` : 'New')}
              </span>
            </span>
            {/* Button for  Payment sheet */}
            <button
              onClick={onOpenPayment}
              disabled={!workOrderId}
              className="inline-flex h-9 items-center justify-center gap-1.5 justify-self-end rounded-lg border border-violet-200 bg-violet-50 px-3 text-sm font-semibold text-violet-700 shadow-sm active:bg-violet-100 disabled:opacity-50"
            >
              <CreditCard className="h-4 w-4" /> Payment
            </button>
          </div>
        </SheetHeader>

        {/* ======================================================================== */}
        {/* Tabs — Products | Expenses (tap → opens that tab's add form)             */}
        {/* ======================================================================== */}
        {/* Card for  Tabs (Products | Expenses) */}
        <div className="mt-1 grid grid-cols-2 gap-1.5">
          {/* Button for  Products tab */}
          <button
            onClick={() => handleSelectTab('products')}
            className={`h-9 rounded-lg text-sm font-semibold transition-colors ${
              activeTab === 'products'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'border border-blue-200 bg-white text-blue-600 active:bg-blue-50'
            }`}
          >
            Products ({products.length})
          </button>
          {/* Button for  Expenses tab */}
          <button
            onClick={() => handleSelectTab('expenses')}
            className={`h-9 rounded-lg text-sm font-semibold transition-colors ${
              activeTab === 'expenses'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'border border-amber-200 bg-white text-amber-600 active:bg-amber-50'
            }`}
          >
            Expenses ({expenses.length})
          </button>
        </div>

        {/* ======================================================================== */}
        {/* Content — active tab's cards (above) + add form (below)                  */}
        {/* ======================================================================== */}
        {/* Card for  Content */}
        <div className="mt-2 space-y-2">
          {activeTab === 'products' ? (
            <>
              {/* ======================================================================== */}
              {/* Product cards                                                            */}
              {/* ======================================================================== */}
              {products.length === 0 && !isAddingProduct && (
                /* Card for  Empty state (no products) */
                <div className="text-center py-8 text-gray-500">
                  <p className="text-base font-medium">No products found</p>
                </div>
              )}

              {products.map((product) => {
                const productId = getProductId(product)
                if (editingProductId === productId) {
                  // Edit card (tap product → inline form)
                  return (
                    /* Card for  Edit Product */
                    <div key={productId} className="rounded-xl border border-blue-200 bg-white p-2.5 shadow-sm space-y-2">
                      {renderProductFields(editProductData, setEditProductData, 'prod-edit')}
                      <div className="flex gap-1.5 pt-1">
                        {/* Button for Cancel Edit */}
                        <button
                          onClick={handleCancelEditProduct}
                          className="flex-1 h-12 px-2 rounded-lg border border-gray-200 bg-white text-base font-medium text-gray-600 active:bg-gray-50 transition-colors"
                        >
                          Cancel
                        </button>
                        {/* Button for Save Product */}
                        <button
                          id="prod-edit-save"
                          onClick={handleSaveProduct}
                          className="flex-1 h-12 px-2 rounded-lg bg-blue-600 text-white text-base font-semibold shadow-sm active:bg-blue-700 transition-colors"
                        >
                          Save Product
                        </button>
                      </div>
                    </div>
                  )
                }
                // View card
                return (
                  /* Card for  Product (tap → edit) */
                  <div
                    key={productId}
                    className="rounded-xl border border-blue-200 border-l-4 border-l-blue-500 bg-white shadow-sm overflow-hidden"
                  >
                    <div className="flex items-stretch">
                      {/* Button for Edit Product */}
                      <button
                        onClick={() => handleStartEditProduct(product)}
                        className="flex-1 min-w-0 text-left px-2 py-2 min-h-[44px] active:bg-gray-50 transition-colors"
                      >
                        {/* Card for  Product (same line) */}
                        <div className="flex items-center gap-2 min-w-0">
                          {/* Label for  Product ID badge */}
                          <Badge variant="outline" className="border-blue-200 bg-blue-100 text-blue-700 text-xs font-bold shrink-0">
                            #{product.idProduct}
                          </Badge>
                          {/* Label for  Product name chip */}
                          <span className="text-sm font-bold text-gray-900 truncate">
                            {getProductName(product.idProduct)}
                          </span>
                        </div>
                        {/* Card for  Qty + Rate + Amount (next line) */}
                        <div className="mt-1 flex items-center justify-between gap-1 text-[11px] tabular-nums">
                          {/* Card for  Qty summary */}
                          <div className="flex items-center gap-1">
                            {/* Label for  Qty caption */}
                            <span className="font-bold text-gray-600">Qty :</span>
                            {/* Label for  Qty value */}
                            <span className="font-bold text-gray-900">{formatDecimal(product.qty)}</span>
                          </div>
                          {/* Card for  Rate summary */}
                          <div className="flex items-center gap-1">
                            {/* Label for  Rate caption */}
                            <span className="font-bold text-gray-600">Rate :</span>
                            {/* Label for  Rate value */}
                            <span className="font-bold text-gray-900">{formatDecimal(product.pRate)}</span>
                          </div>
                          {/* Card for  Amount summary */}
                          <div className="flex items-center gap-1">
                            {/* Label for  Amount caption */}
                            <span className="font-bold text-gray-600">Amount :</span>
                            {/* Label for  Amount value */}
                            <span className="font-bold text-gray-900">{formatDecimal(product.pAmount)}</span>
                          </div>
                        </div>
                      </button>

                      {/* Button for Edit Product (explicit) */}
                      <button
                        onClick={() => handleStartEditProduct(product)}
                        aria-label="Edit product"
                        className="shrink-0 self-stretch px-2 min-h-[44px] flex items-center justify-center text-blue-600 active:bg-gray-50 transition-colors border-l border-gray-100"
                      >
                        <Pencil className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                )
              })}

              {/* ======================================================================== */}
              {/* Add form — Add Product button | add card                                 */}
              {/* ======================================================================== */}
              {isAddingProduct ? (
                /* Card for  Add Product */
                <div className="rounded-xl border border-blue-200 bg-white p-2.5 shadow-sm space-y-2">
                  {renderProductFields(newProductData, setNewProductData, 'prod-add')}
                  <div className="flex gap-1.5 pt-1">
                    {/* Button for Cancel Add */}
                    <button
                      onClick={handleCancelAddProduct}
                      className="flex-1 h-12 px-2 rounded-lg border border-gray-200 bg-white text-base font-medium text-gray-600 active:bg-gray-50 transition-colors"
                    >
                      Cancel
                    </button>
                    {/* Button for Save Product */}
                    <button
                      id="prod-add-save"
                      onClick={handleSaveNewProduct}
                      className="flex-1 h-12 px-2 rounded-lg bg-blue-600 text-white text-base font-semibold shadow-sm active:bg-blue-700 transition-colors"
                    >
                      Save Product
                    </button>
                  </div>
                </div>
              ) : editingProductId === null ? (
                /* Button for Add Product (mobile) */
                <button
                  onClick={handleStartAddProduct}
                  className="w-full h-12 inline-flex items-center justify-center gap-1 rounded-lg border border-blue-500 bg-gradient-to-r from-blue-500 to-cyan-600 text-white text-base font-semibold shadow-sm active:from-blue-600 active:to-cyan-700 transition-colors"
                >
                  <Plus className="w-5 h-5" /> Add Product
                </button>
              ) : null}
            </>
          ) : (
            <>
              {/* ======================================================================== */}
              {/* Expense cards                                                            */}
              {/* ======================================================================== */}
              {expenses.length === 0 && !isAddingExpense && (
                /* Card for  Empty state (no expenses) */
                <div className="text-center py-8 text-gray-500">
                  <p className="text-base font-medium">No expenses found</p>
                </div>
              )}

              {expenses.map((expense) => {
                const expenseId = getExpenseId(expense)
                if (editingExpenseId === expenseId) {
                  // Edit card (tap expense → inline form)
                  return (
                    /* Card for  Edit Expense */
                    <div key={expenseId} className="rounded-xl border border-amber-200 bg-white p-2.5 shadow-sm space-y-2">
                      {renderExpenseFields(editExpenseData, setEditExpenseData, 'exp-edit')}
                      <div className="flex gap-1.5 pt-1">
                        {/* Button for Cancel Edit */}
                        <button
                          onClick={handleCancelEditExpense}
                          className="flex-1 h-12 px-2 rounded-lg border border-gray-200 bg-white text-base font-medium text-gray-600 active:bg-gray-50 transition-colors"
                        >
                          Cancel
                        </button>
                        {/* Button for Save Expense */}
                        <button
                          id="exp-edit-save"
                          onClick={handleSaveExpense}
                          className="flex-1 h-12 px-2 rounded-lg bg-amber-600 text-white text-base font-semibold shadow-sm active:bg-amber-700 transition-colors"
                        >
                          Save Expense
                        </button>
                      </div>
                    </div>
                  )
                }
                // View card
                return (
                  /* Card for  Expense (tap → edit) */
                  <div
                    key={expenseId}
                    className="rounded-xl border border-amber-200 border-l-4 border-l-amber-500 bg-white shadow-sm overflow-hidden"
                  >
                    <div className="flex items-stretch">
                      {/* Button for Edit Expense */}
                      <button
                        onClick={() => handleStartEditExpense(expense)}
                        className="flex-1 min-w-0 text-left px-2 py-2 min-h-[44px] active:bg-gray-50 transition-colors"
                      >
                        {/* Card for  Supplier + Description (same line) */}
                        <div className="flex items-center gap-2 min-w-0">
                          {/* Label for  Supplier badge */}
                          <Badge
                            variant="outline"
                            className="border-amber-200 bg-amber-100 text-amber-700 text-xs font-bold shrink-0 truncate max-w-[45%]"
                          >
                            {getSupplierName(expense.idSupplier)}
                          </Badge>
                          {/* Label for  Description chip */}
                          <span className="text-sm font-bold text-gray-900 truncate">
                            {expense.expDescription || '_'}
                          </span>
                        </div>
                        {/* Card for  Paid Date + Cashier + Expense + Paid (next line) */}
                        <div className="mt-1 flex items-center justify-between gap-1 text-[11px] tabular-nums">
                          {/* Card for  Date summary */}
                          <div className="flex items-center gap-1">
                            {/* Label for  Date caption */}
                            <span className="font-bold text-gray-600">Date :</span>
                            {/* Label for  Date value */}
                            <span className="font-bold text-gray-900">{getIdPaidLabel(expense.idPaid)}</span>
                          </div>
                          {/* Card for  Cashier summary */}
                          <div className="flex items-center gap-1 min-w-0">
                            {/* Label for  Cashier caption */}
                            <span className="font-bold text-gray-600">Cashier :</span>
                            {/* Label for  Cashier value */}
                            <span className="font-bold text-gray-900 truncate">
                              {getCashierName(expense.idCashier)}
                            </span>
                          </div>
                          {/* Card for  Expense summary */}
                          <div className="flex items-center gap-1">
                            {/* Label for  Expense caption */}
                            <span className="font-bold text-gray-600">Exp :</span>
                            {/* Label for  Expense value */}
                            <span className="font-bold text-gray-900">{formatDecimal(expense.work_Exp)}</span>
                          </div>
                          {/* Card for  Paid summary */}
                          <div className="flex items-center gap-1">
                            {/* Label for  Paid caption */}
                            <span className="font-bold text-gray-600">Paid :</span>
                            {/* Label for  Paid value */}
                            <span className="font-bold text-gray-900">{formatDecimal(expense.work_ExpPaid)}</span>
                          </div>
                        </div>
                      </button>

                      {/* Button for Edit Expense (explicit) */}
                      <button
                        onClick={() => handleStartEditExpense(expense)}
                        aria-label="Edit expense"
                        className="shrink-0 self-stretch px-2 min-h-[44px] flex items-center justify-center text-amber-600 active:bg-gray-50 transition-colors border-l border-gray-100"
                      >
                        <Pencil className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                )
              })}

              {/* ======================================================================== */}
              {/* Add form — Add Expense button | add card                                 */}
              {/* ======================================================================== */}
              {isAddingExpense ? (
                /* Card for  Add Expense */
                <div className="rounded-xl border border-amber-200 bg-white p-2.5 shadow-sm space-y-2">
                  {renderExpenseFields(newExpenseData, setNewExpenseData, 'exp-add')}
                  <div className="flex gap-1.5 pt-1">
                    {/* Button for Cancel Add */}
                    <button
                      onClick={handleCancelAddExpense}
                      className="flex-1 h-12 px-2 rounded-lg border border-gray-200 bg-white text-base font-medium text-gray-600 active:bg-gray-50 transition-colors"
                    >
                      Cancel
                    </button>
                    {/* Button for Save Expense */}
                    <button
                      id="exp-add-save"
                      onClick={handleSaveNewExpense}
                      className="flex-1 h-12 px-2 rounded-lg bg-amber-600 text-white text-base font-semibold shadow-sm active:bg-amber-700 transition-colors"
                    >
                      Save Expense
                    </button>
                  </div>
                </div>
              ) : editingExpenseId === null ? (
                /* Button for Add Expense (mobile) */
                <button
                  onClick={handleStartAddExpense}
                  className="w-full h-12 inline-flex items-center justify-center gap-1 rounded-lg border border-amber-500 bg-gradient-to-r from-amber-500 to-orange-600 text-white text-base font-semibold shadow-sm active:from-amber-600 active:to-orange-700 transition-colors"
                >
                  <Plus className="w-5 h-5" /> Add Expense
                </button>
              ) : null}
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
