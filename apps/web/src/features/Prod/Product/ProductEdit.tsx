//#region web/src/features/Prod/Product/ProductEdit.tsx
/**
 * This component serves as a product management editor with a form-based editing approach.
 *
 * Admins can view products in a table and edit/add them using a form at the top.
 * Key features:
 * - Table displays only essential columns (Barcode, Company, Code, Model, Sale Rate, Stock, Location)
 * - Form at the top for editing selected products or adding new ones
 * - Real-time validation feedback
 * - Save functionality
 */
//#endregion

import { useState, useEffect, useMemo } from 'react'
import { Loader2, Plus, ChevronDown, ChevronUp, Search } from 'lucide-react'
import { Card, CardContent } from '../../../components/ui/card'
import { Input } from '../../../components/ui/input'
import { AibCardError, AibCardSuccess } from '../../../core/AibComponents/AibCard'
import { AibButtonSave, AibButtonRefresh, AibButtonPlusSM } from '../../../core/AibComponents/AibButton'
import { AibLabel } from '../../../core/AibComponents/Aiblabel'
import type { ProductRow } from './ProductEdit.types'
import {
  loadData,
  saveChanges,
  hasUnsavedChanges,
  createInitialFormData,
} from './ProductEdit.utils'
import { getProdItems, getProdCategories, createProdItem } from '../Prod.api'
import type { ProdItemDTO, ProdCategoryDTO } from '../Prod.types'

