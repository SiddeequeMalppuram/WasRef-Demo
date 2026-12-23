//#region web/src/features/Bulk_Prod/Bulk_ProdProduct/BulkProdProductEdit.tsx
/**
 * This component serves as a bulk product management editor with a form-based editing approach.
 *
 * Admins can view bulk products in a table and edit/add them using a form at the top.
 * Key features:
 * - Table displays essential columns (ID, Barcode, Company, Code, Model, Sale Rate, Stock, Location)
 * - Form at the top for editing selected products or adding new ones
 * - Real-time validation feedback
 * - Save functionality
 * - Search and sort capabilities
 */
//#endregion

import { useState, useEffect, useMemo } from 'react'
import { Loader2, Plus, Search, Trash2 } from 'lucide-react'
import { Card, CardContent } from '../../../components/ui/card'
import { Input } from '../../../components/ui/input'
import { AibCardError, AibCardSuccess } from '../../../core/AibComponents/AibCard'
import { AibButtonSave, AibButtonRefresh, AibButtonPlusSM } from '../../../core/AibComponents/AibButton'
import { AibLabel } from '../../../core/AibComponents/Aiblabel'
import type { BulkProductRow } from './BulkProdProductEdit.types'
import {
  loadData,
  saveChanges,
  hasUnsavedChanges,
  createInitialFormData,
  deleteProduct,
} from './BulkProdProductEdit.utils'
import { getBulkProdItems, getBulkProdCategories } from '../Bulk_Prod.api'
import type { BulkProdItemDTO, BulkProdCategoryDTO } from '../Bulk_Prod.types'

