//#region apps/web/src/features/Total/TotalDayDetail/TotalWork/TotalWorkSub/TotalWorkSubSheet.tsx
/**
 * WorkSubEditSheet — Right-sliding sheet form for editing/creating a Work_WorkSub item.
 *
 * Opens when user clicks the Pencil icon on a Work Sub row in WorkOrderDetailModal,
 * or the "+ Add New" button. Provides editable fields for all WorkSubDetailDTO fields,
 * plus collapsible Expense and Product sections. Creates or updates via API.
 *
 * Interactive field behaviors ported from MainWorkSubModel:
 * - Category: AibCombobox<number> with code+name search
 * - Description: Multi-select AibCombobox<number> with code+description search
 * - Qty/Rate/Amount: Linked — changing one recalculates dependent fields
 * - Discount: Double-click adds VAmount to discount
 * - VAT: % suffix indicator
 * - Live computed VAmount and Total display
 */
//#endregion

import { useEffect, useMemo, useRef, useCallback, useState } from 'react'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Pencil, Plus, Trash2, Check, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { AibInputFraction, AibInputNoSpin, AibInputSpin } from '@/core/AibComponents/AibInput'
import { AibOutput } from '@/core/AibComponents/AibOutput'
import { AibCombobox, AibComboProduct, type AibComboProductOption } from '@/core/AibComponents/AibCombobox'
import type {
  WorkSubDetailDTO,
  WorkSubExpenseDTO,
  WorkSubProductDTO,
  UpdateWorkSubInput,
  CreateWorkSubInput,
} from '../TotalWork.types'
import {
  updateWorkSub,
  createWorkSub,
  getWorkSubExpenses,
  createWorkSubExpense,
  updateWorkSubExpense,
  deleteWorkSubExpense,
  getWorkSubProducts,
  createWorkSubProduct,
  updateWorkSubProduct,
  deleteWorkSubProduct,
} from '../TotalWork.api'
import type { WorkCategoryDTO, WorkDescriptionDTO } from '../../../../Work/Work.types'
import { getProdMarginProducts, getProdMarginProductByIdProduct } from '../../../../Prod/Prod.api'
import { formatNumber } from '../../../Total.utils'

// ── Props ──────

interface WorkSubEditSheetProps {
  isOpen: boolean
  onClose: () => void
  sub: WorkSubDetailDTO | null
  categories: WorkCategoryDTO[]
  descriptions: WorkDescriptionDTO[]
  onSaved: (updatedSub: WorkSubDetailDTO) => void
}

// ── Field definitions for the form ──────

interface FormState {
  idCategory: number
  description: string             // stored DB text value
  selectedDescIds: number[]       // selected description IDs for multi-combobox
  qty: string
  rate: string
  amount: string
  discount: string
  pAmount: string
  vat: string
  vAmountSub: string              // tracked from DTO, updated as fields change
  workExp: string                 // display-only (aggregated from expenses)
  workExpPaid: string             // display-only (aggregated from expenses)
}

function subToForm(sub: WorkSubDetailDTO): FormState {
  // Parse description text back to selected IDs (same logic as MainWorkSubModel handleStartEdit)
  const descText = sub.description || ''
  const selectedIds: number[] = descText.split(',').map((d) => d.trim()).flatMap((text) => {
    // Try to match by code first (format: "CODE - Description")
    const codeMatch = text.match(/^([A-Z0-9-]+)\s*-\s*(.+)$/)
    if (codeMatch) {
      const code = codeMatch[1]
      // Note: descriptions will be passed as prop, but we can't access them here.
      // We'll resolve selectedDescIds in the useEffect when sub changes.
      return [] // Placeholder — resolved in useEffect
    }
    return [] // Placeholder — resolved in useEffect
  })
  return {
    idCategory: sub.idCategory,
    description: sub.description ?? '',
    selectedDescIds: selectedIds, // Will be properly resolved in useEffect
    qty: String(sub.qty),
    rate: String(sub.rate),
    amount: String(sub.amount),
    discount: String(sub.discount),
    pAmount: String(sub.pAmount),
    vat: String(sub.vat),
    vAmountSub: String(sub.vAmountSub),
    workExp: String(sub.workExp),
    workExpPaid: String(sub.workExpPaid),
  }
}

/**
 * Parse description text to selected description IDs using the descriptions lookup.
 * Same logic as MainWorkSubModel handleStartEdit.
 */
function parseDescToIds(descText: string, descriptions: WorkDescriptionDTO[]): number[] {
  if (!descText) return []
  return descText.split(',').map((d) => d.trim()).flatMap((text) => {
    const codeMatch = text.match(/^([A-Z0-9-]+)\s*-\s*(.+)$/)
    if (codeMatch) {
      const code = codeMatch[1]
      const match = descriptions.find((d) => d.code === code)
      if (match) return [match.idDescription]
    }
    // Fallback: match by description text
    const match = descriptions.find((d) => d.description.toLowerCase() === text.toLowerCase())
    return match ? [match.idDescription] : []
  })
}

/**
 * Join selected description IDs into a comma-separated string for DB storage.
 * Same logic as MainWorkSubModel handleSave.
 */
function joinDescIds(selectedDescIds: number[], descriptions: WorkDescriptionDTO[]): string {
  if (selectedDescIds.length === 0) return ''
  return selectedDescIds
    .map((id) => descriptions.find((d) => d.idDescription === id)?.description)
    .filter(Boolean)
    .join(', ')
}

