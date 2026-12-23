//#region web/src/features/Prod/Category/ProdCategoryEdit.tsx
/**
 * This component serves as a category management editor with a hierarchical structure.
 *
 * Admins can view categories, items, and products in a nested table structure.
 * Key features:
 * - Three-level hierarchy: Categories (Level 1) -> Items (Level 2) -> Products (Level 3)
 * - Expandable rows to show nested items and products
 * - Inline editing for all levels
 * - Add/Delete functionality for all levels
 * - Real-time validation feedback
 * - Save functionality with change tracking
 */
//#endregion

import { useState, useEffect, Fragment } from 'react'
import { Loader2, Plus, ChevronDown, ChevronUp, Trash2 } from 'lucide-react'
import { Card, CardContent } from '../../../components/ui/card'
import { Input } from '../../../components/ui/input'
import { Button } from '../../../components/ui/button'
import { AibCardError, AibCardSuccess } from '../../../core/AibComponents/AibCard'
import { AibButtonSave, AibButtonRefresh } from '../../../core/AibComponents/AibButton'
import { AibLabel } from '../../../core/AibComponents/Aiblabel'
import type { CategoryRow, ItemRow, ProductRow } from './ProdCategoryEdit.types'
import {
  loadCategories,
  loadItems,
  loadProducts,
  saveCategory,
  saveItem,
  saveProduct,
  deleteCategory,
  deleteItem,
  deleteProduct,
  createInitialCategoryFormData,
  createInitialItemFormData,
  createInitialProductFormData,
  hasUnsavedCategoryChanges,
  hasUnsavedItemChanges,
  hasUnsavedProductChanges,
} from './ProdCategoryEdit.utils'