/* Main component: Renders bulk product management editor with form-based editing
   Handles all state management, data loading, validation, and saving logic for bulk product management
*/
export function BulkProdProductEdit() {

  // State for bulk products list - this is the main data source for the table and form,
  // and is updated as users make changes in the form or when data is loaded/saved
  const [products, setProducts] = useState<BulkProductRow[]>([])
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
  const [validationErrors, setValidationErrors] = useState<{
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
  const [formData, setFormData] = useState<Partial<BulkProductRow>>(() => createInitialFormData())

  // Search term for filtering products in the table - this allows users to quickly find products by name, barcode, code, etc.
  const [searchTerm, setSearchTerm] = useState('')
  // Sort configuration for sorting products in the table by different columns and directions -
  // this enhances usability by allowing users to organize the product list according to their preferences
  const [sortBy, setSortBy] = useState<'idProduct' | 'idP' | 'item' | 'company' | 'model' | 'code' | 'sRate' | 'stock'>('idP')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')

  // Lookup data state for dropdowns
  const [items, setItems] = useState<BulkProdItemDTO[]>([])
  const [categories, setCategories] = useState<BulkProdCategoryDTO[]>([])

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

  /* This useEffect hook is responsible for loading the initial bulk product data when the component mounts.
     It calls the loadData function, which fetches bulk product data from the server and updates the
     products state. It also manages the loading and error states to provide feedback to the user during the data fetching process.
  */
  useEffect(() => {
    loadData(setLoading, setError, setProducts)
    // Load lookup data
    getBulkProdItems()
      .then(setItems)
      .catch(err => setError(`Failed to load items: ${err.message}`))
    getBulkProdCategories()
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
        formData as BulkProductRow,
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
        (p.barcode?.toLowerCase().includes(lowerSearch) ?? false) ||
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
          aValue = a.idP
          bValue = b.idP
          break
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
        case 'sRate':
          aValue = a.sRate
          bValue = b.sRate
          break
        case 'stock':
          aValue = a.stock
          bValue = b.stock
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
  const handleSelectProduct = (product: BulkProductRow) => {
    if (formDirty && !confirm('You have unsaved changes. Do you want to discard them?')) {
      return
    }
    setSelectedProductId(product.idProduct)
    setFormMode('edit')
    setFormData({ ...product })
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

    if (!formData.idP) {
      setValidationErrors({ [formData.idProduct ?? 'new']: { idP: 'Product ID is required' } })
      return
    }

    setValidationErrors({})
    setPendingSave(true)
  }

  // Handle deleting a product
  const handleDeleteProduct = async (id: number) => {
    if (confirm('Are you sure you want to delete this bulk product?')) {
      await deleteProduct(id, setLoading, setError, setProducts)
      if (selectedProductId === id) {
        setSelectedProductId(null)
        setFormMode('add')
        setFormData(createInitialFormData())
        setFormDirty(false)
      }
    }
  }

  // Handle form field changes
  const handleFormChange = (field: keyof BulkProductRow, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    setFormDirty(true)
  }

  // Handle refresh
  const handleRefresh = () => {
    if (formDirty && !confirm('You have unsaved changes. Do you want to discard them?')) {
      return
    }
    loadData(setLoading, setError, setProducts)
    setFormDirty(false)
  }

  return (
    
      
    <div className="space-y-4 bg-blue-50">
      {/* Page Header */}
      
          <div className=" w-full flex gap-4 items-center px-4 py-4 justify-between bg-blue-950"> 
             <div className="relative max-w-md w-full">
              {/* Input for  Search products */}
              <Input
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="max-w-sm w-full pl-8"
                disabled={saving}
              />
              <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">
                <Search className="h-4 w-4" />
              </div>
      </div>
        <h1 className="text-2xl font-bold text-white">Bulk Products </h1>
        <div className="flex gap-2 mt-3">
          {/* AibButton for  Refresh */}
          <AibButtonRefresh onClick={handleRefresh} loading={loading} additionalDisabled={saving} />
          {/* AibButton for  Add */}
          <AibButtonPlusSM onClick={handleAddProduct} text="Add Product" />
          {/* AibButton for  Save */}
          <AibButtonSave onClick={handleSave} saving={saving} hasUnsavedChanges={formDirty} />
          
        </div>
</div>
      {/* AibCard for  Error */}
      {error && <AibCardError error={error} />}

      {/* AibCard for  Success */}
      {success && (
        <AibCardSuccess message="Changes saved successfully!" />
      )}

      {/* Form Card */}
      {/* Card for  Form */}
      <Card className='mx-3' >
        <CardContent className="p-2 ">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-10 gap-3">
            {/* ID */}
            <div className="space-y-1">
              {/* AibLabel for  Product ID */}
              <AibLabel htmlFor="idP">Product ID *</AibLabel>
              {/* Input for  Product ID */}
              <Input
                id="idP"
                type="number"
                value={formData.idP ?? ''}
                onChange={(e) => handleFormChange('idP', parseInt(e.target.value) || 0)}
                disabled={saving}
              />
              {validationErrors[formData.idProduct ?? 'new']?.idP && (
                <span className="text-red-500 text-xs">
                  {validationErrors[formData.idProduct ?? 'new']?.idP}
                </span>
              )}
            </div>

            <div>
              {/* AibLabel for  Barcode */}
              <AibLabel htmlFor="barcode">Barcode</AibLabel>
              {/* Input for  Barcode */}
              <Input
                id="barcode"
                value={formData.barcode ?? ''}
                onChange={(e) => handleFormChange('barcode', e.target.value || null)}
                disabled={saving}
              />
            </div>

            <div>
              {/* AibLabel for  Item */}
              <AibLabel htmlFor="idItem">Item *</AibLabel>
              {/* Select for Item */}
              <select
                id="idItem"
                title="Select Item"
                value={formData.idItem ?? ''}
                onChange={(e) => handleFormChange('idItem', parseInt(e.target.value) || 0)}
                disabled={saving}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
              >
                <option value="">Select Item</option>
                {items.map((item) => (
                  <option key={item.idItem} value={item.idItem}>
                    {item.item}
                  </option>
                ))}
              </select>
              {validationErrors[formData.idProduct ?? 'new']?.idItem && (
                <span className="text-red-500 text-xs">
                  {validationErrors[formData.idProduct ?? 'new']?.idItem}
                </span>
              )}
            </div>

            <div>
              {/* AibLabel for  Company */}
              <AibLabel htmlFor="company">Company</AibLabel>
              {/* Input for  Company */}
              <Input
                id="company"
                value={formData.company ?? ''}
                onChange={(e) => handleFormChange('company', e.target.value || null)}
                disabled={saving}
              />
            </div>

            <div>
              {/* AibLabel for  Code */}
              <AibLabel htmlFor="code">Code</AibLabel>
              {/* Input for  Code */}
              <Input
                id="code"
                value={formData.code ?? ''}
                onChange={(e) => handleFormChange('code', e.target.value || null)}
                disabled={saving}
              />
            </div>

            <div>
              {/* AibLabel for  Model */}
              <AibLabel htmlFor="model">Model</AibLabel>
              {/* Input for  Model */}
              <Input
                id="model"
                value={formData.model ?? ''}
                onChange={(e) => handleFormChange('model', e.target.value || null)}
                disabled={saving}
              />
            </div>

            <div>
              {/* AibLabel for  Purchase Rate */}
              <AibLabel htmlFor="pRate">Purchase Rate</AibLabel>
              {/* Input for  Purchase Rate */}
              <Input
                id="pRate"
                type="number"
                step="0.01"
                value={formData.pRate ?? 0}
                onChange={(e) => handleFormChange('pRate', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            <div>
              {/* AibLabel for  Margin */}
              <AibLabel htmlFor="margin">Margin</AibLabel>
              {/* Input for  Margin */}
              <Input
                id="margin"
                type="number"
                step="0.01"
                value={formData.margin ?? 0}
                onChange={(e) => handleFormChange('margin', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            <div>
              {/* AibLabel for  Margin Rate */}
              <AibLabel htmlFor="mRate">Margin Rate</AibLabel>
              {/* Input for  Margin Rate */}
              <Input
                id="mRate"
                type="number"
                step="0.01"
                value={formData.mRate ?? 0}
                onChange={(e) => handleFormChange('mRate', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            <div>
              {/* AibLabel for  Sale Rate */}
              <AibLabel htmlFor="sRate">Sale Rate</AibLabel>
              {/* Input for  Sale Rate */}
              <Input
                id="sRate"
                type="number"
                step="0.01"
                value={formData.sRate ?? 0}
                onChange={(e) => handleFormChange('sRate', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            {/* Required Quantity */}
            <div>
              {/* AibLabel for  Required Qty */}
              <AibLabel htmlFor="reqQty">Required Qty</AibLabel>
              {/* Input for  Required Qty */}
              <Input
                id="reqQty"
                type="number"
                value={formData.reqQty ?? 5}
                onChange={(e) => handleFormChange('reqQty', parseInt(e.target.value) || 5)}
                disabled={saving}
              />
            </div>

            {/* Order Quantity */}
            <div>
              {/* AibLabel for  Order Qty */}
              <AibLabel htmlFor="orderQty">Order Qty</AibLabel>
              {/* Input for  Order Qty */}
              <Input
                id="orderQty"
                type="number"
                step="0.01"
                value={formData.orderQty ?? 1}
                onChange={(e) => handleFormChange('orderQty', parseFloat(e.target.value) || 1)}
                disabled={saving}
              />
            </div>

            <div>
              {/* AibLabel for  Open Stock */}
              <AibLabel htmlFor="openStock">Open Stock</AibLabel>
              {/* Input for  Open Stock */}
              <Input
                id="openStock"
                type="number"
                step="0.01"
                value={formData.openStock ?? 0}
                onChange={(e) => handleFormChange('openStock', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            <div>
              {/* AibLabel for  Purchase */}
              <AibLabel htmlFor="purchase">Purchase</AibLabel>
              {/* Input for  Purchase */}
              <Input
                id="purchase"
                type="number"
                step="0.01"
                value={formData.purchase ?? 0}
                onChange={(e) => handleFormChange('purchase', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            <div>
              {/* AibLabel for  Sale */}
              <AibLabel htmlFor="sale">Sale</AibLabel>
              {/* Input for  Sale */}
              <Input
                id="sale"
                type="number"
                step="0.01"
                value={formData.sale ?? 0}
                onChange={(e) => handleFormChange('sale', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            <div>
              {/* AibLabel for  Damage */}
              <AibLabel htmlFor="damage">Damage</AibLabel>
              {/* Input for  Damage */}
              <Input
                id="damage"
                type="number"
                step="0.01"
                value={formData.damage ?? 0}
                onChange={(e) => handleFormChange('damage', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            <div>
              {/* AibLabel for  Correction */}
              <AibLabel htmlFor="correction">Correction</AibLabel>
              {/* Input for  Correction */}
              <Input
                id="correction"
                type="number"
                step="0.01"
                value={formData.correction ?? 0}
                onChange={(e) => handleFormChange('correction', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            <div>
              {/* AibLabel for  Discount */}
              <AibLabel htmlFor="dis">Discount</AibLabel>
              {/* Input for  Discount */}
              <Input
                id="dis"
                type="number"
                value={formData.dis ?? 0}
                onChange={(e) => handleFormChange('dis', parseInt(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            <div>
              {/* AibLabel for  Location */}
              <AibLabel htmlFor="location">Location</AibLabel>
              {/* Input for  Location */}
              <Input
                id="location"
                value={formData.location ?? ''}
                onChange={(e) => handleFormChange('location', e.target.value || null)}
                disabled={saving}
              />
            </div>
          </div>

        </CardContent>
      </Card>

      {/* Products Table */}
      {/* Card for  Products */}
      <Card className='mx-3'>
        <CardContent className="p-4">
        

          {/* Table */}
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : (
            <table className="w-full border-collapse min-h-[300px]">
              <thead>
                <tr className="border-b">
                  {/* Table Headers */}
                  <th
                    className="text-left p-3 font-medium cursor-pointer hover:bg-muted/30"
                    onClick={() => handleSort('idP')}
                  >
                    ID {sortBy === 'idP' && (sortDirection === 'asc' ? '?' : '?')}
                  </th>
                  <th className="text-left p-3 font-medium">Barcode</th>
                  <th
                    className="text-left p-3 font-medium cursor-pointer hover:bg-muted/30"
                    onClick={() => handleSort('item')}
                  >
                    Item {sortBy === 'item' && (sortDirection === 'asc' ? '?' : '?')}
                  </th>
                  <th
                    className="text-left p-3 font-medium cursor-pointer hover:bg-muted/30"
                    onClick={() => handleSort('company')}
                  >
                    Company {sortBy === 'company' && (sortDirection === 'asc' ? '?' : '?')}
                  </th>
                  <th
                    className="text-left p-3 font-medium cursor-pointer hover:bg-muted/30"
                    onClick={() => handleSort('code')}
                  >
                    Code {sortBy === 'code' && (sortDirection === 'asc' ? '?' : '?')}
                  </th>
                  <th
                    className="text-left p-3 font-medium cursor-pointer hover:bg-muted/30"
                    onClick={() => handleSort('model')}
                  >
                    Model {sortBy === 'model' && (sortDirection === 'asc' ? '?' : '?')}
                  </th>
                  <th
                    className="text-left p-3 font-medium cursor-pointer hover:bg-muted/30"
                    onClick={() => handleSort('sRate')}
                  >
                    Sale Rate {sortBy === 'sRate' && (sortDirection === 'asc' ? '?' : '?')}
                  </th>
                  <th
                    className="text-left p-3 font-medium cursor-pointer hover:bg-muted/30"
                    onClick={() => handleSort('stock')}
                  >
                    Stock {sortBy === 'stock' && (sortDirection === 'asc' ? '?' : '?')}
                  </th>
                  <th className="text-left p-3 font-medium">Location</th>
                  <th className="text-left p-3 font-medium w-20">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredAndSortedProducts.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="p-4 text-center text-muted-foreground">
                      No bulk products found. Add a new product to get started.
                    </td>
                  </tr>
                ) : (
                  filteredAndSortedProducts.map((product) => (
                    <tr
                      key={product.idProduct}
                      className={`border-b hover:bg-muted/30 cursor-pointer ${
                        selectedProductId === product.idProduct ? 'bg-muted/50' : ''
                      }`}
                      onClick={() => handleSelectProduct(product)}
                    >
                      <td className="p-3">{product.idP}</td>
                      <td className="p-3">{product.barcode ?? '-'}</td>
                      <td className="p-3">{getItemName(product.idItem)}</td>
                      <td className="p-3">{product.company ?? '-'}</td>
                      <td className="p-3">{product.code ?? '-'}</td>
                      <td className="p-3">{product.model ?? '-'}</td>
                      <td className="p-3">{product.sRate.toFixed(2)}</td>
                      <td className="p-3">{product.stock.toFixed(2)}</td>
                      <td className="p-3">{product.location ?? '-'}</td>
                      <td className="p-3">
                        {/* Button for Delete Product */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDeleteProduct(product.idProduct)
                          }}
                          disabled={saving}
                          title="Delete Product"
                          className="text-red-600 hover:text-red-700 disabled:opacity-50"
                        >
                          {/* Icon for Delete */}
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
