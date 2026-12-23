//#region web/src/features/Com/Supplier/SupplierEdit.tsx
/**
 * This component serves as a supplier management editor with a form-based editing approach.
 *
 * Admins can view suppliers in a table and edit/add them using a form at the top.
 * Key features:
 * - Table displays only essential columns (Supplier Name, Phone 1, Phone 2, City, Mark)
 * - Form at the top for editing selected suppliers or adding new ones
 * - Real-time validation feedback
 * - Save functionality
 * - Mark rating with color coding (1-4)
 * - Contact persons management (expandable section)
 */
//#endregion

import { useState, useEffect, useMemo } from 'react'
import { Loader2, Trash2, Plus, Edit2, ChevronDown, ChevronUp } from 'lucide-react'
import { Card, CardContent } from '../../../components/ui/card'
import { Input } from '../../../components/ui/input'
import { Checkbox } from '../../../components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select'
import { AibCombobox } from '../../../core/AibComponents/AibCombobox'
import { AibCardError, AibCardSuccess } from '../../../core/AibComponents/AibCard'
import { AibButtonSave, AibButtonRefresh, AibButtonTrash2W7, AibButtonPlusSM } from '../../../core/AibComponents/AibButton'
import { AibLabel } from '../../../core/AibComponents/Aiblabel'
import { Button } from '../../../components/ui/button'
import type { SupplierRow } from './SupplierEdit.types'
import type { ComSupplierContactDTO } from './Supplier.types'
import {
  loadData,
  deleteSupplier,
  saveChanges,
  hasUnsavedChanges,
  createInitialFormData,
} from './SupplierEdit.utils'
import { formatPhone } from '@/lib/format'
import { toTitleCase } from '@/core/lib/Aib.utils'
import { getSupplierContacts, createSupplierContact, updateSupplierContact, deleteSupplierContact, getDistinctCities } from './Supplier.api'
import { getComResources } from '../Resources/Resources.api'

// Mark rating options with color coding
const MARK_RATING_OPTIONS = [
  { value: '1', label: '1 - Premium', color: 'text-green-600' },
  { value: '2', label: '2 - Good', color: 'text-blue-600' },
  { value: '3', label: '3 - Risky', color: 'text-yellow-600' },
  { value: '4', label: '4 - Bad', color: 'text-red-600' },
] as const

// Helper function to get color class for a given mark value
const getMarkColor = (markValue: string | null | undefined): string => {
  const option = MARK_RATING_OPTIONS.find(opt => opt.value === markValue)
  return option?.color || 'text-gray-600'
}