/** Build a dirty-only patch for the PATCH endpoint. Returns null if no changes. */
function buildPatch(
  form: FormState,
  original: WorkSubDetailDTO,
  descriptions: WorkDescriptionDTO[],
): UpdateWorkSubInput | null {
  const patch: UpdateWorkSubInput = {}

  if (form.idCategory !== original.idCategory) patch.idCategory = form.idCategory

  // Build description from selectedDescIds if changed
  const joinedDesc = joinDescIds(form.selectedDescIds, descriptions)
  if (joinedDesc !== (original.description || '')) {
    patch.description = joinedDesc || null
  }

  const numericFields: { key: keyof FormState; origKey: keyof WorkSubDetailDTO; patchKey: keyof UpdateWorkSubInput }[] = [
    { key: 'qty', origKey: 'qty', patchKey: 'qty' },
    { key: 'rate', origKey: 'rate', patchKey: 'rate' },
    { key: 'amount', origKey: 'amount', patchKey: 'amount' },
    { key: 'discount', origKey: 'discount', patchKey: 'discount' },
    { key: 'pAmount', origKey: 'pAmount', patchKey: 'pAmount' },
    { key: 'vat', origKey: 'vat', patchKey: 'vat' },
    { key: 'vAmountSub', origKey: 'vAmountSub', patchKey: 'vAmountSub' },
  ]

  for (const { key, origKey, patchKey } of numericFields) {
    const parsed = parseFloat(form[key])
    if (Number.isNaN(parsed)) continue
    if (parsed !== original[origKey]) patch[patchKey] = parsed
  }

  if (Object.keys(patch).length === 0) return null
  return patch
}

// ── Component ──────