/* Main component: Renders product management editor with form-based editing
   Handles all state management, data loading, validation, and saving logic for product management
*/
export function ProductEdit() {

  // State for products list - this is the main data source for the table and form,
  // and is updated as users make changes in the form or when data is loaded/saved
  const [products, setProducts] = useState<ProductRow[]>([])
  // Loading state for initial data fetch and during save operation to show loader and disable interactions
  const [loading, setLoading] = useState(true)
  // Saving state to indicate when save operation is in progress and disable inputs accordingly
  const [saving, setSaving] = useState(false)
  // Error state to capture and display any errors that occur during data loading or saving operations
  const [error, setError] = useState<string | null>(null)
  // Success state to indicate when changes have been successfully saved, allowing for user feedback such as a success message or visual confirmation
  const [success, setSuccess] = useState(false)
  // Pending save state to trigger save after form state has been updated
  const [pendingSave, setPendingSave] = useState(false)
  // Validation errors state to store validation error messages for products
  const [_validationErrors, setValidationErrors] = useState<{
    [key: string]: {
      idP?: string
      idItem?: string
    }
  }>({})
  // Selected product ID for editing in the form - this determines which product's data is loaded into the form for editing
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null)
  // Form mode: 'add' for new product, 'edit' for existing product - this helps determine form behavior and which operations to perform on save
  const [formMode, setFormMode] = useState<'add' | 'edit'>('add')
  // Tracks whether the current form has unsaved edits not yet staged in products[]
  const [formDirty, setFormDirty] = useState(false)
  // Form data state that holds the current values of the form fields for the selected product or new product being added.
  // This is updated as the user edits the form and is used to stage changes before saving.
  const [formData, setFormData] = useState<Partial<ProductRow>>(() => createInitialFormData())

  // Search term for filtering products in the table - this allows users to quickly find products by name, barcode, code, etc.
  const [searchTerm, setSearchTerm] = useState('')
  // Sort configuration for sorting products in the table by different columns and directions -
  // this enhances usability by allowing users to organize the product list according to their preferences
  const [sortBy, setSortBy] = useState<'idProduct' | 'idP' | 'category' | 'item' | 'company' | 'model' | 'code' | 'mRate'>('idP')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')

  // Lookup data state for dropdowns
  const [items, setItems] = useState<ProdItemDTO[]>([])
  const [categories, setCategories] = useState<ProdCategoryDTO[]>([])

  // State for add item form
  const [showAddItem, setShowAddItem] = useState(false)
  const [newItemName, setNewItemName] = useState('')
  const [newItemCategoryId, setNewItemCategoryId] = useState<number | 0>(0)
  const [addingItem, setAddingItem] = useState(false)

  // Handle column sorting when the user clicks on a column header -
  // this updates the sort configuration state which is then used to sort the products list in the UI
  const handleSort = (column: typeof sortBy) => {
    if (sortBy === column) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(column)
      setSortDirection('asc')
    }
  }

  /* This useEffect hook is responsible for loading the initial product data when the component mounts.
    It calls the loadData function, which fetches the product data from the server and updates the
    products state. It also manages the loading and error states to provide feedback to the user during the data fetching process.
  */
  useEffect(() => {
    loadData(setLoading, setError, setProducts)
    // Load lookup data
    getProdItems()
      .then(setItems)
      .catch(err => setError(`Failed to load items: ${err.message}`))
    getProdCategories()
      .then(setCategories)
      .catch(err => setError(`Failed to load categories: ${err.message}`))
  }, [])

  // Get the item name for a given item ID
  const getItemName = (idItem: number) => {
    const item = items.find(i => i.idItem === idItem)
    return item?.item ?? ''
  }

  // Get the category name for a given item ID
  const getCategoryName = (idItem: number) => {
    const item = items.find(i => i.idItem === idItem)
    if (!item?.idCategory) return ''
    const category = categories.find(c => c.idCategory === item.idCategory)
    return category?.categoryName ?? ''
  }

  /* This useEffect hook is responsible for handling the pending save state.
    When pendingSave is true, it triggers the save operation and then resets the pending save state.
  */
  useEffect(() => {
    if (pendingSave && formData.idProduct !== undefined) {
      saveChanges(
        formData as ProductRow,
        setSaving,
        setError,
        setSuccess,
        setProducts
      ).then(() => {
        setPendingSave(false)
        setFormDirty(false)
      })
    }
  }, [pendingSave])

  // Filtered and sorted products for display in the table
  const filteredAndSortedProducts = useMemo(() => {
    let result = products

    // Apply search filter
    if (searchTerm) {
      const lowerSearch = searchTerm.toLowerCase()
      result = result.filter(p =>
        (p.company?.toLowerCase().includes(lowerSearch) ?? false) ||
        (p.model?.toLowerCase().includes(lowerSearch) ?? false) ||
        (p.code?.toLowerCase().includes(lowerSearch) ?? false) ||
        (getItemName(p.idItem)?.toLowerCase().includes(lowerSearch) ?? false)
      )
    }

    // Apply sorting
    result = [...result].sort((a, b) => {
      let aValue: any
      let bValue: any

      switch (sortBy) {
        case 'idProduct':
          aValue = a.idProduct
          bValue = b.idProduct
          break
        case 'idP':
          aValue = a.idProduct + 1000
          bValue = b.idProduct + 1000
          break
        case 'category': {
          const aItem = items.find(i => i.idItem === a.idItem)
          const bItem = items.find(i => i.idItem === b.idItem)
          const aCategory = categories.find(c => c.idCategory === aItem?.idCategory)
          const bCategory = categories.find(c => c.idCategory === bItem?.idCategory)
          aValue = aCategory?.categoryName ?? ''
          bValue = bCategory?.categoryName ?? ''
          break
        }
        case 'item':
          aValue = getItemName(a.idItem)
          bValue = getItemName(b.idItem)
          break
        case 'company':
          aValue = a.company ?? ''
          bValue = b.company ?? ''
          break
        case 'model':
          aValue = a.model ?? ''
          bValue = b.model ?? ''
          break
        case 'code':
          aValue = a.code ?? ''
          bValue = b.code ?? ''
          break
        case 'mRate':
          aValue = a.pRate + a.margin
          bValue = b.pRate + b.margin
          break
        default:
          return 0
      }

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortDirection === 'asc'
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue)
      }

      return sortDirection === 'asc'
        ? (aValue ?? 0) - (bValue ?? 0)
        : (bValue ?? 0) - (aValue ?? 0)
    })

    return result
  }, [products, searchTerm, sortBy, sortDirection, items, categories])

  // Handle selecting a product for editing
  const handleSelectProduct = (product: ProductRow) => {
    if (formDirty && !confirm('You have unsaved changes. Do you want to discard them?')) {
      return
    }
    setSelectedProductId(product.idProduct)
    setFormMode('edit')
    setFormData({ ...product, idP: product.idProduct + 1000 })
    setFormDirty(false)
  }

  // Handle adding a new product
  const handleAddProduct = () => {
    if (formDirty && !confirm('You have unsaved changes. Do you want to discard them?')) {
      return
    }
    setSelectedProductId(null)
    setFormMode('add')
    setFormData({ ...createInitialFormData(), isNew: true })
    setFormDirty(false)
  }

  // Handle saving the form
  const handleSave = () => {
    if (!formData.idItem) {
      setValidationErrors({ [formData.idProduct ?? 'new']: { idItem: 'Item is required' } })
      return
    }

    // Calculate idP as idProduct + 1000
    const calculatedIdP = (formData.idProduct ?? 0) + 1000
    
    // Update formData with the calculated idP before saving
    setFormData(prev => ({ ...prev, idP: calculatedIdP }))
    
    setPendingSave(true)
  }

  // Handle form field changes
  const handleFieldChange = (field: keyof ProductRow, value: any) => {
    setFormData(prev => {
      const newData = { ...prev, [field]: value }
      
      // Auto-calculate M_Rate = P_Rate + Margin when either changes
      if (field === 'pRate' || field === 'margin') {
        const pRate = field === 'pRate' ? value : prev.pRate
        const margin = field === 'margin' ? value : prev.margin
        newData.mRate = (Number(pRate) || 0) + (Number(margin) || 0)
      }
      
      return newData
    })
    setFormDirty(true)
  }

  // Handle adding a new item
  const handleAddItem = async () => {
    if (!newItemName.trim() || !newItemCategoryId) return

    setAddingItem(true)
    try {
      await createProdItem({ catPartA: newItemName, idCategory: newItemCategoryId })
      setNewItemName('')
      setNewItemCategoryId(0)
      setShowAddItem(false)
      // Refresh items
      const updatedItems = await getProdItems()
      setItems(updatedItems)
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err: any) {
      setError(`Failed to add item: ${err.message}`)
    } finally {
      setAddingItem(false)
    }
  }

  return (
    <div className="space-y-4 bg-blue-50">
      {/* AibCard for  Error */}
      {error && (
        <AibCardError error={error} />
      )}
      {/* AibCard for  Success */}
      {success && (
        <AibCardSuccess message="Operation completed successfully!" />
      )}

      {/* Edit Form */}
      
          <div className=" w-full flex gap-4 items-center  p-5 shadow-md justify-between bg-blue-950"> 
             <div className="relative max-w-md w-full">
              {/* Input for  Search products */}
              <Input  
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
                disabled={saving}
              />
              <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">
                <Search className="h-4 w-4" />
              </div>
            </div>
            <h2 className="text-2xl font-semibold text-white">
              {formMode === 'add' ? 'Products' : 'Edit Product'}
            </h2>
            
            <div className="flex gap-2">
              {/* AibButton for  Save */}
              <AibButtonSave
                onClick={handleSave}
                saving={saving}
                hasUnsavedChanges={formDirty}
                saveText="Save Product"
              />
              {/* AibButton for  Refresh */}
              <AibButtonRefresh
                onClick={() => loadData(setLoading, setError, setProducts)}
                loading={loading}
                additionalDisabled={saving}
              />
              {/* AibButton for  Add */}
              <AibButtonPlusSM
                onClick={handleAddProduct}
                text="Add Product"
              />
            </div>
          </div>

       {/* Form fields */}
       {/* Card for  Form */}
      <Card className='mx-3'>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-10 gap-3">
            {/* Basic Info */}
            <div className="space-y-2">
              {/* AibLabel for  Product ID */}
              <AibLabel htmlFor="idP">Product ID *</AibLabel>
              {/* Input for  Product ID */}
              <Input
                id="idP"
                type="number"
                value={formMode === 'add' ? 'Auto-generated' : (formData.idProduct ?? 0) + 1000}
                disabled={true}
              />
            </div>

            <div className="space-y-2">
              {/* AibLabel for  Barcode */}
              <AibLabel htmlFor="barcode">Barcode</AibLabel>
              {/* Input for  Barcode */}
              <Input
                id="barcode"
                value={formData.barcode ?? ''}
                onChange={(e) => handleFieldChange('barcode', e.target.value || null)}
                disabled={saving}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                {/* AibLabel for  Item */}
                <AibLabel htmlFor="idItem">Item *</AibLabel>
                {/* Button for Toggle Add Item */}
                <button
                  type="button"
                  onClick={() => setShowAddItem(!showAddItem)}
                  className="text-xs text-primary hover:underline"
                >
                  {showAddItem ? 'Cancel' : '+ Add Item'}
                </button>
              </div>
              {showAddItem ? (
                <div className="space-y-2 p-2 border rounded-md bg-muted/30">
                  {/* Select for Category */}
                  <select
                    title="Select Category for new item"
                    value={newItemCategoryId}
                    onChange={(e) => setNewItemCategoryId(parseInt(e.target.value) || 0)}
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                  >
                    <option value="">Select Category</option>
                    {categories.map(cat => (
                      <option key={cat.idCategory} value={cat.idCategory}>
                        {cat.categoryName}
                      </option>
                    ))}
                  </select>
                  {/* Input for  Item name */}
                  <Input
                    placeholder="Item name"
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    disabled={addingItem}
                  />
                  {/* Button for Add Item */}
                  <button
                    type="button"
                    onClick={handleAddItem}
                    disabled={addingItem || !newItemName.trim() || !newItemCategoryId}
                    className="w-full h-9 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                  >
                    {addingItem ? 'Adding...' : 'Add Item'}
                  </button>
                </div>
              ) : (
                <select
                  id="idItem"
                  title="Select Item"
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                  value={formData.idItem ?? 0}
                  onChange={(e) => handleFieldChange('idItem', parseInt(e.target.value) || 0)}
                  disabled={saving}
                >
                  <option value="">Select Item</option>
                  {items.map(item => (
                    <option key={item.idItem} value={item.idItem}>
                      {item.item}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="space-y-2">
              {/* AibLabel for  Type */}
              <AibLabel htmlFor="type">Type</AibLabel>
              {/* Input for  Type */}
              <Input
                id="type"
                value={formData.type ?? ''}
                onChange={(e) => handleFieldChange('type', e.target.value || null)}
                disabled={saving}
              />
            </div>

            <div className="space-y-2">
              {/* AibLabel for  Company */}
              <AibLabel htmlFor="company">Company</AibLabel>
              {/* Input for  Company */}
              <Input
                id="company"
                value={formData.company ?? ''}
                onChange={(e) => handleFieldChange('company', e.target.value || null)}
                disabled={saving}
              />
            </div>

            <div className="space-y-2">
              {/* AibLabel for  Model */}
              <AibLabel htmlFor="model">Model</AibLabel>
              {/* Input for  Model */}
              <Input
                id="model"
                value={formData.model ?? ''}
                onChange={(e) => handleFieldChange('model', e.target.value || null)}
                disabled={saving}
              />
            </div>
            <div className="space-y-2">
              {/* AibLabel for  Code */}
              <AibLabel htmlFor="code">Code</AibLabel>
              {/* Input for  Code */}
              <Input
                id="code"
                value={formData.code ?? ''}
                onChange={(e) => handleFieldChange('code', e.target.value || null)}
                disabled={saving}
              />
            </div>
            <div className="space-y-2">
              {/* AibLabel for  Location */}
              <AibLabel htmlFor="location">Location</AibLabel>
              {/* Input for  Location */}
              <Input
                id="location"
                value={formData.location ?? ''}
                onChange={(e) => handleFieldChange('location', e.target.value || null)}
                disabled={saving}
              />
            </div>
            
           
            {/* Pricing */}
            
            <div className="space-y-2">
              {/* AibLabel for  Unit */}
              <AibLabel htmlFor="unit">Unit</AibLabel>
              {/* Input for  Unit */}
              <Input
                id="unit"
                type="number"
                step="0.01"
                value={formData.unit ?? 1}
                onChange={(e) => handleFieldChange('unit', parseFloat(e.target.value) || 1)}
                disabled={saving}
              />
            </div>

            <div className="space-y-2">
              {/* AibLabel for  P_Rate */}
              <AibLabel htmlFor="pRate">P_Rate</AibLabel>
              {/* Input for  P_Rate */}
              <Input
                id="pRate"
                type="number"
                step="0.01"
                value={formData.pRate ?? 0}
                onChange={(e) => handleFieldChange('pRate', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>
           </div>
         <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-11 gap-3">
            <div className="space-y-2">
              {/* AibLabel for  Margin */}
              <AibLabel htmlFor="margin">Margin</AibLabel>
              {/* Input for  Margin */}
              <Input
                id="margin"
                type="number"
                step="0.01"
                value={formData.margin ?? 0}
                onChange={(e) => handleFieldChange('margin', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            <div className="space-y-2">
              {/* AibLabel for  Margin Rate */}
              <AibLabel htmlFor="mRate">Margin Rate</AibLabel>
              {/* Input for  Margin Rate */}
              <Input
                id="mRate"
                type="number"
                step="0.01"
                value={formData.mRate ?? 0}
                readOnly
                disabled={saving}
                className="bg-gray-100"
              />
            </div>

            <div className="space-y-2">
              {/* AibLabel for  Sale Rate */}
              <AibLabel htmlFor="sRate">Sale Rate</AibLabel>
              {/* Input for  Sale Rate */}
              <Input
                id="sRate"
                type="number"
                step="0.01"
                value={formData.sRate ?? 0}
                onChange={(e) => handleFieldChange('sRate', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            {/* Box Pricing */}
            <div className="space-y-2">
              {/* AibLabel for  Box Qty */}
              <AibLabel htmlFor="bQty">Box Qty</AibLabel>
              {/* Input for  Box Qty */}
              <Input
                id="bQty"
                type="number"
                step="0.01"
                value={formData.bQty ?? 0}
                onChange={(e) => handleFieldChange('bQty', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            <div className="space-y-2">
              {/* AibLabel for  Box P_Rate */}
              <AibLabel htmlFor="bpRate">Box P_Rate</AibLabel>
              {/* Input for  Box P_Rate */}
              <Input
                id="bpRate"
                type="number"
                step="0.01"
                value={formData.bpRate ?? 0}
                onChange={(e) => handleFieldChange('bpRate', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            <div className="space-y-2">
              {/* AibLabel for  Box S_Rate */}
              <AibLabel htmlFor="bsRate">Box S_Rate</AibLabel>
              {/* Input for  Box S_Rate */}
              <Input
                id="bsRate"
                type="number"
                step="0.01"
                value={formData.bsRate ?? 0}
                onChange={(e) => handleFieldChange('bsRate', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            {/* Retail Pricing */}
            <div className="space-y-2">
              {/* AibLabel for  Retail Qty */}
              <AibLabel htmlFor="rQty">Retail Qty</AibLabel>
              {/* Input for  Retail Qty */}
              <Input
                id="rQty"
                type="number"
                step="0.01"
                value={formData.rQty ?? 0}
                onChange={(e) => handleFieldChange('rQty', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            <div className="space-y-2">
              {/* AibLabel for  Retail S_Rate */}
              <AibLabel htmlFor="rsRate">Retail S_Rate</AibLabel>
              {/* Input for  Retail S_Rate */}
              <Input
                id="rsRate"
                type="number"
                step="0.01"
                value={formData.rsRate ?? 0}
                onChange={(e) => handleFieldChange('rsRate', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            {/* Wholesale Pricing */}
            <div className="space-y-2">
              {/* AibLabel for  Whole S_Qty */}
              <AibLabel htmlFor="wQty">Whole S_Qty</AibLabel>
              {/* Input for  Whole S_Qty */}
              <Input
                id="wQty"
                type="number"
                step="0.01"
                value={formData.wQty ?? 0}
                onChange={(e) => handleFieldChange('wQty', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            <div className="space-y-2">
              {/* AibLabel for  Whole S_Rate */}
              <AibLabel htmlFor="wsRate">Whole S_Rate</AibLabel>
              {/* Input for  Whole S_Rate */}
              <Input
                id="wsRate"
                type="number"
                step="0.01"
                value={formData.wsRate ?? 0}
                onChange={(e) => handleFieldChange('wsRate', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            {/* Inventory */}
            <div className="space-y-2">
              {/* AibLabel for  Required Qty */}
              <AibLabel htmlFor="reqQty">Required Qty</AibLabel>
              {/* Input for  Required Qty */}
              <Input
                id="reqQty"
                type="number"
                value={formData.reqQty ?? 5}
                onChange={(e) => handleFieldChange('reqQty', parseInt(e.target.value) || 5)}
                disabled={saving}
              />
            </div>

            <div className="space-y-2">
              {/* AibLabel for  Order Box */}
              <AibLabel htmlFor="orderBox">Order Box</AibLabel>
              {/* Input for  Order Box */}
              <Input
                id="orderBox"
                type="number"
                step="0.01"
                value={formData.orderBox ?? 1}
                onChange={(e) => handleFieldChange('orderBox', parseFloat(e.target.value) || 1)}
                disabled={saving}
              />
            </div>

            {/* Stock */}
            <div className="space-y-2">
              {/* AibLabel for  Open Stock */}
              <AibLabel htmlFor="openStock">Open Stock</AibLabel>
              {/* Input for  Open Stock */}
              <Input
                id="openStock"
                type="number"
                step="0.01"
                value={formData.openStock ?? 0}
                onChange={(e) => handleFieldChange('openStock', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            <div className="space-y-2">
              {/* AibLabel for  Purchase */}
              <AibLabel htmlFor="purchase">Purchase</AibLabel>
              {/* Input for  Purchase */}
              <Input
                id="purchase"
                type="number"
                step="0.01"
                value={formData.purchase ?? 0}
                onChange={(e) => handleFieldChange('purchase', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            <div className="space-y-2">
              {/* AibLabel for  Sale */}
              <AibLabel htmlFor="sale">Sale</AibLabel>
              {/* Input for  Sale */}
              <Input
                id="sale"
                type="number"
                step="0.01"
                value={formData.sale ?? 0}
                onChange={(e) => handleFieldChange('sale', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            <div className="space-y-2">
              {/* AibLabel for  Work */}
              <AibLabel htmlFor="work">Work</AibLabel>
              {/* Input for  Work */}
              <Input
                id="work"
                type="number"
                step="0.01"
                value={formData.work ?? 0}
                onChange={(e) => handleFieldChange('work', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            <div className="space-y-2">
              {/* AibLabel for  Damage */}
              <AibLabel htmlFor="damage">Damage</AibLabel>
              {/* Input for  Damage */}
              <Input
                id="damage"
                type="number"
                step="0.01"
                value={formData.damage ?? 0}
                onChange={(e) => handleFieldChange('damage', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            <div className="space-y-2">
              {/* AibLabel for  Correction */}
              <AibLabel htmlFor="correction">Correction</AibLabel>
              {/* Input for  Correction */}
              <Input
                id="correction"
                type="number"
                step="0.01"
                value={formData.correction ?? 0}
                onChange={(e) => handleFieldChange('correction', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            {/* Flags */}
            <div className="space-y-2">
              {/* AibLabel for  Discount */}
              <AibLabel htmlFor="dis">Discount</AibLabel>
              {/* Input for  Discount */}
              <Input
                id="dis"
                type="number"
                value={formData.dis ?? 0}
                onChange={(e) => handleFieldChange('dis', parseInt(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            <div className="space-y-2">
              {/* AibLabel for  Seasons */}
              <AibLabel htmlFor="seasons">Seasons</AibLabel>
              {/* Input for  Seasons */}
              <Input
                id="seasons"
                type="number"
                value={formData.seasons ?? 0}
                onChange={(e) => handleFieldChange('seasons', parseInt(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            
            <div className="space-y-2">
              {/* AibLabel for  Supplier ID */}
              <AibLabel htmlFor="idSupplier">Supplier ID</AibLabel>
              {/* Input for  Supplier ID */}
              <Input
                id="idSupplier"
                type="number"
                value={formData.idSupplier ?? 1}
                onChange={(e) => handleFieldChange('idSupplier', parseInt(e.target.value) || 1)}
                disabled={saving}
              />
            </div>
            <div className="space-y-2">
              {/* AibLabel for  VAT */}
              <AibLabel htmlFor="vat">VAT</AibLabel>
              {/* Input for  VAT */}
              <Input
                id="vat"
                type="number"
                step="0.01"
                value={formData.vat ?? 0}
                onChange={(e) => handleFieldChange('vat', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Products Table */}
      {/* Card for  Products */}
      <Card className='mx-3'>
        <CardContent className="p-6 bg-gray-50">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="overflow-y-auto max-h-[600px] scrollbar-thin">
              <table className="w-full border-collapse min-h-[300px]">
               <thead className='bg-gray-50 text-black sticky top-0 z-10 font-semibold uppercase'>
                <tr className="border-b">
                  <th
                    className="text-left p-3 font-medium cursor-pointer hover:bg-muted/50 bg-card w-12"
                    onClick={() => handleSort('idP')}
                  >
                    IDP {sortBy === 'idP' && (sortDirection === 'asc' ? <ChevronUp className="inline h-4 w-4" /> : <ChevronDown className="inline h-4 w-4" />)}
                  </th>
                    <th
                      className="text-left p-3 font-medium cursor-pointer hover:bg-muted/50 bg-card w-24"
                      onClick={() => handleSort('category')}
                    >
                      Category {sortBy === 'category' && (sortDirection === 'asc' ? <ChevronUp className="inline h-4 w-4" /> : <ChevronDown className="inline h-4 w-4" />)}
                    </th>
                    <th
                      className="text-left p-3 font-medium cursor-pointer hover:bg-muted/50 bg-card w-24"
                      onClick={() => handleSort('item')}
                    >
                      Item {sortBy === 'item' && (sortDirection === 'asc' ? <ChevronUp className="inline h-4 w-4" /> : <ChevronDown className="inline h-4 w-4" />)}
                    </th>
                    <th
                      className="text-left p-3 font-medium cursor-pointer hover:bg-muted/50 bg-card w-24"
                      onClick={() => handleSort('company')}
                    >
                      Company {sortBy === 'company' && (sortDirection === 'asc' ? <ChevronUp className="inline h-4 w-4" /> : <ChevronDown className="inline h-4 w-4" />)}
                    </th>
                    <th
                      className="text-left p-3 font-medium cursor-pointer hover:bg-muted/50 bg-card w-24"
                      onClick={() => handleSort('model')}
                    >
                      Model {sortBy === 'model' && (sortDirection === 'asc' ? <ChevronUp className="inline h-4 w-4" /> : <ChevronDown className="inline h-4 w-4" />)}
                    </th>
                    <th
                      className="text-left p-3 font-medium cursor-pointer hover:bg-muted/50 bg-card w-24"
                      onClick={() => handleSort('code')}
                    >
                      Code {sortBy === 'code' && (sortDirection === 'asc' ? <ChevronUp className="inline h-4 w-4" /> : <ChevronDown className="inline h-4 w-4" />)}
                    </th>
                    <th
                      className="text-left p-3 font-medium cursor-pointer hover:bg-muted/50 bg-card w-16"
                      onClick={() => handleSort('mRate')}
                    >
                      M_Rate {sortBy === 'mRate' && (sortDirection === 'asc' ? <ChevronUp className="inline h-4 w-4" /> : <ChevronDown className="inline h-4 w-4" />)}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAndSortedProducts.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="p-3 text-center text-muted-foreground">
                        No products found
                      </td>
                    </tr>
                  ) : (
                    filteredAndSortedProducts.map((product) => (
                      <tr
                        key={product.idProduct}
                        className={`border-b hover:bg-muted/30 cursor-pointer ${selectedProductId === product.idProduct ? 'bg-muted/50' : ''}`}
                        onClick={() => handleSelectProduct(product)}
                      >
                        <td className="p-3">{product.idProduct + 1000}</td>
                        <td className="p-3">{getCategoryName(product.idItem) ?? '-'}</td>
                        <td className="p-3">{getItemName(product.idItem) ?? '-'}</td>
                        <td className="p-3">{product.company ?? '-'}</td>
                        <td className="p-3">{product.model ?? '-'}</td>
                        <td className="p-3">{product.code ?? '-'}</td>
                        <td className="p-3">{(product.pRate + product.margin)?.toFixed(2) ?? '-'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