// Main component: Renders supplier management editor with form-based editing
// Handles all state management, data loading, validation, and saving logic for supplier management
export function SupplierEdit() {

  // State for suppliers
  const [suppliers, setSuppliers] = useState<SupplierRow[]>([])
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
  // Validation errors state to store validation error messages for suppliers
  const [validationErrors, setValidationErrors] = useState<{
    [key: string]: {
      supplierName?: string
    }
  }>({})
  // Selected supplier ID for editing in the form
  const [selectedSupplierId, setSelectedSupplierId] = useState<number | null>(null)
  // Form mode: 'add' for new supplier, 'edit' for existing supplier
  const [formMode, setFormMode] = useState<'add' | 'edit'>('add')
  // Tracks whether the current form has unsaved edits not yet staged in suppliers[]
  const [formDirty, setFormDirty] = useState(false)
  // Form data state
  const [formData, setFormData] = useState<Partial<SupplierRow>>(() => createInitialFormData())

  // Contacts state for selected supplier
  const [contacts, setContacts] = useState<ComSupplierContactDTO[]>([])
  const [editingContactId, setEditingContactId] = useState<number | null>(null)
  const [isAddingContact, setIsAddingContact] = useState(false)
  const [isContactsExpanded, setIsContactsExpanded] = useState(false)
  const [newContact, setNewContact] = useState<Partial<ComSupplierContactDTO>>({
    contactName: '',
    phoneNumber: '',
    position: '',
  })

  // Search term for filtering suppliers
  const [searchTerm, setSearchTerm] = useState('')
  // Sort configuration
  const [sortBy, setSortBy] = useState<'idSupplier' | 'supplierName' | 'phone1' | 'phone2' | 'city' | 'mark'>('supplierName')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')
  
  // City lookup state
  const [citySuggestions, setCitySuggestions] = useState<string[]>([])
  // Director lookup state
  const [directors, setDirectors] = useState<{ idResources: number; resourceName: string }[]>([])
  
  // Convert city suggestions to options format for AibCombobox
  const cityOptions = useMemo(() =>
    citySuggestions.map(city => ({ value: city, label: city })),
    [citySuggestions]
  )

  // Convert distinct addresses to options format for AibCombobox
  const addressOptions = useMemo(() => {
    const seen = new Set<string>()
    const options: { value: string; label: string }[] = []
    for (const s of suppliers) {
      if (s.address && !seen.has(s.address)) {
        seen.add(s.address)
        options.push({ value: s.address, label: s.address })
      }
    }
    return options
  }, [suppliers])

  // Handle column sorting
  const handleSort = (column: typeof sortBy) => {
    if (sortBy === column) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(column)
      setSortDirection('asc')
    }
  }

  // Load suppliers on mount
  useEffect(() => {
    loadData(setLoading, setError, setSuppliers)
  }, [])

  // Load contacts when a supplier is selected
  useEffect(() => {
    if (selectedSupplierId && selectedSupplierId !== 0) {
      getSupplierContacts(selectedSupplierId)
        .then(setContacts)
        .catch(err => setError(`Failed to load contacts: ${err.message}`))
    } else {
      setContacts([])
    }
  }, [selectedSupplierId])

  // Load all cities (on mount and after save so new cities appear in the list)
  const reloadCities = async () => {
    try {
      const cities = await getDistinctCities()
      console.log('[City Lookup] Cities fetched:', cities)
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

  // Wrapper functions that connect imported helper functions with component state
  const handleAddNew = () => {
    setFormMode('add')
    setSelectedSupplierId(0)
    setFormData(createInitialFormData())
    setContacts([])
    setIsContactsExpanded(false)
  }

  const handleEdit = (supplier: SupplierRow) => {
    setFormMode('edit')
    setSelectedSupplierId(supplier.idSupplier)
    setFormData({ ...supplier })
    setContacts([])
    setIsContactsExpanded(false)
  }

  const handleDelete = (id: number) => {
    if (confirm('Are you sure you want to delete this supplier?')) {
      deleteSupplier(id, setSuppliers)
      if (selectedSupplierId === id) {
        handleAddNew()
      }
    }
  }

  const handleSave = async () => {
    const savedSuppliersMap = await saveChanges(
      suppliers,
      setSaving,
      setError,
      setSuccess,
      setSuppliers,
      setValidationErrors
    )
    
    // Update form data with saved values
    savedSuppliersMap.forEach((savedSupplier, id) => {
      setSuppliers((prev) =>
        prev.map((s) =>
          s.idSupplier === id ? { ...s, ...savedSupplier } : s
        )
      )
      
      // Update form data if this is the selected supplier
      if (selectedSupplierId === id) {
        setFormData((prev) => ({ ...prev, ...savedSupplier }))
      }
    })

    // Refresh city suggestions so newly saved cities appear in the dropdown
    if (savedSuppliersMap.size > 0) {
      reloadCities()
    }
  }

  const handleFieldChange = (field: keyof SupplierRow, value: string | number | boolean | null) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setFormDirty(true)
    
    // Also update the supplier in the list
    if (selectedSupplierId !== null) {
      setSuppliers((prev) =>
        prev.map((supplier) =>
          supplier.idSupplier === selectedSupplierId
            ? { ...supplier, [field]: value, hasChanges: true }
            : supplier
        )
      )
    }
  }

  // Contact persons handlers
  const handleAddContact = () => {
    setIsAddingContact(true)
    setEditingContactId(null)
    setNewContact({ contactName: '', phoneNumber: '', position: '' })
  }

  const handleEditContact = (contact: ComSupplierContactDTO) => {
    setIsAddingContact(false)
    setEditingContactId(contact.idContact)
    setNewContact(contact)
  }

  const handleSaveContact = async () => {
    if (!selectedSupplierId || selectedSupplierId === 0) return
    if (!newContact.contactName || newContact.contactName.trim() === '') return

    try {
      let savedContact: ComSupplierContactDTO
      if (editingContactId !== null) {
        // Update existing contact
        savedContact = await updateSupplierContact(selectedSupplierId, editingContactId, {
          contactName: newContact.contactName,
          phoneNumber: newContact.phoneNumber || undefined,
          position: newContact.position || undefined,
        })
      } else {
        // Create new contact
        savedContact = await createSupplierContact(selectedSupplierId, {
          idSupplier: selectedSupplierId,
          contactName: newContact.contactName,
          phoneNumber: newContact.phoneNumber || undefined,
          position: newContact.position || undefined,
        })
      }

      // Update contacts list
      setContacts((prev) =>
        editingContactId !== null
          ? prev.map((c) => c.idContact === editingContactId ? savedContact : c)
          : [...prev, savedContact]
      )

      // Reset form
      setNewContact({ contactName: '', phoneNumber: '', position: '' })
      setEditingContactId(null)
      setIsAddingContact(false)
    } catch (err) {
      console.error('Failed to save contact:', err)
      alert(err instanceof Error ? err.message : 'Failed to save contact')
    }
  }

  const handleDeleteContact = async (idContact: number) => {
    if (!confirm('Are you sure you want to delete this contact?')) return

    try {
      await deleteSupplierContact(selectedSupplierId, idContact)
      setContacts((prev) => prev.filter((c) => c.idContact !== idContact))
    } catch (err) {
      console.error('Failed to delete contact:', err)
      alert(err instanceof Error ? err.message : 'Failed to delete contact')
    }
  }

  const handleCancelContact = () => {
    setNewContact({ contactName: '', phoneNumber: '', position: '' })
    setEditingContactId(null)
    setIsAddingContact(false)
  }

  // Filter and sort suppliers
  const filteredAndSortedSuppliers = useMemo(() => {
    let result = [...suppliers]

    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      result = result.filter((supplier) =>
        supplier.supplierName.toLowerCase().includes(term) ||
        supplier.phone1?.toLowerCase().includes(term) ||
        supplier.phone2?.toLowerCase().includes(term) ||
        supplier.city?.toLowerCase().includes(term)
      )
    }

    // Sort
    result.sort((a, b) => {
      const aVal = a[sortBy]
      const bVal = b[sortBy]
      
      if (aVal === null || aVal === undefined) return 1
      if (bVal === null || bVal === undefined) return -1
      
      const comparison = String(aVal).localeCompare(String(bVal))
      return sortDirection === 'asc' ? comparison : -comparison
    })

    return result
  }, [suppliers, searchTerm, sortBy, sortDirection])

  return (
    <div className="space-y-4 bg-slate-50">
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

     
      
          {/* Search and Sort */}
    
          <div className=" w-full flex gap-4 items-center px-4 py-3   bg-blue-950">
            {/* Input for  Search suppliers */}
            <Input
              placeholder="Search suppliers..."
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
                <SelectItem value="supplierName">Supplier Name</SelectItem>
                <SelectItem value="phone1">Phone 1</SelectItem>
                <SelectItem value="phone2">Phone 2</SelectItem>
                <SelectItem value="city">City</SelectItem>
                <SelectItem value="mark">Mark</SelectItem>
              </SelectContent>
            </Select>
            
             <h2 className=" text-2xl font-bold text-white">Suppliers </h2>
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
                onClick={() => loadData(setLoading, setError, setSuppliers)} 
                loading={loading}
                additionalDisabled={saving}
              />
              {/* AibButton for  Save */}
              <AibButtonSave 
                onClick={handleSave} 
                saving={saving}
                hasUnsavedChanges={hasUnsavedChanges(suppliers)}
              />
              {/* AibButton for  Add */}
              <AibButtonPlusSM
                onClick={handleAddNew}
              />
            </div>
        </div>
        

         {/* Main Card */}
          {/* Form Section */}
         {/* Card for  Form */}
         <Card className="bg-white mx-3">
        <CardContent className="space-y-4">
           {/* Form Fields - Using same grid layout as CustomerEdit */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2 mt-2">
              <div className="space-y-1">
                {/* AibLabel for  First Name */}
                <AibLabel htmlFor="firstName">First Name *</AibLabel>
                {/* Input for  First Name */}
                <Input
                  id="firstName"
                  value={formData.firstName || ''}
                  onChange={(e) => handleFieldChange('firstName', e.target.value)}
                  disabled={saving}
                />
              </div>

              <div className="space-y-1">
                {/* AibLabel for  Last Name */}
                <AibLabel htmlFor="lastName">Last Name</AibLabel>
                {/* Input for  Last Name */}
                <Input
                  id="lastName"
                  value={formData.lastName || ''}
                  onChange={(e) => handleFieldChange('lastName', e.target.value)}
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
                  onChange={(e) => handleFieldChange('phone1', formatPhone(e.target.value))}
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
                  onChange={(e) => handleFieldChange('phone2', formatPhone(e.target.value))}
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
                    checked={formData.sale === 1}
                    onCheckedChange={(checked) => handleFieldChange('sale', checked ? 1 : 0)}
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
                    checked={formData.work === 1}
                    onCheckedChange={(checked) => handleFieldChange('work', checked ? 1 : 0)}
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
                    checked={formData.parts === 1}
                    onCheckedChange={(checked) => handleFieldChange('parts', checked ? 1 : 0)}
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
                    checked={formData.bulk === 1}
                    onCheckedChange={(checked) => handleFieldChange('bulk', checked ? 1 : 0)}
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

            {/* Contact Persons Section */}
            {selectedSupplierId && selectedSupplierId !== 0 && (
              <div className="border-t pt-4 mt-4">
                <div
                  className="flex items-center justify-between cursor-pointer"
                  onClick={() => setIsContactsExpanded(!isContactsExpanded)}
                >
                  <h3 className="text-lg font-semibold">Contact Persons</h3>
                  {/* Button for Toggle Contacts */}
                  <button className="p-1 hover:bg-muted rounded" disabled={saving}>
                    {isContactsExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                </div>

                {isContactsExpanded && (
                  <div className="mt-4 space-y-4">
                    {/* Contacts List */}
                    {contacts.length > 0 && (
                      <div className="border rounded-lg p-4 bg-muted/10">
                        <table className="w-full">
                          <thead>
                            <tr className="border-b">
                              {/* Table Headers */}
                              <th className="text-left p-3 font-medium">Name</th>
                              <th className="text-left p-3 font-medium">Phone</th>
                              <th className="text-left p-3 font-medium">Position</th>
                              <th className="text-left p-3 font-medium">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {contacts.map((contact) => (
                              <tr key={contact.idContact} className="border-b hover:bg-muted/20">
                                <td className="p-3">{contact.contactName}</td>
                                <td className="p-3">{contact.phoneNumber || '-'}</td>
                                <td className="p-3">{contact.position || '-'}</td>
                                <td className="p-3">
                                  <div className="flex gap-2">
                                    {/* Button for Edit Contact */}
                                    <button
                                      onClick={() => handleEditContact(contact)}
                                      className="p-1 hover:bg-muted rounded"
                                      disabled={saving}
                                      title="Edit contact"
                                    >
                                      {/* Icon for Edit */}
                                      <Edit2 className="h-4 w-4" />
                                    </button>
                                    {/* Button for Delete Contact */}
                                    <button
                                      onClick={() => handleDeleteContact(contact.idContact)}
                                      className="p-1 hover:bg-muted rounded"
                                      disabled={saving}
                                      title="Delete contact"
                                    >
                                      {/* Icon for Delete */}
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {/* Add/Edit Contact Form */}
                    {(isAddingContact || editingContactId !== null) && (
                      <div className="border rounded-lg p-4 bg-muted/20">
                        <h4 className="text-md font-semibold mb-4">
                          {editingContactId !== null ? 'Edit Contact' : 'Add Contact'}
                        </h4>
                        <div className="grid grid-cols-3 gap-4">
                          <div className="space-y-2">
                            {/* AibLabel for  Contact Name */}
                            <AibLabel htmlFor="contactName">Contact Name *</AibLabel>
                            {/* Input for  Contact Name */}
                            <Input
                              id="contactName"
                              value={newContact.contactName || ''}
                              onChange={(e) => setNewContact({ ...newContact, contactName: e.target.value })}
                              disabled={saving}
                            />
                          </div>
                          <div className="space-y-2">
                            {/* AibLabel for  Phone Number */}
                            <AibLabel htmlFor="phoneNumber">Phone Number</AibLabel>
                            {/* Input for  Phone Number */}
                            <Input
                              id="phoneNumber"
                              value={newContact.phoneNumber || ''}
                              onChange={(e) => setNewContact({ ...newContact, phoneNumber: e.target.value })}
                              disabled={saving}
                            />
                          </div>
                          <div className="space-y-2">
                            {/* AibLabel for  Position */}
                            <AibLabel htmlFor="position">Position</AibLabel>
                            {/* Input for  Position */}
                            <Input
                              id="position"
                              value={newContact.position || ''}
                              onChange={(e) => setNewContact({ ...newContact, position: e.target.value })}
                              disabled={saving}
                            />
                          </div>
                        </div>
                        <div className="flex gap-2 mt-4">
                          {/* Button for Save Contact */}
                          <Button
                            onClick={handleSaveContact}
                            disabled={saving}
                          >
                            {editingContactId !== null ? 'Update' : 'Add'}
                          </Button>
                          {/* Button for Cancel Contact */}
                          <button
                            onClick={handleCancelContact}
                            className="px-4 py-2 border rounded-md hover:bg-muted"
                            disabled={saving}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Add Contact Button (when not adding/editing) */}
                    {!isAddingContact && editingContactId === null && (
                      <button
                        onClick={handleAddContact}
                        className="flex items-center gap-2 px-4 py-2 border rounded-md hover:bg-muted"
                        disabled={saving}
                      >
                        {/* Icon for Add */}
                        <Plus className="h-4 w-4" />
                        Add Contact
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Suppliers Table */}
      {/* Card for  Suppliers */}
      <Card className="bg-white mx-3">
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin" />
              <span className="ml-2">Loading suppliers...</span>
            </div>
          ) : filteredAndSortedSuppliers.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No suppliers found
            </div>
          ) : (
            <div className="overflow-x-auto overflow-y-auto max-h-[500px]">
              <table className="w-full border-collapse">
                <thead className='bg-gray-50 text-gray-600 sticky top-0 z-10 font-semibold uppercase'>
                  <tr className="border-b bg-muted/30">
                    <th
                      className="text-left p-3 font-semibold  cursor-pointer hover:bg-muted/50"
                      onClick={() => handleSort('supplierName')}
                    >
                      Supplier Name
                      {sortBy === 'supplierName' && (
                        <span className="ml-1">{sortDirection === 'asc' ? '?' : '?'}</span>
                      )}
                    </th>
                    <th
                      className="text-left p-3 font-medium cursor-pointer hover:bg-muted/50"
                      onClick={() => handleSort('phone1')}
                    >
                      Phone 1
                      {sortBy === 'phone1' && (
                        <span className="ml-1">{sortDirection === 'asc' ? '?' : '?'}</span>
                      )}
                    </th>
                    <th
                      className="text-left p-3 font-medium cursor-pointer hover:bg-muted/50"
                      onClick={() => handleSort('phone2')}
                    >
                      Phone 2
                      {sortBy === 'phone2' && (
                        <span className="ml-1">{sortDirection === 'asc' ? '?' : '?'}</span>
                      )}
                    </th>
                   <th className="text-left px-4 py-3 font-medium border-r border-border cursor-pointer hover:bg-gray-200" onClick={() => handleSort('city')}>
                    City
                    {sortBy === 'city' && (
                      <span className="ml-1">{sortDirection === 'asc' ? '?' : '?'}</span>
                    )}
                  </th> 
                  <th
                    className="text-left p-3 font-medium cursor-pointer hover:bg-muted/50"
                    onClick={() => handleSort('mark')}
                  >

                    Mark
                    {sortBy === 'mark' && (
                      <span className="ml-1">{sortDirection === 'asc' ? '?' : '?'}</span>
                    )}
                  </th>
                  <th className="text-left px-4 py-3 font-medium">
                    Director
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredAndSortedSuppliers.map((supplier) => (
                  <tr
                    key={supplier.idSupplier}
                    className={`border-b hover:bg-muted/30 ${
                      selectedSupplierId === supplier.idSupplier ? 'bg-muted/20' : ''
                    }`}
                    onClick={() => handleEdit(supplier)}
                  >
                    <td className="p-3">{supplier.supplierName}</td>
                    <td className="p-3">{supplier.phone1 || '-'}</td>
                    <td className="p-3">{supplier.phone2 || '-'}</td>
                    <td className="p-3">{supplier.city || '-'}</td>
                    <td className={`p-3 ${getMarkColor(supplier.mark)}`}>
                      {supplier.mark ? MARK_RATING_OPTIONS.find(opt => opt.value === supplier.mark)?.label : '-'}
                    </td>
                    <td className="p-3">
                      {directors.find(d => d.idResources === supplier.idDirector)?.resourceName || '-'}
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