export function WorkSubEditSheet({
  isOpen,
  onClose,
  sub,
  categories,
  descriptions,
  onSaved,
}: WorkSubEditSheetProps) {
  const [form, setForm] = useState<FormState | null>(null)
  const [original, setOriginal] = useState<WorkSubDetailDTO | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveSuccess, setSaveSuccess] = useState(false)

  // Current sub data (may change after create)
  const [currentSub, setCurrentSub] = useState<WorkSubDetailDTO | null>(null)

  // Expense & Product state (loaded from API, passed down to child views)
  const [expenses, setExpenses] = useState<WorkSubExpenseDTO[]>([])
  const [products, setProducts] = useState<WorkSubProductDTO[]>([])

  // Sub detail error
  const [subDetailError, setSubDetailError] = useState<string | null>(null)

  // ── Expense inline edit state ──────
  const [expenseEditingId, setExpenseEditingId] = useState<number | null>(null)
  const [expenseEditData, setExpenseEditData] = useState<Partial<WorkSubExpenseDTO>>({})
  const [isAddingExpense, setIsAddingExpense] = useState(false)
  const [newExpenseData, setNewExpenseData] = useState<Partial<WorkSubExpenseDTO>>({})

  // ── Product inline edit state ──────
  const [productEditingId, setProductEditingId] = useState<number | null>(null)
  const [productEditData, setProductEditData] = useState<any>({})
  const [productOptions, setProductOptions] = useState<AibComboProductOption[]>([])
  const [isAddingProduct, setIsAddingProduct] = useState(false)
  const [newProductData, setNewProductData] = useState<any>({})
  const [deleteConfirmProductId, setDeleteConfirmProductId] = useState<number | null>(null)
  const editQtyRef = useRef<HTMLInputElement>(null)
  const newQtyRef = useRef<HTMLInputElement>(null)
  const newProductRef = useRef<HTMLInputElement>(null)
  const editProductRef = useRef<HTMLInputElement>(null)
  const editSaveRef = useRef<HTMLButtonElement>(null)
  const newSaveRef = useRef<HTMLButtonElement>(null)
  const loadedProductIdsRef = useRef<Set<number>>(new Set())

  // ── Reset form when sub changes ──────

  useEffect(() => {
    if (sub) {
      const base = subToForm(sub)
      // Resolve selectedDescIds using the descriptions lookup
      base.selectedDescIds = parseDescToIds(base.description, descriptions)
      setForm(base)
      setOriginal(sub)
      setCurrentSub(sub)
      setSaveError(null)
      setSaveSuccess(false)
      setExpenses([])
      setProducts([])
      setSubDetailError(null)

      // Load expenses and products if editing an existing sub
      if (sub.idWorkSub > 0) {
        loadSubDetails(sub.idWorkSub)
      }
    }
  }, [sub])

  // ── Load expenses & products ──────

  const loadSubDetails = async (idWorkSub: number) => {
    try {
      const [expData, prodData] = await Promise.all([
        getWorkSubExpenses(idWorkSub),
        getWorkSubProducts(idWorkSub),
      ])
      setExpenses(expData)
      setProducts(prodData)
    } catch (err) {
      setSubDetailError(err instanceof Error ? err.message : 'Failed to load sub details')
    }
  }

  // ── Product search ──────

  const handleProductSearch = useCallback(async (searchTerm: string) => {
    try {
      const prodResults = await getProdMarginProducts(searchTerm || undefined)
      const newOptions: AibComboProductOption[] = prodResults.map((p) => ({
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

  // ── Auto-focus effects ──────

  useEffect(() => {
    if (productEditingId !== null) {
      setTimeout(() => editQtyRef.current?.focus(), 50)
    }
  }, [productEditingId])

  useEffect(() => {
    if (isAddingProduct) {
      setTimeout(() => {
        newProductRef.current?.focus()
        handleProductSearch('')
      }, 50)
    }
  }, [isAddingProduct, handleProductSearch])

  useEffect(() => {
    if (productEditData.idProduct && productEditData.idProduct > 0) {
      setTimeout(() => editQtyRef.current?.focus(), 50)
    }
  }, [productEditData.idProduct])

  // ── Load existing product details ──────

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

  // ── Derived: dirty state ──────

  const isDirty = useMemo(() => {
    if (!form || !original) return false
    const patch = buildPatch(form, original, descriptions)
    return patch !== null && Object.keys(patch).length > 0
  }, [form, original, descriptions])

  // ── Options ──────

  /** Category options with code+name for AibCombobox. Mirrors MainWorkSubModel catOptions. */
  const catOptions = useMemo(() =>
    categories.map((c) => ({
      value: c.idCategory,
      label: `${c.code} - ${c.category}`,
      data: { code: c.code, category: c.category },
    }))
  , [categories])

  /** Description options with code+description for multi-select AibCombobox. Mirrors MainWorkSubModel descOptions. */
  const descOptions = useMemo(() =>
    descriptions.map((d) => ({
      value: d.idDescription,
      label: `${d.code} - ${d.description}`,
      data: { code: d.code, description: d.description },
    }))
  , [descriptions])

  // ── Custom combobox filters ──────

  /** Custom filter for category search by code or name. Mirrors MainWorkSubModel catCustomFilter. */
  const catCustomFilter = (option: typeof catOptions[number], searchTerm: string) => {
    const search = searchTerm.toLowerCase()
    return option.label.toLowerCase().includes(search) ||
           (option.data?.code as string)?.toLowerCase().includes(search) ||
           (option.data?.category as string)?.toLowerCase().includes(search)
  }

  /** Custom filter for description search by code or description. Mirrors MainWorkSubModel descCustomFilter. */
  const descCustomFilter = (option: typeof descOptions[number], searchTerm: string) => {
    const search = searchTerm.toLowerCase()
    return option.label.toLowerCase().includes(search) ||
           (option.data?.code as string)?.toLowerCase().includes(search) ||
           (option.data?.description as string)?.toLowerCase().includes(search)
  }

  // ── Form field updater ──────

  const updateField = (key: keyof FormState, value: string) => {
    setForm((prev) => prev ? { ...prev, [key]: value } : prev)
  }

  // ── Qty/Rate/Amount linked interactivity ──────
  // Mirrors MainWorkSubModel: changing one recalculates dependent fields

  const handleQtyChange = (val: number) => {
    setForm((prev) => {
      if (!prev) return prev
      const currentAmount = parseFloat(prev.amount) || 0
      const newRate = val !== 0 ? currentAmount / val : parseFloat(prev.rate) || 0
      const discount = parseFloat(prev.discount) || 0
      const vat = parseFloat(prev.vat) || 0
      const vAmountSub = (currentAmount - discount) * (vat / 100)
      return { ...prev, qty: String(val), rate: String(newRate), vAmountSub: String(vAmountSub) }
    })
  }

  const handleRateChange = (val: number) => {
    setForm((prev) => {
      if (!prev) return prev
      const qty = parseFloat(prev.qty) || 1
      const amount = qty * val
      const discount = parseFloat(prev.discount) || 0
      const vat = parseFloat(prev.vat) || 0
      const vAmountSub = (amount - discount) * (vat / 100)
      return { ...prev, rate: String(val), amount: String(amount), vAmountSub: String(vAmountSub) }
    })
  }

  const handleAmountChange = (val: number) => {
    setForm((prev) => {
      if (!prev) return prev
      const currentQty = parseFloat(prev.qty) || 1
      const newRate = currentQty !== 0 ? val / currentQty : parseFloat(prev.rate) || 0
      const discount = parseFloat(prev.discount) || 0
      const vat = parseFloat(prev.vat) || 0
      const vAmountSub = (val - discount) * (vat / 100)
      return { ...prev, amount: String(val), rate: String(newRate), vAmountSub: String(vAmountSub) }
    })
  }

  const handleDiscountChange = (val: number) => {
    setForm((prev) => {
      if (!prev) return prev
      const amount = parseFloat(prev.amount) || 0
      const vat = parseFloat(prev.vat) || 0
      const vAmountSub = (amount - val) * (vat / 100)
      return { ...prev, discount: String(val), vAmountSub: String(vAmountSub) }
    })
  }

  const handleVatChange = (val: number) => {
    setForm((prev) => {
      if (!prev) return prev
      const amount = parseFloat(prev.amount) || 0
      const discount = parseFloat(prev.discount) || 0
      const vAmountSub = (amount - discount) * (val / 100)
      return { ...prev, vat: String(val), vAmountSub: String(vAmountSub) }
    })
  }

  // ── Discount double-click: add VAmount to discount ──────
  // Mirrors MainWorkSubModel handleDiscountDoubleClick

  const handleDiscountDoubleClick = () => {
    setForm((prev) => {
      if (!prev) return prev
      const currentDiscount = parseFloat(prev.discount) || 0
      const currentVAmount = parseFloat(prev.vAmountSub) || 0
      const newDiscount = currentDiscount + currentVAmount
      return { ...prev, discount: String(newDiscount) }
    })
  }

  // ── Save Handler ──────

  const handleSave = async () => {
    if (!form || !original || !currentSub) return

    const patch = buildPatch(form, original, descriptions)

    setSaving(true)
    setSaveError(null)
    setSaveSuccess(false)

    try {
      if (currentSub.idWorkSub === 0) {
        // Create new work sub
        const joinedDesc = joinDescIds(form.selectedDescIds, descriptions)
        const createInput: CreateWorkSubInput = {
          idWork: currentSub.idWork,
          idCategory: form.idCategory,
          description: joinedDesc || null,
          qty: parseFloat(form.qty) || 1,
          rate: parseFloat(form.rate) || 0,
          amount: parseFloat(form.amount) || 0,
          discount: parseFloat(form.discount) || 0,
          pAmount: parseFloat(form.pAmount) || 0,
          vat: parseFloat(form.vat) || 5,
          vAmountSub: parseFloat(form.vAmountSub) || 0,
        }
        const createdSub = await createWorkSub(createInput)
        onSaved(createdSub)
        // Stay open — update to the new sub so expense/product sections activate
        setCurrentSub(createdSub)
        setOriginal(createdSub)
        setForm(subToForm(createdSub))
        setSubDetailError(null)
      } else {
        // Update existing work sub
        if (!patch) return
        const updatedSub = await updateWorkSub(currentSub.idWorkSub, patch)
        onSaved(updatedSub)
        setCurrentSub(updatedSub)
        setOriginal(updatedSub)
        setForm(subToForm(updatedSub))
      }
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 2000)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    if (original) {
      const base = subToForm(original)
      base.selectedDescIds = parseDescToIds(base.description, descriptions)
      setForm(base)
    }
    setSaveError(null)
  }

  // ── Expense Callbacks (delegates API + state to child view) ──────

  const handleUpdateWorkSubExpense = async (id: number, data: any) => {
    try {
      const updated = await updateWorkSubExpense(id, data)
      if (updated) {
        setExpenses(prev => prev.map(e => e.idWorkSubExp === id ? { ...e, ...updated } : e))
      }
    } catch (err) {
      setSubDetailError(err instanceof Error ? err.message : 'Failed to save expense')
    }
  }

  const handleCreateWorkSubExpense = async (data: any) => {
    if (!currentSub?.idWorkSub || currentSub.idWorkSub === 0) return
    try {
      const created = await createWorkSubExpense(data)
      setExpenses(prev => [...prev, created as unknown as WorkSubExpenseDTO])
    } catch (err) {
      setSubDetailError(err instanceof Error ? err.message : 'Failed to create expense')
    }
  }

  const handleDeleteWorkSubExpense = async (id: number) => {
    try {
      await deleteWorkSubExpense(id)
      setExpenses(prev => prev.filter(e => e.idWorkSubExp !== id))
    } catch (err) {
      setSubDetailError(err instanceof Error ? err.message : 'Failed to delete expense')
    }
  }

  // ── Product Callbacks (delegates API + state to child view) ──────

  const handleUpdateWorkSubProduct = async (id: number, data: any) => {
    try {
      const updated = await updateWorkSubProduct(id, data)
      if (updated) {
        setProducts(prev => prev.map(p => p.idWorkProduct === id ? { ...p, ...updated } as WorkSubProductDTO : p))
      }
    } catch (err) {
      setSubDetailError(err instanceof Error ? err.message : 'Failed to save product')
    }
  }

  const handleCreateWorkSubProduct = async (data: any) => {
    if (!currentSub?.idWorkSub || currentSub.idWorkSub === 0) return
    try {
      const created = await createWorkSubProduct(data)
      setProducts(prev => [...prev, created as unknown as WorkSubProductDTO])
    } catch (err) {
      setSubDetailError(err instanceof Error ? err.message : 'Failed to create product')
    }
  }

  const handleDeleteWorkSubProduct = async (id: number) => {
    try {
      await deleteWorkSubProduct(id)
      setProducts(prev => prev.filter(p => p.idWorkProduct !== id))
    } catch (err) {
      setSubDetailError(err instanceof Error ? err.message : 'Failed to delete product')
    }
  }

  // ── Expense inline handlers ──────

  const handleExpenseStartEdit = (expense: WorkSubExpenseDTO) => {
    setExpenseEditingId(expense.idWorkSubExp)
    setExpenseEditData({ ...expense })
  }

  const handleExpenseCancelEdit = () => {
    setExpenseEditingId(null)
    setExpenseEditData({})
  }

  const handleExpenseSave = async () => {
    if (expenseEditingId === null) return
    try {
      await handleUpdateWorkSubExpense(expenseEditingId, {
        expDescription: expenseEditData.expDescription,
        work_Exp: expenseEditData.work_Exp,
        work_ExpPaid: expenseEditData.work_ExpPaid,
      })
      setExpenseEditingId(null)
      setExpenseEditData({})
    } catch (err) {
      setSubDetailError(err instanceof Error ? err.message : 'Failed to save expense')
    }
  }

  const handleExpenseStartAdd = () => {
    setIsAddingExpense(true)
    setNewExpenseData({
      idWorkSub: currentSub?.idWorkSub ?? 0,
      expDescription: '',
      work_Exp: 0,
      work_ExpPaid: 0,
    })
  }

  const handleExpenseCancelAdd = () => {
    setIsAddingExpense(false)
    setNewExpenseData({})
  }

  const handleExpenseSaveNew = async () => {
    if (!currentSub?.idWorkSub) return
    try {
      await handleCreateWorkSubExpense({
        idWorkSub: currentSub.idWorkSub,
        expDescription: newExpenseData.expDescription ?? '',
        work_Exp: newExpenseData.work_Exp ?? 0,
        work_ExpPaid: newExpenseData.work_ExpPaid ?? 0,
      })
      setIsAddingExpense(false)
      setNewExpenseData({})
    } catch (err) {
      setSubDetailError(err instanceof Error ? err.message : 'Failed to create expense')
    }
  }

  const handleExpenseDelete = async (expense: WorkSubExpenseDTO) => {
    try {
      await handleDeleteWorkSubExpense(expense.idWorkSubExp)
    } catch (err) {
      setSubDetailError(err instanceof Error ? err.message : 'Failed to delete expense')
    }
  }

  // ── Product inline handlers ──────

  const handleProductStartEdit = (product: WorkSubProductDTO) => {
    setProductEditingId(product.idWorkProduct)
    setProductEditData({ ...product })
  }

  const handleProductCancelEdit = () => {
    setProductEditingId(null)
    setProductEditData({})
  }

  const handleProductSave = () => {
    if (productEditingId !== null) {
      handleUpdateWorkSubProduct(productEditingId, {
        idProduct: productEditData.idProduct ?? productEditData.idProduct,
        qty: productEditData.qty,
        pRate: productEditData.pRate,
        pAmount: productEditData.pAmount,
      })
    }
    setProductEditingId(null)
    setProductEditData({})
  }

  const handleProductCreate = () => {
    setIsAddingProduct(true)
    setNewProductData({
      idWorkSub: currentSub?.idWorkSub ?? 0,
      idProduct: 0,
      qty: 1,
      pAmount: 0,
    })
  }

  const handleProductSaveNew = () => {
    if (newProductData.idProduct > 0) {
      handleCreateWorkSubProduct({
        idWorkSub: currentSub?.idWorkSub ?? 0,
        idProduct: newProductData.idProduct,
        qty: newProductData.qty ?? 1,
        pRate: newProductData.pRate ?? 0,
        pAmount: newProductData.pAmount ?? 0,
      })
    }
    setIsAddingProduct(false)
    setNewProductData({})
  }

  const handleProductCancelAdd = () => {
    setIsAddingProduct(false)
    setNewProductData({})
  }

  const handleEditQtyKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      editSaveRef.current?.focus()
    }
  }

  const handleNewQtyKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      newSaveRef.current?.focus()
    }
  }

  const handleDeleteProduct = (product: WorkSubProductDTO) => {
    setDeleteConfirmProductId(product.idWorkProduct)
  }

  const handleConfirmDeleteProduct = () => {
    if (deleteConfirmProductId !== null) {
      handleDeleteWorkSubProduct(deleteConfirmProductId)
      setDeleteConfirmProductId(null)
    }
  }

  const handleCancelDeleteProduct = () => {
    setDeleteConfirmProductId(null)
  }

  // ── Is this a new sub? (expense/product sections hidden) ──────

  const isNewSub = !currentSub || currentSub.idWorkSub === 0

  // ── Render ──────

  if (!form || !original) return null

  return (
    // Sheet for  Total Work Sub
        <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      {/* Sheet for  Total Work Sub */}
      <SheetContent side="right" className="w-full sm:max-w-3xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>
            {currentSub?.idWorkSub ? `Total Work Sub - #${currentSub.idWorkSub}` : 'New Total Work Sub'}
          </SheetTitle>
        </SheetHeader>

        <div className="mt-1 space-y-2">
          {/* ── Form Fields ────── */}
          <div className="grid grid-cols-2 gap-1 space-y-2">
          {/* Category — AibCombobox<number> with code+name search */}
          <div className="space-y-2">
            {/* Label for  Category */}
            <Label className="text-xs">Category</Label>
            {/* AibCombobox for  Category */}
            <AibCombobox<number>
              value={form.idCategory || undefined}
              onChange={(val) => updateField('idCategory', String(typeof val === 'number' ? val : 0))}
              options={catOptions}
              placeholder="Search code or category..."
              allowClear={false}
              className="w-full"
              inputClassName="h-9 text-sm"
              dropdownClassName="text-sm min-w-[250px] max-h-[300px] z-[100]"
              customFilter={catCustomFilter}
              openOnFocus={false}
            />
          </div>

          {/* Description — Multi-select AibCombobox<number> with code+description search */}
          <div className="space-y-2">
            {/* Label for  Description */}
            <Label className="text-xs">Description</Label>
            {/* AibCombobox for  Description */}
            <AibCombobox<number>
              value={form.selectedDescIds}
              onChange={(val) => {
                const ids = Array.isArray(val) ? val : val ? [val] : []
                setForm((prev) => prev ? { ...prev, selectedDescIds: ids } : prev)
              }}
              options={descOptions}
              multiple
              placeholder="Search code or description..."
              allowClear={false}
              className="w-full"
              inputClassName="h-9 text-sm"
              dropdownClassName="text-sm min-w-[300px] max-h-[300px] z-[100]"
              customFilter={descCustomFilter}
              openOnFocus={false}
            />
          </div>
          </div>
                  

          {/* Qty + Rate + Amount row — linked interactivity */}
          <div className="grid grid-cols-10 gap-1 space-y-2">
            <div className="space-y-2">
              {/* Label for  Qty */}
              <Label className="text-xs">Qty</Label>
              {/* AibInput for  Qty */}
              <AibInputNoSpin className="w-18 "
                value={parseFloat(form.qty) || 1}
                onChange={handleQtyChange}
              />
            </div>
            <div className="space-y-2">
              {/* Label for  Rate */}
              <Label className="text-xs">Rate</Label>
              {/* AibInput for  Rate */}
              <AibInputFraction
                value={parseFloat(form.rate) || 0}
                onChange={handleRateChange}
              />
            </div>
            <div className="space-y-2">
              {/* Label for  Amount */}
              <Label className="text-xs">Amount</Label>
              {/* AibInput for  Amount */}
              <AibInputFraction
                value={parseFloat(form.amount) || 0}
                onChange={handleAmountChange}
              />
            </div>
            <div className="space-y-2">
              {/* Label for  VAT % */}
              <Label className="text-xs">VAT %</Label>
              <div className="relative inline-block w-full">
                {/* AibInput for  VAT % */}
                <AibInputFraction
                  value={parseFloat(form.vat) || 5}
                  onChange={handleVatChange}
                />
                
              </div>
          </div>
            <div className="space-y-2">
              {/* Label for  Discount */}
              <Label className="text-xs">Discount</Label>
              {/* AibInput for  Discount */}
              <AibInputFraction
                value={parseFloat(form.discount) || 0}
                onDoubleClick={handleDiscountDoubleClick}
                onChange={handleDiscountChange}
              />
            </div>
            <div className="space-y-2">
              <AibOutput value={parseFloat(form.vAmountSub) || 0} label="Vat Amount" />
            </div>
            <div className="space-y-2">
              <AibOutput
              value={(parseFloat(form.amount) || 0) - (parseFloat(form.discount) || 0) + (parseFloat(form.vAmountSub) || 0)}
              label="Total" />
            </div> 
            <div className="space-y-2">
              <AibOutput value={parseFloat(form.pAmount) || 0} label="Products" />
            </div>
            <div className="space-y-2">
              <AibOutput value={parseFloat(form.workExp) || 0} label="Expense" />
            </div>
            <div className="space-y-2">
              <AibOutput value={parseFloat(form.workExpPaid) || 0} label="ExpPaid" />
            </div>          
          </div>

         
          

          {/* Action buttons */}
          <div className="flex items-center gap-2">
            {/* Button for Action */}
            <Button
              onClick={handleSave}
              disabled={(!isDirty && !isNewSub) || saving}
              size="sm"
            >
              {saving ? 'Saving…' : (isNewSub ? 'Create' : 'Save Changes')}
            </Button>
            {/* Button for Action */}
            <Button
              variant="outline"
              onClick={handleCancel}
              disabled={(!isDirty && !isNewSub) || saving}
              size="sm"
            >
              Reset
            </Button>
            {saveSuccess && (
              <span className="text-sm text-green-600 font-medium">Saved!</span>
            )}
            {saveError && (
              <span className="text-sm text-destructive">{saveError}</span>
            )}
          </div>

          {subDetailError && (
            <p className="text-xs text-destructive">{subDetailError}</p>
          )}

          {/* ── Products Table (only for existing subs) ────── */}
          {/* Columns: Product Name | Rate | Qty | Amount | Actions */}
          {!isNewSub && (
            <div className="mt-6">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="text-sm font-semibold">Products</h3>
                {/* Button for Action */}
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 text-xs text-green-600"
                  onClick={handleProductCreate}
                >
                  {/* Icon for Add */}
                  <Plus className="w-3 h-3 mr-1" /> Add
                </Button>
              </div>

              {products.length === 0 && !isAddingProduct ? (
                <p className="py-4 text-center text-muted-foreground text-sm">
                  No products for this work sub.
                </p>
              ) : (
                <div className="rounded-md border overflow-x-auto">
                  <table className="w-full border-collapse text-xs" style={{ tableLayout: 'fixed' }}>
                    <thead className="sticky top-0 z-10 bg-muted/60">
                      <tr>
                        <th className="border-b border-r p-2 font-medium text-left">Product Name</th>
                        <th className="border-b border-r p-2 font-medium text-right" style={{ width: '80px' }}>Rate</th>
                        <th className="border-b border-r p-2 font-medium text-right" style={{ width: '60px' }}>Qty</th>
                        <th className="border-b border-r p-2 font-medium text-right" style={{ width: '90px' }}>Amount</th>
                        <th className="border-b border-r p-2 font-medium text-center" style={{ width: '60px' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {/* Inline Add Row */}
                      {isAddingProduct && (
                        <tr className="bg-blue-50">
                          <td className="border p-1">
                            {/* AibCombobox for  Product */}
                            <AibComboProduct
                              className="w-full min-w-40"
                              placeholder="Search products..."
                              value={newProductData.idProduct > 0 ? newProductData.idProduct : undefined}
                              options={productOptions}
                              onSearch={handleProductSearch}
                              onProductSelect={(productData) => {
                                setNewProductData((prev: any) => ({
                                  ...prev,
                                  idProduct: productData.idProduct,
                                  pRate: productData.mRate ?? 0,
                                  productDescription: productData.description ?? '',
                                  pAmount: (productData.mRate ?? 0) * (prev.qty ?? 1),
                                }))
                              }}
                              onSelectEnter={() => setTimeout(() => newQtyRef.current?.focus(), 50)}
                              inputRef={newProductRef}
                            />
                          </td>
                          <td className="border p-1">
                            {/* AibInputNoSpin for  P Rate */}
                            <AibInputNoSpin
                              className="h-6 text-xs w-full text-right"
                              value={newProductData.pRate ?? 0}
                              onChange={(val) => setNewProductData((prev: any) => ({ ...prev, pRate: val, pAmount: val * (prev.qty ?? 1) }))}
                            />
                          </td>
                          <td className="border p-1">
                            <AibInputSpin
                              ref={newQtyRef}
                              className="h-6 text-xs w-full text-right"
                              value={newProductData.qty ?? 1}
                              onChange={(val) => setNewProductData((prev: any) => ({ ...prev, qty: val, pAmount: (prev.pRate ?? 0) * val }))}
                              onKeyDown={handleNewQtyKeyDown}
                              onFocus={(e) => e.target.select()}
                            />
                          </td>
                          <td className="border p-1 text-right tabular-nums">
                            <AibInputNoSpin
                              value={newProductData.pAmount ?? 0}
                              readOnly
                              className="h-6 text-xs w-full text-right bg-gray-50"
                            />
                          </td>
                          <td className="border p-1 text-center">
                            {/* Button for Save */}
                            <Button variant="ghost" size="icon" className="h-5 w-5 text-green-600" onClick={handleProductSaveNew} ref={newSaveRef}><Check className="w-3 h-3" /></Button>
                            <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={handleProductCancelAdd}><X className="w-3 h-3" /></Button>
                          </td>
                        </tr>
                      )}
                      {products.map((product) => (
                        productEditingId === product.idWorkProduct ? (
                          <tr key={product.idWorkProduct} className="bg-yellow-50">
                            <td className="border p-1">
                              <AibComboProduct
                                className="w-full min-w-40"
                                placeholder="Search products..."
                                value={productEditData.idProduct}
                                options={productOptions}
                                onSearch={handleProductSearch}
                                onProductSelect={(productData) => {
                                  setProductEditData((prev: any) => ({
                                    ...prev,
                                    idProduct: productData.idProduct,
                                    pRate: productData.mRate ?? 0,
                                    productDescription: productData.description ?? '',
                                    pAmount: (productData.mRate ?? 0) * (prev.qty ?? 1),
                                  }))
                                }}
                                onSelectEnter={() => setTimeout(() => editQtyRef.current?.focus(), 50)}
                                inputRef={editProductRef}
                              />
                            </td>
                            <td className="border p-1">
                              <AibInputNoSpin
                                className="h-6 text-xs w-full text-right"
                                value={productEditData.pRate ?? 0}
                                onChange={(val) => setProductEditData((prev: any) => ({ ...prev, pRate: val, pAmount: val * (prev.qty ?? 1) }))}
                              />
                            </td>
                            <td className="border p-1">
                              <AibInputSpin
                                ref={editQtyRef}
                                className="h-6 text-xs w-full text-right"
                                value={productEditData.qty ?? 1}
                                onChange={(val) => setProductEditData((prev: any) => ({ ...prev, qty: val, pAmount: (prev.pRate ?? 0) * val }))}
                                onKeyDown={handleEditQtyKeyDown}
                                onFocus={(e) => e.target.select()}
                              />
                            </td>
                            <td className="border p-1 text-right tabular-nums">
                              <AibInputNoSpin
                                value={productEditData.pAmount ?? 0}
                                readOnly
                                className="h-6 text-xs w-full text-right bg-gray-50"
                                onChange={() => {}}
                              />
                            </td>
                            <td className="border p-1 text-center">
                              {/* Button for Save */}
                              <Button variant="ghost" size="icon" className="h-5 w-5 text-green-600" onClick={handleProductSave} ref={editSaveRef}><Check className="w-3 h-3" /></Button>
                              <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={handleProductCancelEdit}><X className="w-3 h-3" /></Button>
                            </td>
                          </tr>
                        ) : (
                          <tr key={product.idWorkProduct} className="hover:bg-muted/10">
                            <td className="border p-1">
                              {/* Badge for  Product */}
                              <Badge variant="secondary" className="text-xs cursor-pointer max-w-56 truncate" onClick={() => handleProductStartEdit(product)}>
                                {(() => {
                                  const opt = productOptions.find((o) => o.data?.idProduct === product.idProduct)
                                  return opt?.data?.description
                                    ? String(opt.data.description)
                                    : `#${String(product.idProduct)}`
                                })()}
                              </Badge>
                            </td>
                            <td className="border p-1 text-right tabular-nums">{formatNumber(product.pRate ?? 0)}</td>
                            <td className="border p-1 text-right tabular-nums">{product.qty}</td>
                            <td className="border p-1 text-right tabular-nums">{formatNumber(product.pAmount)}</td>
                            <td className="border p-1 text-center">
                              {/* Button for Action */}
                              <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => handleProductStartEdit(product)}><Pencil className="w-2.5 h-2.5" /></Button>
                              {deleteConfirmProductId === product.idWorkProduct ? (
                                <>
                                  {/* Button for Action */}
                                  <Button variant="ghost" size="icon" className="h-5 w-5 text-green-600" onClick={handleConfirmDeleteProduct}><Check className="w-2.5 h-2.5" /></Button>
                                  <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={handleCancelDeleteProduct}><X className="w-2.5 h-2.5" /></Button>
                                </>
                              ) : (
                                // Button for Action 
                                <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={() => handleDeleteProduct(product)}><Trash2 className="w-2.5 h-2.5" /></Button>
                              )}
                            </td>
                          </tr>
                        )
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ── Expenses Table (only for existing subs) ────── */}
          {/* Columns: Description | Expense | Paid | Actions */}
          {!isNewSub && (
            <div className="mt-6">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="text-sm font-semibold">Expenses</h3>
                {/* Button for Action */}
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 text-xs text-green-600"
                  onClick={handleExpenseStartAdd}
                >
                  {/* Icon for Add */}
                  <Plus className="w-3 h-3 mr-1" /> Add
                </Button>
              </div>

              {expenses.length === 0 && !isAddingExpense ? (
                <p className="py-4 text-center text-muted-foreground text-sm">
                  No expenses for this work sub.
                </p>
              ) : (
                <div className="rounded-md border overflow-x-auto">
                  <table className="w-full border-collapse text-xs" style={{ tableLayout: 'fixed' }}>
                    <thead className="sticky top-0 z-10 bg-muted/60">
                      <tr>
                        <th className="border-b border-r p-2 font-medium text-left">Description</th>
                        <th className="border-b border-r p-2 font-medium text-right" style={{ width: '100px' }}>Expense</th>
                        <th className="border-b border-r p-2 font-medium text-right" style={{ width: '100px' }}>Paid</th>
                        <th className="border-b border-r p-2 font-medium text-center" style={{ width: '60px' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {isAddingExpense && (
                        <tr className="bg-blue-50">
                          <td className="border p-1">
                            <input
                              type="text"
                              className="h-6 text-xs w-full border rounded px-1"
                              value={newExpenseData.expDescription ?? ''}
                              onChange={(e) => setNewExpenseData(prev => ({ ...prev, expDescription: e.target.value }))}
                              autoFocus
                            />
                          </td>
                          <td className="border p-1">
                            {/* AibInput for  Actions */}
                            <AibInputNoSpin
                              className="h-6 text-xs w-full text-right"
                              value={newExpenseData.work_Exp ?? 0}
                              onChange={(val) => setNewExpenseData(prev => ({ ...prev, work_Exp: val }))}
                            />
                          </td>
                          <td className="border p-1">
                            <AibInputNoSpin
                              className="h-6 text-xs w-full text-right"
                              value={newExpenseData.work_ExpPaid ?? 0}
                              onChange={(val) => setNewExpenseData(prev => ({ ...prev, work_ExpPaid: val }))}
                            />
                          </td>
                          <td className="border p-1 text-center">
                            {/* Button for Save */}
                            <Button variant="ghost" size="icon" className="h-5 w-5 text-green-600" onClick={handleExpenseSaveNew}><Check className="w-3 h-3" /></Button>
                            <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={handleExpenseCancelAdd}><X className="w-3 h-3" /></Button>
                          </td>
                        </tr>
                      )}
                      {expenses.map((expense) => (
                        expenseEditingId === expense.idWorkSubExp ? (
                          <tr key={expense.idWorkSubExp} className="bg-yellow-50">
                            <td className="border p-1">
                              <input
                                type="text"
                                className="h-6 text-xs w-full border rounded px-1"
                                value={expenseEditData.expDescription ?? ''}
                                onChange={(e) => setExpenseEditData(prev => ({ ...prev, expDescription: e.target.value }))}
                                autoFocus
                              />
                            </td>
                            <td className="border p-1">
                              <AibInputNoSpin
                                className="h-6 text-xs w-full text-right"
                                value={expenseEditData.work_Exp ?? 0}
                                onChange={(val) => setExpenseEditData(prev => ({ ...prev, work_Exp: val }))}
                              />
                            </td>
                            <td className="border p-1">
                              <AibInputNoSpin
                                className="h-6 text-xs w-full text-right"
                                value={expenseEditData.work_ExpPaid ?? 0}
                                onChange={(val) => setExpenseEditData(prev => ({ ...prev, work_ExpPaid: val }))}
                              />
                            </td>
                            <td className="border p-1 text-center">
                              {/* Button for Save */}
                              <Button variant="ghost" size="icon" className="h-5 w-5 text-green-600" onClick={handleExpenseSave}><Check className="w-3 h-3" /></Button>
                              <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={handleExpenseCancelEdit}><X className="w-3 h-3" /></Button>
                            </td>
                          </tr>
                        ) : (
                          <tr key={expense.idWorkSubExp} className="hover:bg-muted/10">
                            <td className="border p-1">{expense.expDescription || '—'}</td>
                            <td className="border p-1 text-right tabular-nums">{formatNumber(expense.work_Exp)}</td>
                            <td className="border p-1 text-right tabular-nums">{formatNumber(expense.work_ExpPaid)}</td>
                            <td className="border p-1 text-center">
                              {/* Button for Action */}
                              <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => handleExpenseStartEdit(expense)}><Pencil className="w-2.5 h-2.5" /></Button>
                              <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={() => handleExpenseDelete(expense)}><Trash2 className="w-2.5 h-2.5" /></Button>
                            </td>
                          </tr>
                        )
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}