/* Main component: Renders category management editor with hierarchical structure
   Handles all state management, data loading, validation, and saving logic for category, item, and product management
*/
export function ProdCategoryEdit() {
  // Main data state - three-level hierarchy
  const [categories, setCategories] = useState<CategoryRow[]>([])
  const [items, setItems] = useState<ItemRow[]>([])
  const [products, setProducts] = useState<ProductRow[]>([])

  // UI state
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  // Expanded state for hierarchical display
  const [expandedCategories, setExpandedCategories] = useState<Set<number>>(new Set())
  const [expandedItems, setExpandedItems] = useState<Set<number>>(new Set())

  // Form data state for each level
  const [categoryFormData, setCategoryFormData] = useState<Partial<CategoryRow>>(createInitialCategoryFormData())
  const [itemFormData, setItemFormData] = useState<Partial<ItemRow>>(createInitialItemFormData())
  const [productFormData, setProductFormData] = useState<Partial<ProductRow>>(createInitialProductFormData())

  // Editing state
  const [editingCategory, setEditingCategory] = useState<number | null>(null)
  const [editingItem, setEditingItem] = useState<number | null>(null)
  const [editingProduct, setEditingProduct] = useState<number | null>(null)

  // Validation errors
  const [validationErrors, setValidationErrors] = useState<{
    [key: string]: {
      categoryName?: string
      catPartA?: string
      idP?: string
    }
  }>({})

  // Load initial data
  useEffect(() => {
    loadCategories(setLoading, setError, setCategories)
  }, [])

  // Toggle category expansion
  const toggleCategory = (categoryId: number) => {
    setExpandedCategories((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(categoryId)) {
        newSet.delete(categoryId)
      } else {
        newSet.add(categoryId)
        // Load items for this category when expanding
        loadItems(categoryId, setLoading, setError, setItems)
      }
      return newSet
    })
  }

  // Toggle item expansion
  const toggleItem = (itemId: number) => {
    setExpandedItems((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(itemId)) {
        newSet.delete(itemId)
      } else {
        newSet.add(itemId)
        // Load products for this item when expanding
        loadProducts(itemId, setLoading, setError, setProducts)
      }
      return newSet
    })
  }

  // Start editing a category
  const startEditCategory = (category: CategoryRow) => {
    setEditingCategory(category.idCategory)
    setCategoryFormData({
      ...category,
      isEditing: true,
    })
  }

  // Cancel editing a category
  const cancelEditCategory = () => {
    setEditingCategory(null)
    setCategoryFormData(createInitialCategoryFormData())
  }

  // Save a category
  const handleSaveCategory = async (category: CategoryRow) => {
    const updatedCategory = { ...category, ...categoryFormData }
    
    // Validate
    const errors: { [key: string]: any } = {}
    if (!updatedCategory.categoryName?.trim()) {
      errors[category.idCategory.toString()] = { categoryName: 'Category name is required' }
    }
    
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors)
      return
    }

    setSaving(true)
    await saveCategory(
      { ...updatedCategory, isEditing: false, hasChanges: false },
      setLoading,
      setError,
      setSuccess,
      setCategories
    )
    setSaving(false)
    setEditingCategory(null)
    setCategoryFormData(createInitialCategoryFormData())
  }

  // Add a new category
  const handleAddCategory = () => {
    const newCategory: CategoryRow = {
      idCategory: Date.now(), // Temporary ID
      categoryName: '',
      ordNo: null,
      isEditing: true,
      hasChanges: true,
      isNew: true,
      originalCategoryName: null,
      originalOrdNo: null,
    }
    setCategories((prev) => [...prev, newCategory])
    setEditingCategory(newCategory.idCategory)
    setCategoryFormData(newCategory)
  }

  // Delete a category
  const handleDeleteCategory = async (id: number) => {
    if (confirm('Are you sure you want to delete this category? This will also delete all associated items and products.')) {
      await deleteCategory(id, setLoading, setError, setCategories)
      // Clear expanded state
      setExpandedCategories((prev) => {
        const newSet = new Set(prev)
        newSet.delete(id)
        return newSet
      })
      // Clear items and products
      setItems([])
      setProducts([])
    }
  }

  // Start editing an item
  const startEditItem = (item: ItemRow) => {
    setEditingItem(item.idItem)
    setItemFormData({
      ...item,
      isEditing: true,
    })
  }

  // Cancel editing an item
  const cancelEditItem = () => {
    setEditingItem(null)
    setItemFormData(createInitialItemFormData())
  }

  // Save an item
  const handleSaveItem = async (item: ItemRow) => {
    const updatedItem = { ...item, ...itemFormData }
    
    // Validate
    const errors: { [key: string]: any } = {}
    if (!updatedItem.catPartA?.trim()) {
      errors[item.idItem.toString()] = { catPartA: 'Item part A is required' }
    }
    
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors)
      return
    }

    setSaving(true)
    await saveItem(
      { ...updatedItem, isEditing: false, hasChanges: false },
      setLoading,
      setError,
      setSuccess,
      setItems
    )
    setSaving(false)
    setEditingItem(null)
    setItemFormData(createInitialItemFormData())
  }

  // Add a new item
  const handleAddItem = (categoryId: number) => {
    const newItem: ItemRow = {
      idItem: Date.now(), // Temporary ID
      catPartA: '',
      catPartB: null,
      idCategory: categoryId,
      item: null,
      isEditing: true,
      hasChanges: true,
      isNew: true,
      originalCatPartA: null,
      originalCatPartB: null,
      originalIdCategory: null,
    }
    setItems((prev) => [...prev, newItem])
    setEditingItem(newItem.idItem)
    setItemFormData(newItem)
  }

  // Delete an item
  const handleDeleteItem = async (id: number) => {
    if (confirm('Are you sure you want to delete this item? This will also delete all associated products.')) {
      await deleteItem(id, setLoading, setError, setItems)
      // Clear expanded state
      setExpandedItems((prev) => {
        const newSet = new Set(prev)
        newSet.delete(id)
        return newSet
      })
      // Clear products
      setProducts([])
    }
  }

  // Start editing a product
  const startEditProduct = (product: ProductRow) => {
    setEditingProduct(product.idProduct)
    setProductFormData({
      ...product,
      isEditing: true,
    })
  }

  // Cancel editing a product
  const cancelEditProduct = () => {
    setEditingProduct(null)
    setProductFormData(createInitialProductFormData())
  }

  // Save a product
  const handleSaveProduct = async (product: ProductRow) => {
    const updatedProduct = { ...product, ...productFormData }
    
    // Validate
    const errors: { [key: string]: any } = {}
    if (!updatedProduct.idP) {
      errors[product.idProduct.toString()] = { idP: 'Product ID is required' }
    }
    
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors)
      return
    }

    setSaving(true)
    await saveProduct(
      { ...updatedProduct, isEditing: false, hasChanges: false },
      setLoading,
      setError,
      setSuccess,
      setProducts
    )
    setSaving(false)
    setEditingProduct(null)
    setProductFormData(createInitialProductFormData())
  }

  // Add a new product
  const handleAddProduct = (itemId: number) => {
    const newProduct: ProductRow = {
      idProduct: Date.now(), // Temporary ID
      idP: 0,
      barcode: null,
      idItem: itemId,
      type: null,
      company: null,
      code: null,
      model: null,
      vat: 0,
      unit: 1,
      pRate: 0,
      margin: 0,
      mRate: 0,
      sRate: 0,
      bQty: 0,
      bpRate: 0,
      bsRate: 0,
      rQty: 0,
      rsRate: 0,
      wQty: 0,
      wsRate: 0,
      reqQty: 5,
      orderBox: 1,
      openStock: 0,
      purchase: 0,
      sale: 0,
      work: 0,
      damage: 0,
      correction: 0,
      dis: 0,
      seasons: 0,
      location: null,
      idSupplier: 1,
      rpRate: 0,
      wpRate: 0,
      orderUnit: 0,
      stock: 0,
      isEditing: true,
      hasChanges: true,
      isNew: true,
      originalIdP: 0,
      originalBarcode: null,
      originalIdItem: itemId,
      originalType: null,
      originalCompany: null,
      originalCode: null,
      originalModel: null,
      originalVat: 0,
      originalUnit: 1,
      originalPRate: 0,
      originalMargin: 0,
      originalMRate: 0,
      originalSRate: 0,
      originalBQty: 0,
      originalBPRate: 0,
      originalBSRate: 0,
      originalRQty: 0,
      originalRSRate: 0,
      originalWQty: 0,
      originalWSRate: 0,
      originalReqQty: 5,
      originalOrderBox: 1,
      originalOpenStock: 0,
      originalPurchase: 0,
      originalSale: 0,
      originalWork: 0,
      originalDamage: 0,
      originalCorrection: 0,
      originalDis: 0,
      originalSeasons: 0,
      originalLocation: null,
      originalIdSupplier: 1,
    }
    setProducts((prev) => [...prev, newProduct])
    setEditingProduct(newProduct.idProduct)
    setProductFormData(newProduct)
  }

  // Delete a product
  const handleDeleteProduct = async (id: number) => {
    if (confirm('Are you sure you want to delete this product?')) {
      await deleteProduct(id, setLoading, setError, setProducts)
    }
  }

  // Refresh all data
  const handleRefresh = () => {
    loadCategories(setLoading, setError, setCategories)
    setItems([])
    setProducts([])
    setExpandedCategories(new Set())
    setExpandedItems(new Set())
  }

  if (loading && categories.length === 0) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-4 bg-blue-950 p-6 min-h-screen ">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Category Management</h1>
        <div className="flex gap-2">
          {/* AibButton for  Refresh */}
          <AibButtonRefresh onClick={handleRefresh} loading={loading} additionalDisabled={saving} />
          {/* Add new category button */}
          <Button onClick={handleAddCategory} disabled={loading || saving}>
            <Plus className="mr-2 h-4 w-4" />
            Add Category
          </Button>
        </div>
      </div>

      {/* Error Message */}
      {/* AibCard for  Error */}
      {error && <AibCardError error={error} />}

      {/* Success Message */}
      {/* AibCard for  Success */}
      {success && (
        <AibCardSuccess message="Changes saved successfully!" />
      )}

      {/* Categories Table */}
      {/* Card for  Categories */}
      <Card>
        <CardContent className="p-4">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b">
                {/* Table Headers */}
                <th className="text-left p-3 font-medium w-6"></th>
                <th className="text-left p-3 font-medium w-16">Order</th>
                <th className="text-left p-3 font-medium">Category Name</th>
                <th className="text-left p-3 font-medium w-20">Actions</th>
              </tr>
            </thead>
            <tbody>
               {categories.map((category) => (
                 <Fragment key={category.idCategory}>
                   {/* Category Row */}
                  <tr key={`cat-${category.idCategory}`} className="border-b hover:bg-muted/30">
                    <td className="p-3">
                      {/* Button for Toggle Category */}
                      <button
                        onClick={() => toggleCategory(category.idCategory)}
                        className="p-1 hover:bg-muted rounded"
                      >
                        {expandedCategories.has(category.idCategory) ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronUp className="h-4 w-4" />
                        )}
                      </button>
                    </td>
                    <td className="p-3">
                      {editingCategory === category.idCategory ? (
                        // Input for  ordNo
                        <Input
                          type="number"
                          value={categoryFormData.ordNo ?? ''}
                          onChange={(e) =>
                            setCategoryFormData((prev) => ({
                              ...prev,
                              ordNo: e.target.value ? parseInt(e.target.value) : null,
                            }))
                          }
                          className="w-16"
                        />
                      ) : (
                        category.ordNo ?? '-'
                      )}
                    </td>
                    <td className="p-3">
                      {editingCategory === category.idCategory ? (
                        <div>
                          {/* Input for  categoryName */}
                          <Input
                            value={categoryFormData.categoryName ?? ''}
                            onChange={(e) =>
                              setCategoryFormData((prev) => ({
                                ...prev,
                                categoryName: e.target.value,
                              }))
                            }
                            className="w-full"
                          />
                          {validationErrors[category.idCategory.toString()]?.categoryName && (
                            <span className="text-red-500 text-xs">
                              {validationErrors[category.idCategory.toString()]?.categoryName}
                            </span>
                          )}
                        </div>
                      ) : (
                        category.categoryName
                      )}
                    </td>
                    <td className="p-3">
                      <div className="flex gap-2">
                        {editingCategory === category.idCategory ? (
                          <>
                            {/* Button for Save Category */}
                            <button
                              onClick={() => handleSaveCategory(category)}
                              disabled={saving}
                              className="text-green-600 hover:text-green-700 disabled:opacity-50"
                            >
                              Save
                            </button>
                            {/* Button for Cancel Category */}
                            <button
                              onClick={cancelEditCategory}
                              disabled={saving}
                              className="text-gray-600 hover:text-gray-700 disabled:opacity-50"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            {/* Button for Edit Category */}
                            <button
                              onClick={() => startEditCategory(category)}
                              disabled={saving}
                              className="text-blue-600 hover:text-blue-700 disabled:opacity-50"
                            >
                              Edit
                            </button>
                            {/* Button for Delete Category */}
                            <button
                              onClick={() => handleDeleteCategory(category.idCategory)}
                              disabled={saving}
                              className="text-red-600 hover:text-red-700 disabled:opacity-50"
                            >
                              {/* Icon for Delete */}
                              <Trash2 className="h-4 w-4" />
                            </button>
                            {/* Button for Add Item */}
                            <button
                              onClick={() => handleAddItem(category.idCategory)}
                              disabled={saving}
                              className="text-green-600 hover:text-green-700 disabled:opacity-50"
                            >
                              {/* Icon for Add */}
                              <Plus className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>

                  {/* Items (Level 2) */}
                  {expandedCategories.has(category.idCategory) && (
                    <>
                      {items
                        .filter((item) => item.idCategory === category.idCategory)
                         .map((item) => (
                           <Fragment key={item.idItem}>
                             {/* Item Row */}
                            <tr key={`item-${item.idItem}`} className="border-b hover:bg-muted/30 bg-muted/10">
                              <td className="p-3 pl-8">
                                {/* Button for Toggle Item */}
                                <button
                                  onClick={() => toggleItem(item.idItem)}
                                  className="p-1 hover:bg-muted rounded"
                                >
                                  {expandedItems.has(item.idItem) ? (
                                    <ChevronDown className="h-4 w-4" />
                                  ) : (
                                    <ChevronUp className="h-4 w-4" />
                                  )}
                                </button>
                              </td>
                              <td className="p-3 pl-8" colSpan={2}>
                                {editingItem === item.idItem ? (
                                  <div className="flex gap-2">
                                    {/* Input for  Part A */}
                                    <Input
                                      value={itemFormData.catPartA ?? ''}
                                      onChange={(e) =>
                                        setItemFormData((prev) => ({
                                          ...prev,
                                          catPartA: e.target.value,
                                        }))
                                      }
                                      placeholder="Part A"
                                      className="flex-1"
                                    />
                                    {/* Input for  Part B */}
                                    <Input
                                      value={itemFormData.catPartB ?? ''}
                                      onChange={(e) =>
                                        setItemFormData((prev) => ({
                                          ...prev,
                                          catPartB: e.target.value || null,
                                        }))
                                      }
                                      placeholder="Part B"
                                      className="flex-1"
                                    />
                                    {validationErrors[item.idItem.toString()]?.catPartA && (
                                      <span className="text-red-500 text-xs">
                                        {validationErrors[item.idItem.toString()]?.catPartA}
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <span>
                                    {item.catPartA} {item.catPartB && `- ${item.catPartB}`}
                                  </span>
                                )}
                              </td>
                              <td className="p-3">
                                <div className="flex gap-2">
                                  {editingItem === item.idItem ? (
                                    <>
                                      {/* Button for Save Item */}
                                      <button
                                        onClick={() => handleSaveItem(item)}
                                        disabled={saving}
                                        className="text-green-600 hover:text-green-700 disabled:opacity-50"
                                      >
                                        Save
                                      </button>
                                      {/* Button for Cancel Item */}
                                      <button
                                        onClick={cancelEditItem}
                                        disabled={saving}
                                        className="text-gray-600 hover:text-gray-700 disabled:opacity-50"
                                      >
                                        Cancel
                                      </button>
                                    </>
                                  ) : (
                                    <>
                                      {/* Button for Edit Item */}
                                      <button
                                        onClick={() => startEditItem(item)}
                                        disabled={saving}
                                        className="text-blue-600 hover:text-blue-700 disabled:opacity-50"
                                      >
                                        Edit
                                      </button>
                                      {/* Button for Delete Item */}
                                      <button
                                        onClick={() => handleDeleteItem(item.idItem)}
                                        disabled={saving}
                                        className="text-red-600 hover:text-red-700 disabled:opacity-50"
                                      >
                                        {/* Icon for Delete */}
                                        <Trash2 className="h-4 w-4" />
                                      </button>
                                      {/* Button for Add Product */}
                                      <button
                                        onClick={() => handleAddProduct(item.idItem)}
                                        disabled={saving}
                                        className="text-green-600 hover:text-green-700 disabled:opacity-50"
                                      >
                                        {/* Icon for Add */}
                                        <Plus className="h-4 w-4" />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>

                            {/* Products (Level 3) */}
                            {expandedItems.has(item.idItem) && (
                              <>
                                {products
                                  .filter((product) => product.idItem === item.idItem)
                                  .map((product) => (
                                    <tr key={`prod-${product.idProduct}`} className="border-b hover:bg-muted/30 bg-muted/20">
                                      <td className="p-3 pl-12"></td>
                                      <td className="p-3 pl-12" colSpan={2}>
                                        {editingProduct === product.idProduct ? (
                                          <div className="flex gap-2 items-center">
                                            {/* Input for  ID */}
                                            <Input
                                              type="number"
                                              value={productFormData.idP ?? ''}
                                              onChange={(e) =>
                                                setProductFormData((prev) => ({
                                                  ...prev,
                                                  idP: e.target.value ? parseInt(e.target.value) : 0,
                                                }))
                                              }
                                              placeholder="ID"
                                              className="w-16"
                                            />
                                            {/* Input for  Barcode */}
                                            <Input
                                              value={productFormData.barcode ?? ''}
                                              onChange={(e) =>
                                                setProductFormData((prev) => ({
                                                  ...prev,
                                                  barcode: e.target.value || null,
                                                }))
                                              }
                                              placeholder="Barcode"
                                              className="w-20"
                                            />
                                            {/* Input for  Company */}
                                            <Input
                                              value={productFormData.company ?? ''}
                                              onChange={(e) =>
                                                setProductFormData((prev) => ({
                                                  ...prev,
                                                  company: e.target.value || null,
                                                }))
                                              }
                                              placeholder="Company"
                                              className="w-20"
                                            />
                                            {/* Input for  Code */}
                                            <Input
                                              value={productFormData.code ?? ''}
                                              onChange={(e) =>
                                                setProductFormData((prev) => ({
                                                  ...prev,
                                                  code: e.target.value || null,
                                                }))
                                              }
                                              placeholder="Code"
                                              className="w-16"
                                            />
                                            {/* Input for  Model */}
                                            <Input
                                              value={productFormData.model ?? ''}
                                              onChange={(e) =>
                                                setProductFormData((prev) => ({
                                                  ...prev,
                                                  model: e.target.value || null,
                                                }))
                                              }
                                              placeholder="Model"
                                              className="w-16"
                                            />
                                            {validationErrors[product.idProduct.toString()]?.idP && (
                                              <span className="text-red-500 text-xs">
                                                {validationErrors[product.idProduct.toString()]?.idP}
                                              </span>
                                            )}
                                          </div>
                                        ) : (
                                          <span>
                                            {product.idP} - {product.barcode || 'No Barcode'} - {product.company || 'No Company'} - {product.code || 'No Code'} - {product.model || 'No Model'}
                                          </span>
                                        )}
                                      </td>
                                      <td className="p-3">
                                        <div className="flex gap-2">
                                          {editingProduct === product.idProduct ? (
                                            <>
                                              {/* Button for Save Product */}
                                              <button
                                                onClick={() => handleSaveProduct(product)}
                                                disabled={saving}
                                                className="text-green-600 hover:text-green-700 disabled:opacity-50"
                                              >
                                                Save
                                              </button>
                                              {/* Button for Cancel Product */}
                                              <button
                                                onClick={cancelEditProduct}
                                                disabled={saving}
                                                className="text-gray-600 hover:text-gray-700 disabled:opacity-50"
                                              >
                                                Cancel
                                              </button>
                                            </>
                                          ) : (
                                            <>
                                              {/* Button for Edit Product */}
                                              <button
                                                onClick={() => startEditProduct(product)}
                                                disabled={saving}
                                                className="text-blue-600 hover:text-blue-700 disabled:opacity-50"
                                              >
                                                Edit
                                              </button>
                                              {/* Button for Delete Product */}
                                              <button
                                                onClick={() => handleDeleteProduct(product.idProduct)}
                                                disabled={saving}
                                                className="text-red-600 hover:text-red-700 disabled:opacity-50"
                                              >
                                                {/* Icon for Delete */}
                                                <Trash2 className="h-4 w-4" />
                                              </button>
                                            </>
                                          )}
                                        </div>
                                      </td>
                                    </tr>
                                  ))}
                              </>
                            )}
                          </Fragment>
                        ))}
                    </>
                  )}
                </Fragment>
              ))}
              {categories.length === 0 && (
                <tr key="no-categories">
                  <td colSpan={4} className="p-8 text-center text-muted-foreground">
                    No categories found. Click "Add Category" to create one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
