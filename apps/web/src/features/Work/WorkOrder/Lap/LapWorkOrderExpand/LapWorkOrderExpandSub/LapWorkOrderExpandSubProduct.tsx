//#region web/src/features/Work/WorkOrder/Lap/LapWorkOrderExpand/LapWorkOrderExpandSub/LapWorkOrderExpandSubProduct.tsx
/**
 * LapWorkOrderExpandSubProduct — Inline products editor for one work sub item.
 * Renders the AibTable (Product | Rate | Qty | Amount) with inline edit / add rows, product
 * search against Prod_Margin, delete confirmation and enter-key chaining.
 *
 * Hierarchy:
 *   Work Sub Products table (AibTable)
 *     ├─ Column Product → view Badge (tap → edit) | edit AibComboProduct | add AibComboProduct
 *     ├─ Column Rate    → view amount | edit AibInputNoSpin
 *     ├─ Column Qty     → view qty | edit AibInputSpin | add AibInputSpin
 *     └─ Column Amount  → view amount | edit read-only AibInputNoSpin
 *   + built-in add row and delete confirmation
 *
 * Enter chain:
 *   Product → Qty → Save
 *   (add row and edit row; Enter on Qty focuses the row's Save button)
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useState, useCallback, useRef, useEffect } from 'react'
import { Badge } from '@/components/ui/badge'
import { AibComboProduct, type AibComboProductOption } from '@/core/AibComponents/AibCombobox'
import { AibInputNoSpin, AibInputSpin } from '@/core/AibComponents/AibInput'
import { AibTable, type AibTableColumn } from '@/core/AibComponents/AibTable'
import type { WorkProductDTO } from '../../../../Work.types'
import { formatDecimal } from '@/core/lib/Aib.utils'
import { getProdMarginProducts, getProdMarginProductByIdProduct } from '../../../../../Prod/Prod.api'

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface LapWorkOrderExpandSubProductProps {
  idWork: number
  subProducts: WorkProductDTO[]
  onUpdateWorkProduct: (id: number, data: any) => void
  onCreateWorkProduct: (data: any) => void
  onDeleteWorkProduct: (id: number) => void
}

// -------------------------------------------------------------------------------
// -- LapWorkOrderExpandSubProduct -----------------------------------------------
// -------------------------------------------------------------------------------

export function LapWorkOrderExpandSubProduct({
  idWork,
  subProducts,
  onUpdateWorkProduct,
  onCreateWorkProduct,
  onDeleteWorkProduct,
}: LapWorkOrderExpandSubProductProps) {
  // -----------------------------------------------------------------------------
  // -- Local state: edit / add product ------------------------------------------
  // -----------------------------------------------------------------------------

  const [productEditingId, setProductEditingId] = useState<number | null>(null)
  const [productEditData, setProductEditData] = useState<any>({})
  const [productOptions, setProductOptions] = useState<AibComboProductOption[]>([])
  const [isAddingProduct, setIsAddingProduct] = useState(false)
  const [newProductData, setNewProductData] = useState<any>({})
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null)
  const editQtyRef = useRef<HTMLInputElement>(null)
  const newQtyRef = useRef<HTMLInputElement>(null)
  const newProductRef = useRef<HTMLInputElement>(null)
  const editProductRef = useRef<HTMLInputElement>(null)
  const editSaveRef = useRef<HTMLButtonElement>(null)
  const newSaveRef = useRef<HTMLButtonElement>(null)
  const loadedProductIdsRef = useRef<Set<number>>(new Set())

  // -----------------------------------------------------------------------------
  // -- Handlers: product search -------------------------------------------------
  // -----------------------------------------------------------------------------

  // Product search: fetch from API, merge into options
  const handleProductSearch = useCallback(async (searchTerm: string) => {
    try {
      const products = await getProdMarginProducts(searchTerm || undefined)
      const newOptions: AibComboProductOption[] = products.map((p) => ({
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

  // -----------------------------------------------------------------------------
  // -- Effects: focus / lookup preload ------------------------------------------
  // -----------------------------------------------------------------------------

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

  // ── Load existing product names on mount ────────
  useEffect(() => {
    const loadExistingProducts = async () => {
      const ids = [...new Set(subProducts.map((p) => p.idProduct).filter((id) => id > 0))]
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
  }, [subProducts])

  // -----------------------------------------------------------------------------
  // -- Handlers: edit / add -----------------------------------------------------
  // -----------------------------------------------------------------------------

  const handleProductStartEdit = (product: WorkProductDTO) => {
    setProductEditingId(product.idWorkProduct)
    setProductEditData({ ...product })
  }

  const handleProductCancelEdit = () => {
    setProductEditingId(null)
    setProductEditData({})
  }

  const handleProductSave = () => {
    if (productEditingId !== null) {
      onUpdateWorkProduct(productEditingId, {
        idProduct: productEditData.idProduct ?? productEditData.idProduct,
        qty: productEditData.qty,
        pRate: productEditData.pRate,
        mRate: productEditData.mRate,
        pAmount: productEditData.pAmount,
      })
    }
    setProductEditingId(null)
    setProductEditData({})
  }

  const handleProductCreate = () => {
    setIsAddingProduct(true)
    setNewProductData({
      idProduct: 0,
      qty: 1,
      pAmount: 0,
    })
  }

  const handleProductSaveNew = () => {
    if (newProductData.idProduct > 0) {
      onCreateWorkProduct({
        idWork,
        idProduct: newProductData.idProduct,
        qty: newProductData.qty ?? 1,
        pRate: newProductData.pRate ?? 0,
        mRate: newProductData.mRate ?? 0,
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

  // -----------------------------------------------------------------------------
  // -- Enter chain: Product -> Qty -> Save --------------------------------------
  // -----------------------------------------------------------------------------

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

  // -----------------------------------------------------------------------------
  // -- Handlers: delete confirmation --------------------------------------------
  // -----------------------------------------------------------------------------

  // Delete: confirm dialog
  const handleDeleteWorkProduct = (product: WorkProductDTO) => {
    setDeleteConfirmId(product.idWorkProduct)
  }

  const handleConfirmDelete = () => {
    if (deleteConfirmId !== null) {
      onDeleteWorkProduct(deleteConfirmId)
      setDeleteConfirmId(null)
    }
  }

  const handleCancelDelete = () => {
    setDeleteConfirmId(null)
  }

  // -----------------------------------------------------------------------------
  // -- Columns ------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const columns: AibTableColumn<WorkProductDTO>[] = [
    {
      key: 'product',
      header: 'Product',
      renderView: (product) => (
        // Label for  Product chip (tap to edit)
        <Badge variant="secondary" className="text-xs cursor-pointer max-w-96 truncate" onClick={() => handleProductStartEdit(product)}>
          {(() => {
            const opt = productOptions.find((o) => o.data?.idProduct === product.idProduct)
            return opt?.data?.description
              ? String(opt.data.description)
              : `#${String(product.idProduct)}`
          })()}
        </Badge>
      ),
      renderEdit: (editData, onChange) => (
        // AibCombobox for  Product Edit row
        <AibComboProduct
          className="w-full min-w-96"
          options={productOptions}
          onSearch={handleProductSearch}
          onProductSelect={(productData) => {
            onChange((prev: any) => ({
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
      ),
      renderAdd: (addData, onChange) => (
        // AibCombobox for  Product Add row
        <AibComboProduct
          className="w-full min-w-96"
          placeholder="Search products..."
          value={addData.idProduct > 0 ? addData.idProduct : undefined}
          options={productOptions}
          onSearch={handleProductSearch}
          onProductSelect={(productData) => {
            onChange((prev: any) => ({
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
      ),
    },
    {
      key: 'rate',
      header: 'Rate',
      headerClassName: 'text-right w-20',
      cellClassName: 'text-right',
      renderView: (product) => <span className="text-gray-600">{formatDecimal(product.pRate ?? 0)}</span>,
      renderEdit: (editData, onChange) => (
        // AibInputNoSpin for  Rate (edit row)
        <AibInputNoSpin
          className="w-16 h-6 text-xs text-right"
          value={editData.pRate ?? 0}
          onChange={(val) => {
            onChange((prev: any) => ({
              ...prev,
              pRate: val,
              pAmount: val * (prev.qty ?? 1),
            }))
          }}
        />
      ),
    },
    {
      key: 'qty',
      header: 'Qty',
      headerClassName: 'text-right w-20',
      cellClassName: 'text-right',
      renderView: (product) => product.qty,
      renderEdit: (editData, onChange) => (
        // AibInputSpin for  Qty (edit row)
        <AibInputSpin
          ref={editQtyRef}
          className="w-16 h-6 text-xs text-right"
          value={editData.qty ?? 1}
          onChange={(val) =>
            onChange((prev: any) => ({
              ...prev,
              qty: val,
              pAmount: (prev.pRate ?? 0) * val,
            }))
          }
          onKeyDown={handleEditQtyKeyDown}
          onFocus={(e) => e.target.select()}
        />
      ),
      renderAdd: (addData, onChange) => (
        // AibInputSpin for  Qty (add row)
        <AibInputSpin
          ref={newQtyRef}
          className="w-16 h-6"
          value={addData.qty ?? 1}
          onChange={(val) =>
            onChange((prev: any) => ({
              ...prev,
              qty: val,
              pAmount: (prev.pRate ?? 0) * val,
            }))
          }
          onKeyDown={handleNewQtyKeyDown}
          onFocus={(e) => e.target.select()}
        />
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      headerClassName: 'text-right w-24',
      cellClassName: 'text-right',
      renderView: (product) => formatDecimal(product.pAmount),
      renderEdit: (editData, onChange) => (
        // AibInputNoSpin for  Amount (edit row; read-only, computed from Rate x Qty)
        <AibInputNoSpin
          value={editData.pAmount ?? 0}
          onChange={(val) =>
            onChange((prev: any) => ({ ...prev, pAmount: val }))
          }
          className="w-20 h-6 text-xs text-right bg-gray-50"
          readOnly
        />
      ),
    },
  ]

  // -----------------------------------------------------------------------------
  // -- Render -------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  return (
    /* ======================================================================== */
    /* Table — Work Sub Products (inline add / edit / delete)                    */
    /* ======================================================================== */
    /* AibTable for  Work Sub Products */
    <AibTable<WorkProductDTO>
      columns={columns}
      data={subProducts}
      getRowKey={(product) => product.idWorkProduct}
      editingKey={productEditingId}
      editData={productEditData}
      onEditDataChange={setProductEditData}
      onStartEdit={handleProductStartEdit}
      onSaveEdit={handleProductSave}
      onCancelEdit={handleProductCancelEdit}
      isAdding={isAddingProduct}
      addData={newProductData}
      onAddDataChange={setNewProductData}
      onStartAdd={handleProductCreate}
      onSaveNew={handleProductSaveNew}
      onCancelAdd={handleProductCancelAdd}
      onDeleteRow={handleDeleteWorkProduct}
      deleteConfirmKey={deleteConfirmId}
      onConfirmDelete={handleConfirmDelete}
      onCancelDelete={handleCancelDelete}
      emptyMessage="No products"
      addButtonText="+ Add Product"
      editSaveButtonRef={editSaveRef}
      addSaveButtonRef={newSaveRef}
    />
  )
}
