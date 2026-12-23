//#region web/src/features/Com/Customer/Lap/LapCustomerEdit/LapCustomerEdit.tsx
/**
 * This component serves as a customer management editor with a form-based editing approach.
 *
 * Admins can view customers in a table and edit/add them using a form at the top.
 * Key features:
 * - Table displays only essential columns (Customer Name, Phone 1, Phone 2, City, Mark, Director)
 * - Form at the top for editing selected customers or adding new ones
 * - Real-time validation feedback
 * - Save functionality
 * - Mark rating with color coding (1-4)
 * - Contact persons management (slide-out sheet)
 *
 * Hierarchy:
 *   Page root (space-y-1 on slate background)
 *     ├─ Feedback        → error card + success card
 *     ├─ Toolbar         → Search | Sort By | title | sort direction + Refresh/Save/Add
 *     ├─ Form card       → customer fields grid (identity, contact, location, flags, mark)
 *     │   └─ Contact row → Contact Persons button (edit mode only)
 *     ├─ Contact sheet   → LapCustomerContactSheet
 *     └─ Table card      → loading / empty states + sortable customers table
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useState, useEffect, useMemo } from 'react'
import { Loader2, Users, ChevronDown, ChevronUp } from 'lucide-react'
import { Card, CardContent } from '../../../../../components/ui/card'
import { Input } from '../../../../../components/ui/input'
import { Checkbox } from '../../../../../components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../../../components/ui/select'
import { AibCombobox } from '../../../../../core/AibComponents/AibCombobox'
import { AibCardError, AibCardSuccess } from '../../../../../core/AibComponents/AibCard'
import { AibButtonSave, AibButtonRefresh, AibButtonTrash2W7, AibButtonPlusSM } from '../../../../../core/AibComponents/AibButton'
import { AibLabel } from '../../../../../core/AibComponents/Aiblabel'
import type { CustomerRow } from './LapCustomerEdit.types'
import {
  loadData,
  deleteCustomer,
  saveChanges,
  hasUnsavedChanges,
  createInitialFormData,
} from './LapCustomerEdit.utils'
import { formatPhone } from '@/lib/format'
import { toTitleCase } from '@/core/lib/Aib.utils'
import { getDistinctCities } from '../../Customer.api'
import { getComResources } from '../../../Resources/Resources.api'
import { LapCustomerContactSheet } from '../LapCustomerSheet/LapCustomerContactSheet'
import { useCustomerGroups } from '../../hooks/useCustomers'

// -------------------------------------------------------------------------------
// -- Constants: mark rating options ---------------------------------------------
// -------------------------------------------------------------------------------

// Mark rating options with color coding
const MARK_RATING_OPTIONS = [
  { value: '1', label: '1 - Premium', color: 'text-green-600' },
  { value: '2', label: '2 - Good', color: 'text-blue-600' },
  { value: '3', label: '3 - Risky', color: 'text-yellow-600' },
  { value: '4', label: '4 - Bad', color: 'text-red-600' },
] as const

// -------------------------------------------------------------------------------
// -- Helpers: mark color --------------------------------------------------------
// -------------------------------------------------------------------------------

// Helper function to get color class for a given mark value
const getMarkColor = (markValue: string | null | undefined): string => {
  const option = MARK_RATING_OPTIONS.find(opt => opt.value === markValue)
  return option?.color || 'text-gray-600'
}

// Search helper: match phone numbers typed without spaces or punctuation.
const digitsOnly = (value: string | null | undefined) => (value ?? '').replace(/\D/g, '')

// -------------------------------------------------------------------------------
// -- CustomerEdit ----------------------------------------------------------------
// -------------------------------------------------------------------------------

// Main component: Renders customer management editor with form-based editing
// Handles all state management, data loading, validation, and saving logic for customer management
export function LapCustomerEdit() {

  // -----------------------------------------------------------------------------
  // -- Local state ---------------------------------------------------------------
  // -----------------------------------------------------------------------------

  // State for customers
  const [customers, setCustomers] = useState<CustomerRow[]>([])
  // Loading state for initial data fetch and during save operation
  const [loading, setLoading] = useState(true)
  // Saving state to indicate when save operation is in progress and disable inputs accordingly
  const [saving, setSaving] = useState(false)
  // Error state to capture and display any errors that occur during data loading or saving operations
  const [error, setError] = useState<string | null>(null)
  // Success state to indicate when changes have been successfully saved, allowing for user feedback such as a success message or visual confirmation
  const [success, setSuccess] = useState(false)
  // Pending save state to trigger save after form state has been updated
  const [pendingSave, setPendingSave] = useState(false)
  // Validation errors state to store validation error messages for customers
  const [validationErrors, setValidationErrors] = useState<{
    [key: string]: {
      customerName?: string
    }
  }>({})
  // Selected customer ID for editing in the form
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null)
  // Form mode: 'add' for new customer, 'edit' for existing customer
  const [formMode, setFormMode] = useState<'add' | 'edit'>('add')
  // Tracks whether the current form has unsaved edits not yet staged in customers[]
  const [formDirty, setFormDirty] = useState(false)
  // Form data state
  const [formData, setFormData] = useState<Partial<CustomerRow>>(() => createInitialFormData())
  // Contact sheet state
  const [contactSheetOpen, setContactSheetOpen] = useState(false)



  // Search term for filtering customers
  const [searchTerm, setSearchTerm] = useState('')
  // Sort configuration
  const [sortBy, setSortBy] = useState<'idCustomer' | 'customerName' | 'phone1' | 'phone2' | 'city' | 'idGroup' | 'mark'>('customerName')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')
  
  // City lookup state
  const [citySuggestions, setCitySuggestions] = useState<string[]>([])
  // Director lookup state
  const [directors, setDirectors] = useState<{ idResources: number; resourceName: string }[]>([])
  const { data: customerGroups = [], error: customerGroupsError, isLoading: customerGroupsLoading } = useCustomerGroups()
  const customerGroupNames = useMemo(
    () => new Map(customerGroups.map((group) => [group.idGroup, group.groupName])),
    [customerGroups],
  )
  
  // -----------------------------------------------------------------------------
  // -- Derived options: city and address comboboxes ------------------------------
  // -----------------------------------------------------------------------------

  // Convert city suggestions to options format for AibCombobox
  const cityOptions = useMemo(() =>
    citySuggestions.map(city => ({ value: city, label: city })),
    [citySuggestions]
  )

  // Convert distinct addresses to options format for AibCombobox
  const addressOptions = useMemo(() => {
    const seen = new Set<string>()
    const options: { value: string; label: string }[] = []
    for (const c of customers) {
      if (c.address && !seen.has(c.address)) {
        seen.add(c.address)
        options.push({ value: c.address, label: c.address })
      }
    }
    return options
  }, [customers])

  // -----------------------------------------------------------------------------
  // -- Handlers: sorting ---------------------------------------------------------
  // -----------------------------------------------------------------------------

  // Handle column sorting
  const handleSort = (column: typeof sortBy) => {
    if (sortBy === column) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(column)
      setSortDirection('asc')
    }
  }

  // -----------------------------------------------------------------------------
  // -- Effects: data loading, cities and directors -------------------------------
  // -----------------------------------------------------------------------------

  // Load customers on mount
  useEffect(() => {
    loadData(setLoading, setError, setCustomers)
  }, [])



  // Load all cities (on mount and after save so new cities appear in the list)
  const reloadCities = async () => {
    try {
      const cities = await getDistinctCities()
      setCitySuggestions(cities)
    } catch (err) {
      console.error('Failed to load city suggestions:', err)
    }
  }

  useEffect(() => {
    reloadCities()
  }, [])

  // Load directors from ComResources where Director = 1
  useEffect(() => {
    const fetchDirectors = async () => {
      try {
        const resources = await getComResources()
        const dirs = resources
          .filter(r => r.Director === 1)
          .map(r => ({ idResources: r.idResources, resourceName: r.resourceName }))
        setDirectors(dirs)
      } catch (err) {
        console.error('Failed to load directors:', err)
      }
    }
    fetchDirectors()
  }, [])

  // -----------------------------------------------------------------------------
  // -- Handlers: form actions ----------------------------------------------------
  // -----------------------------------------------------------------------------

  // Wrapper functions that connect imported helper functions with component state
  const handleAddNew = () => {
    // Stage a temporary new row (isNew: true) so form edits mark hasChanges and save creates it
    const newCustomer: CustomerRow = {
      ...(createInitialFormData() as CustomerRow),
      idCustomer: Date.now(),
      isEditing: true,
      isNew: true,
      hasChanges: false,
    }
    setFormMode('add')
    setSelectedCustomerId(newCustomer.idCustomer)
    setFormData({ ...newCustomer })
    setCustomers((prev) => [newCustomer, ...prev])
    setContactSheetOpen(false)
  }

  const handleEdit = (customer: CustomerRow) => {
    setFormMode('edit')
    setSelectedCustomerId(customer.idCustomer)
    setFormData({ ...customer })
    setContactSheetOpen(false)
  }

  const handleDelete = (id: number) => {
    if (confirm('Are you sure you want to delete this customer?')) {
      deleteCustomer(id, setCustomers)
      if (selectedCustomerId === id) {
        handleAddNew()
      }
    }
  }

  const handleSave = async () => {
    const savedCustomersMap = await saveChanges(
      customers,
      setSaving,
      setError,
      setSuccess,
      setCustomers,
      setValidationErrors
    )
    
    // Update form data with saved values (remap temp ID to real DB ID for new customers)
    savedCustomersMap.forEach((savedCustomer, id) => {
      const realId = savedCustomer.idCustomer ?? id
      setCustomers((prev) =>
        prev.map((c) =>
          c.idCustomer === id ? { ...c, ...savedCustomer, idCustomer: realId } : c
        )
      )
      
      // Update form data if this is the selected customer
      if (selectedCustomerId === id) {
        setSelectedCustomerId(realId)
        setFormMode('edit')
        setFormData((prev) => ({ ...prev, ...savedCustomer, idCustomer: realId }))
      }
    })

    // Refresh city suggestions so newly saved cities appear in the dropdown
    if (savedCustomersMap.size > 0) {
      reloadCities()
    }
  }

  const handleFieldChange = (field: keyof CustomerRow, value: string | number | boolean | null) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setFormDirty(true)
    
    // Also update the customer in the list
    if (selectedCustomerId !== null) {
      setCustomers((prev) =>
        prev.map((customer) =>
          customer.idCustomer === selectedCustomerId
            ? { ...customer, [field]: value, hasChanges: true }
            : customer
        )
      )
    }
  }



  // -----------------------------------------------------------------------------
  // -- Derived rows: filtered and sorted customers -------------------------------
  // -----------------------------------------------------------------------------

  // Filter and sort customers
  const filteredAndSortedCustomers = useMemo(() => {
    let result = [...customers]

    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.trim().toLowerCase()
      const phoneTerm = digitsOnly(term)
      result = result.filter((customer) =>
        String(customer.idCustomer).includes(term) ||
        customer.customerName.toLowerCase().includes(term) ||
        customer.phone1?.toLowerCase().includes(term) ||
        customer.phone2?.toLowerCase().includes(term) ||
        customerGroupNames.get(customer.idGroup)?.toLowerCase().includes(term) ||
        (phoneTerm.length >= 3 && (
          digitsOnly(customer.phone1).includes(phoneTerm) ||
          digitsOnly(customer.phone2).includes(phoneTerm)
        )) ||
        customer.city?.toLowerCase().includes(term)
      )
    }

    // Sort
    result.sort((a, b) => {
      const aVal = sortBy === 'idGroup' ? customerGroupNames.get(a.idGroup) : a[sortBy]
      const bVal = sortBy === 'idGroup' ? customerGroupNames.get(b.idGroup) : b[sortBy]
      
      if (aVal === null || aVal === undefined) return 1
      if (bVal === null || bVal === undefined) return -1
      
      const comparison = String(aVal).localeCompare(String(bVal))
      return sortDirection === 'asc' ? comparison : -comparison
    })

    return result
  }, [customers, customerGroupNames, searchTerm, sortBy, sortDirection])

  // -----------------------------------------------------------------------------
  // -- Render --------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  return (
    <div className="space-y-1 bg-slate-50">
      {/* ======================================================================== */}
      {/* Feedback — error and success cards                                      */}
      {/* ======================================================================== */}

      {/* AibCard for  Error */}
      {error && (
        <AibCardError
          error={error}
        />
      )}
      {/* AibCard for  Success */}
      {success && (
        <AibCardSuccess
          message="Changes saved successfully!"
        />
      )}

      {/* ======================================================================== */}
      {/* Toolbar — search, sort, title and action buttons                        */}
      {/* ======================================================================== */}

      {/* Search and Sort */}

      <div className=" w-full flex gap-4 items-center px-4 py-3   bg-blue-950">
        {/* Input for  Search customers */}
        <Input
          placeholder="Search customers..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-xs"
          disabled={saving}
        />
        {/* Select for  Sort By */}
        <Select  value={sortBy} onValueChange={(value) => setSortBy(value as typeof sortBy)}>
          <SelectTrigger className="w-[180px] text-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-blue-950 text-white"> 
            <SelectItem value="idCustomer">ID</SelectItem>
            <SelectItem value="customerName">Customer Name</SelectItem>
            <SelectItem value="phone1">Phone 1</SelectItem>
            <SelectItem value="phone2">Phone 2</SelectItem>
            <SelectItem value="city">City</SelectItem>
            <SelectItem value="idGroup">Customer Group</SelectItem>
            <SelectItem value="mark">Mark</SelectItem>
          </SelectContent>
        </Select>

        <h2 className=" text-2xl font-bold text-white">Customers </h2>
        {/* Button for Sort Direction */}
        <button
          onClick={() => setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')}
          className="p-2 hover:bg-muted rounded"
          disabled={saving}
        >
          {sortDirection === 'asc' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        <div className="flex justify-end w-full gap-2">
          {/* AibButton for  Refresh */}
          <AibButtonRefresh 
            onClick={() => loadData(setLoading, setError, setCustomers)} 
            loading={loading}
            additionalDisabled={saving}
          />
          {/* AibButton for  Save */}
          <AibButtonSave 
            onClick={handleSave} 
            saving={saving}
            hasUnsavedChanges={hasUnsavedChanges(customers)}
          />
          {/* AibButton for  Add */}
          <AibButtonPlusSM
            onClick={handleAddNew}
          />
        </div>
      </div>

      {/* ======================================================================== */}
      {/* Form card — customer fields grid                                        */}
      {/* ======================================================================== */}

      {/* Main Card */}
      {/* Form Section */}
      {/* Card for  Form */}
      <Card className=" bg-white mx-3">
        <CardContent className="pb-1 space-y-4">
          {/* Form Fields - Using same grid layout as SupplierEdit */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-2 mt-2">
            <div className="space-y-1">
              {/* AibLabel for  First Name */}
              <AibLabel htmlFor="firstname">First Name *</AibLabel>
              {/* Input for  First Name */}
              <Input
                id="firstname"
                value={formData.firstname || ''}
                onChange={(e) => handleFieldChange('firstname', e.target.value)}
                disabled={saving}
              />
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Last Name */}
              <AibLabel htmlFor="lastname">Last Name</AibLabel>
              {/* Input for  Last Name */}
              <Input
                id="lastname"
                value={formData.lastname || ''}
                onChange={(e) => handleFieldChange('lastname', e.target.value || null)}
                disabled={saving}
              />
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Phone 1 */}
              <AibLabel htmlFor="phone1">Phone 1</AibLabel>
              {/* Input for  Phone 1 */}
              <Input
                id="phone1"
                value={formData.phone1 || ''}
                onChange={(e) => handleFieldChange('phone1', formatPhone(e.target.value) || null)}
                disabled={saving}
              />
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Phone 2 */}
              <AibLabel htmlFor="phone2">Phone 2</AibLabel>
              {/* Input for  Phone 2 */}
              <Input
                id="phone2"
                value={formData.phone2 || ''}
                onChange={(e) => handleFieldChange('phone2', formatPhone(e.target.value) || null)}
                disabled={saving}
              />
            </div>

            <div className="space-y-1">
              {/* AibLabel for  City */}
              <AibLabel htmlFor="city">City</AibLabel>
              {/* AibCombobox for  City */}
              <AibCombobox
                value={formData.city || null}
                onChange={(value) => handleFieldChange('city', value as string | null)}
                options={cityOptions}
                disabled={saving}
                placeholder="Select or type city..."
                allowCreate
                onCreate={(value) => {
                  // Proper-case the new city and add it to the suggestions list immediately
                  const city = toTitleCase(value.trim())
                  setCitySuggestions((prev) =>
                    prev.some((c) => c.toLowerCase() === city.toLowerCase()) ? prev : [...prev, city]
                  )
                  return city
                }}
              />
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Customer Group */}
              <AibLabel htmlFor="customerGroup">Customer Group</AibLabel>
              {/* Select for  Customer Group */}
              <select
                id="customerGroup"
                className="customer-group-select w-full bg-background text-sm"
                value={formData.idGroup ?? 1}
                onChange={(e) => handleFieldChange('idGroup', Number(e.target.value))}
                disabled={saving || customerGroupsLoading}
              >
                {customerGroups.map((group) => (
                  <option key={group.idGroup} value={group.idGroup}>{group.groupName}</option>
                ))}
              </select>
              {customerGroupsError && (
                <p className="text-xs text-destructive" role="alert">Failed to load customer groups.</p>
              )}
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Address */}
              <AibLabel htmlFor="address">Address</AibLabel>
              {/* AibCombobox for  Address */}
              <AibCombobox
                value={formData.address || null}
                onChange={(value) => handleFieldChange('address', value as string | null)}
                options={addressOptions}
                disabled={saving}
                placeholder="Select or type address..."
                allowCreate
                onCreate={(value) => toTitleCase(value.trim())}
              />
            </div>

            <div className="space-y-1">
              {/* AibLabel for  TRN */}
              <AibLabel htmlFor="trn">TRN</AibLabel>
              {/* Input for  TRN */}
              <Input
                id="trn"
                value={formData.trn || ''}
                onChange={(e) => handleFieldChange('trn', e.target.value)}
                disabled={saving}
              />
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Latitude */}
              <AibLabel htmlFor="locLatitude">Latitude</AibLabel>
              {/* Input for  Latitude */}
              <Input
                id="locLatitude"
                type="number"
                step="any"
                value={formData.locLatitude || ''}
                onChange={(e) => handleFieldChange('locLatitude', e.target.value)}
                disabled={saving}
              />
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Longitude */}
              <AibLabel htmlFor="locLongitude">Longitude</AibLabel>
              {/* Input for  Longitude */}
              <Input
                id="locLongitude"
                type="number"
                step="any"
                value={formData.locLongitude || ''}
                onChange={(e) => handleFieldChange('locLongitude', e.target.value)}
                disabled={saving}
              />
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Director */}
              <AibLabel htmlFor="director">Director</AibLabel>
              {/* Select for  Director */}
              <Select
                value={String(formData.idDirector ?? '')}
                onValueChange={(value) => handleFieldChange('idDirector', Number(value))}
                disabled={saving}
              >
                <SelectTrigger id="director">
                  <SelectValue placeholder="Select director" />
                </SelectTrigger>
                <SelectContent>
                  {directors.map((d) => (
                    <SelectItem key={d.idResources} value={String(d.idResources)}>
                      {d.resourceName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Sale */}
              <AibLabel htmlFor="sale">Sale</AibLabel>
              <div className="flex items-center space-x-2 mt-2">
                {/* Checkbox for  Sale */}
                <Checkbox
                  id="sale"
                  checked={formData.sale === true}
                  onCheckedChange={(checked) => handleFieldChange('sale', !!checked)}
                  disabled={saving}
                />
                <AibLabel htmlFor="sale" className="text-sm"></AibLabel>
              </div>
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Work */}
              <AibLabel htmlFor="work">Work</AibLabel>
              <div className="flex items-center space-x-2 mt-2">
                {/* Checkbox for  Work */}
                <Checkbox
                  id="work"
                  checked={formData.work === true}
                  onCheckedChange={(checked) => handleFieldChange('work', !!checked)}
                  disabled={saving}
                />
                <AibLabel htmlFor="work" className="text-sm"></AibLabel>
              </div>
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Parts */}
              <AibLabel htmlFor="parts">Parts</AibLabel>
              <div className="flex items-center space-x-2 mt-2">
                {/* Checkbox for  Parts */}
                <Checkbox
                  id="parts"
                  checked={formData.parts === true}
                  onCheckedChange={(checked) => handleFieldChange('parts', !!checked)}
                  disabled={saving}
                />
                <AibLabel htmlFor="parts" className="text-sm"></AibLabel>
              </div>
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Bulk */}
              <AibLabel htmlFor="bulk">Bulk</AibLabel>
              <div className="flex items-center space-x-2 mt-2">
                {/* Checkbox for  Bulk */}
                <Checkbox
                  id="bulk"
                  checked={formData.bulk === true}
                  onCheckedChange={(checked) => handleFieldChange('bulk', !!checked)}
                  disabled={saving}
                />
                <AibLabel htmlFor="bulk" className="text-sm"></AibLabel>
              </div>
            </div>
            <div className="space-y-1">
              {/* AibLabel for  Mark */}
              <AibLabel htmlFor="mark" className={getMarkColor(formData.mark)}>Mark</AibLabel>
              {/* Select for  Mark */}
              <Select
                value={formData.mark || ''}
                onValueChange={(value) => handleFieldChange('mark', value)}
                disabled={saving}
              >
                <SelectTrigger id="mark" className={getMarkColor(formData.mark)}>
                  <SelectValue placeholder="Select rating" />
                </SelectTrigger>
                <SelectContent>
                  {MARK_RATING_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value} className={option.color}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

            </div>

            {/* ================================================================== */}
            {/* Contact persons — open contact sheet (edit mode only)             */}
            {/* ================================================================== */}

            {/* Contact Persons Section */}
            {formMode === 'edit' && selectedCustomerId && selectedCustomerId !== 0 && (
              <div className="border-t pt-1 mt-1">
                {/* Button for Open Contact Sheet */}
                <button
                  onClick={() => setContactSheetOpen(true)}
                  className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 flex items-center gap-1"
                  disabled={saving}
                >
                  <Users className="h-4 w-4" />
                  Contact Persons
                </button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* ======================================================================== */}
      {/* Contact persons sheet — LapCustomerContactSheet                        */}
      {/* ======================================================================== */}

      {/* Contact Persons Sheet */}
      <LapCustomerContactSheet
        isOpen={contactSheetOpen}
        onClose={() => setContactSheetOpen(false)}
        idCustomer={selectedCustomerId}
      />

      {/* ======================================================================== */}
      {/* Table card — customers table with sortable headers                      */}
      {/* ======================================================================== */}

      {/* Customers Table */}
      {/* Card for  Customers */}
      <Card className="bg-white mx-3">
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin" />
              <span className="ml-2">Loading customers...</span>
            </div>
          ) : filteredAndSortedCustomers.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No customers found
            </div>
          ) : (
            <div className="overflow-x-auto overflow-y-auto max-h-[500px]">
              <table className="w-full border-collapse">
                {/* Table Headers */}
                <thead className='bg-gray-50 text-gray-600 sticky top-0 z-10 font-semibold uppercase'>
                  <tr className="border-b bg-muted/30">
                    {/* Table Header for  ID */}
                    <th
                      className="text-left p-3 font-semibold cursor-pointer hover:bg-muted/50"
                      onClick={() => handleSort('idCustomer')}
                    >
                      ID
                      {sortBy === 'idCustomer' && (
                        <span className="ml-1">{sortDirection === 'asc' ? '↑' : '↓'}</span>
                      )}
                    </th>
                    {/* Table Header for  Customer Name */}
                    <th
                      className="text-left p-3 font-semibold  cursor-pointer hover:bg-muted/50"
                      onClick={() => handleSort('customerName')}
                    >
                      Customer Name
                      {sortBy === 'customerName' && (
                        <span className="ml-1">{sortDirection === 'asc' ? '?' : '?'}</span>
                      )}
                    </th>
                    {/* Table Header for  Phone 1 */}
                    <th
                      className="text-left p-3 font-medium cursor-pointer hover:bg-muted/50"
                      onClick={() => handleSort('phone1')}
                    >
                      Phone 1
                      {sortBy === 'phone1' && (
                        <span className="ml-1">{sortDirection === 'asc' ? '?' : '?'}</span>
                      )}
                    </th>
                    {/* Table Header for  Phone 2 */}
                    <th
                      className="text-left p-3 font-medium cursor-pointer hover:bg-muted/50"
                      onClick={() => handleSort('phone2')}
                    >
                      Phone 2
                      {sortBy === 'phone2' && (
                        <span className="ml-1">{sortDirection === 'asc' ? '?' : '?'}</span>
                      )}
                    </th>

                    {/* Table Header for  City */}
                    <th className="text-left px-4 py-3 font-medium border-r border-border cursor-pointer hover:bg-gray-200" onClick={() => handleSort('city')}>
                      City
                      {sortBy === 'city' && (
                        <span className="ml-1">{sortDirection === 'asc' ? '?' : '?'}</span>
                      )}
                    </th>

                    {/* Table Header for  Customer Group */}
                    <th
                      className="text-left p-3 font-medium cursor-pointer hover:bg-muted/50"
                      onClick={() => handleSort('idGroup')}
                    >
                      Customer Group
                      {sortBy === 'idGroup' && (
                        <span className="ml-1">{sortDirection === 'asc' ? '↑' : '↓'}</span>
                      )}
                    </th>

                    {/* Table Header for  Mark */}
                    <th
                      className="text-left p-3 font-medium cursor-pointer hover:bg-muted/50"
                      onClick={() => handleSort('mark')}
                    >

                      Mark
                      {sortBy === 'mark' && (
                        <span className="ml-1">{sortDirection === 'asc' ? '?' : '?'}</span>
                      )}
                    </th>
                    {/* Table Header for  Director */}
                    <th className="text-left px-4 py-3 font-medium">
                      Director
                    </th>
                </tr>
              </thead>
              <tbody>
                {filteredAndSortedCustomers.map((customer) => (
                  <tr
                    key={customer.idCustomer}
                    className={`border-b hover:bg-muted/30 ${
                      selectedCustomerId === customer.idCustomer ? 'bg-muted/20' : ''
                    }`}
                    onClick={() => handleEdit(customer)}
                  >
                    <td className="p-3">{customer.idCustomer}</td>
                    <td className="p-3">{customer.customerName}</td>
                    <td className="p-3">{customer.phone1 || '-'}</td>
                    <td className="p-3">{customer.phone2 || '-'}</td>
                    <td className="p-3">{customer.city || '-'}</td>
                    <td className="p-3">{customerGroupNames.get(customer.idGroup) || '-'}</td>
                    <td className={`p-3 ${getMarkColor(customer.mark)}`}>
                      {customer.mark ? MARK_RATING_OPTIONS.find(opt => opt.value === customer.mark)?.label : '-'}
                    </td>
                    <td className="p-3">
                      {directors.find(d => d.idResources === customer.idDirector)?.resourceName || '-'}
                    </td>
                  </tr>
                ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
