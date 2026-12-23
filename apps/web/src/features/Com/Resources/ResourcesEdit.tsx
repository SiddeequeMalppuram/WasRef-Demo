//#region web/src/features/Com/EditResources/ResourcesEdit.tsx
/**
 * This component serves as a resource management editor with a form-based editing approach.
 *
 * Admins can view resources in a table and edit/add them using a form at the top.
 * Key features:
 * - Table displays only essential columns (Resource Name, Phone 1, Phone 2, Address)
 * - Form at the top for editing selected resources or adding new ones
 * - Delete resources
 * - Real-time validation feedback
 * - Save functionality
 * - Password field (required for new login resources, optional for existing resources)
 */
//#endregion

import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, Pencil } from 'lucide-react'
import { Card, CardContent } from '../../../components/ui/card'
import { Input } from '../../../components/ui/input'
import { Checkbox } from '../../../components/ui/checkbox'

import { AibCardError, AibCardSuccess } from '../../../core/AibComponents/AibCard'
import { AibButton, AibButtonSave, AibButtonRefresh, AibButtonPlusSM } from '../../../core/AibComponents/AibButton'
import { AibLabel } from '../../../core/AibComponents/Aiblabel'
import type { ResourceRow } from './ResourcesEdit.types'

import {
  loadData,
  saveChanges,
} from './ResourcesEdit.utils'

// Main component: Renders resource management editor with form-based editing
// Handles all state management, data loading, validation, and saving logic for resource management
export function ResourcesEdit() {
  // State for resources
  const [resources, setResources] = useState<ResourceRow[]>([])
  // Loading state for initial data fetch and during save operation
  const [loading, setLoading] = useState(true)
  // Saving state to indicate when save operation is in progress and disable inputs accordingly
  const [saving, setSaving] = useState(false)
  // Error state to capture and display any errors that occur during data loading or saving operations
  const [error, setError] = useState<string | null>(null)
  // Success state to indicate when changes have been successfully saved, allowing for user feedback such as a success message or visual confirmation
  const [success, setSuccess] = useState(false)
  // Navigation hook for routing to other pages
  const navigate = useNavigate()

  // Validation errors state to store validation error messages for resources
  const [validationErrors, setValidationErrors] = useState<{
    [key: string]: {
      resourceName?: string
      password?: string
    }
  }>({})
  // Selected resource ID for editing in the form
  const [selectedResourceId, setSelectedResourceId] = useState<number | null>(null)
  // Form mode: 'add' for new resource, 'edit' for existing resource
  const [formMode, setFormMode] = useState<'add' | 'edit'>('add')
  // Sorting state
  const [sortColumn, setSortColumn] = useState<keyof ResourceRow>('resourceName')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')
  // Form data state
  const [formData, setFormData] = useState<Partial<ResourceRow>>({
    idResources: 0,
    resourceName: '',
    phone1: '',
    phone2: '',
    address: '',
    country: '',
    IN: 0,
    Login: 0,
    Password: '',
    Show: 0,
    Employee: 0,
    salary: 0,
    allowance: 0,
    bonus: 0,
    total: 0,
    AllowOverTime: 0,
    OverTimeAmo: 0,
    Yearly: 0,
    Monthly: 0,
    AllowPaid: 0,
    AllowVisa: 0,
    VisaAmo: 0,
    Cashier: 0,
    Depositor: 0,
    Investor: 0,
    Owner: 0,
    Ownership: 0,
    Partner: 0,
    Partnership: 0,
    Stakeholder: 0,
    AllowCommission: 0,
    Commission: 0,
    Producer: 0,
    Director: 0,
    Executor: 0,
    Helper: 0,
    updateId: '',
    isEditing: false,
    hasChanges: false,
    isNew: false,
    originalResourceName: '',
    originalPhone1: '',
    originalPhone2: '',
    originalAddress: '',
    originalCountry: '',
    originalIN: 0,
    originalLogin: 0,
    originalPassword: '',
    originalShow: 0,
    originalEmployee: 0,
    originalSalary: 0,
    originalAllowance: 0,
    originalBonus: 0,
    originalAllowOverTime: 0,
    originalOverTimeAmo: 0,
    originalYearly: 0,
    originalMonthly: 0,
    originalAllowPaid: 0,
    originalAllowVisa: 0,
    originalVisaAmo: 0,
    originalCashier: 0,
    originalDepositor: 0,
    originalInvestor: 0,
    originalOwner: 0,
    originalOwnership: 0,
    originalPartner: 0,
    originalPartnership: 0,
    originalStakeholder: 0,
    originalAllowCommission: 0,
    originalCommission: 0,
    originalProducer: 0,
    originalDirector: 0,
    originalExecutor: 0,
    originalHelper: 0,
    originalUpdateId: '',
  })

  // Load resources on mount
  useEffect(() => {
    loadData(setLoading, setError, setResources)
  }, [])

  // Wrapper functions that connect imported helper functions with component state

  // Load data from server and clear success message
  const handleLoadData = () => loadData(setLoading, setError, setResources, () => setSuccess(false))

  // Add new resource
  const handleAddNewResource = () => {
    setFormMode('add')
    setSelectedResourceId(null)
    // Remove any existing placeholder resource with id 0
    setResources(prev => prev.filter(r => r.idResources !== 0))
    setFormData({
      idResources: 0,
      resourceName: '',
      phone1: '',
      phone2: '',
      address: '',
      country: '',
      IN: 0,
      Login: 0,
      Password: '',
      Show: 0,
      Employee: 0,
      salary: 0,
      allowance: 0,
      bonus: 0,
      total: 0,
      AllowOverTime: 0,
      OverTimeAmo: 0,
      Yearly: 0,
      Monthly: 0,
      AllowPaid: 0,
      AllowVisa: 0,
      VisaAmo: 0,
      Cashier: 0,
      Depositor: 0,
      Investor: 0,
      Owner: 0,
      Ownership: 0,
      Partner: 0,
      Partnership: 0,
      Stakeholder: 0,
      AllowCommission: 0,
      Commission: 0,
      Producer: 0,
      Director: 0,
    Executor: 0,
    Helper: 0,
      updateId: '',
      isEditing: true,
      hasChanges: false,
      isNew: true,
      originalResourceName: '',
      originalPhone1: '',
      originalPhone2: '',
      originalAddress: '',
      originalCountry: '',
      originalIN: 0,
      originalLogin: 0,
      originalPassword: '',
      originalShow: 0,
      originalEmployee: 0,
      originalSalary: 0,
      originalAllowance: 0,
      originalBonus: 0,
      originalAllowOverTime: 0,
      originalOverTimeAmo: 0,
      originalYearly: 0,
      originalMonthly: 0,
      originalAllowPaid: 0,
      originalAllowVisa: 0,
      originalVisaAmo: 0,
      originalCashier: 0,
      originalDepositor: 0,
      originalInvestor: 0,
      originalOwner: 0,
      originalOwnership: 0,
      originalPartner: 0,
      originalPartnership: 0,
      originalStakeholder: 0,
      originalAllowCommission: 0,
      originalCommission: 0,
      originalProducer: 0,
      originalDirector: 0,
    originalExecutor: 0,
    originalHelper: 0,
      originalUpdateId: '',
        })
  }



  // Select resource for editing
  const handleSelectResource = (resource: ResourceRow) => {
    setFormMode('edit')
    setSelectedResourceId(resource.idResources)
    setFormData({ ...resource })
    // Remove any placeholder resource with id 0
    setResources(prev => prev.filter(r => r.idResources !== 0))
  }

  // Handle form field changes
  const handleFormFieldChange = (field: keyof ResourceRow, value: string | number | null) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    // Update resources array when editing an existing resource
    if (formMode === 'edit' && selectedResourceId !== null) {
      setResources(prev =>
        prev.map(resource =>
          resource.idResources === selectedResourceId
            ? { ...resource, [field]: value, hasChanges: true }
            : resource
        )
      )
    }
    // Also update resources array when in add mode (for checkbox changes)
    if (formMode === 'add') {
      setResources(prev => {
        // Ensure there is a placeholder resource with id 0 for add mode
        const hasPlaceholder = prev.some(r => r.idResources === 0)
        const newPrev = [...prev]
        if (!hasPlaceholder) {
          const placeholder: ResourceRow = {
            idResources: 0,
            resourceName: formData.resourceName || '',
            phone1: formData.phone1 || '',
            phone2: formData.phone2 || '',
            address: formData.address || '',
            country: formData.country || '',
            IN: formData.IN ?? 0,
            Login: formData.Login ?? 0,
            Password: formData.Password || '',
            Show: formData.Show ?? 0,
            Employee: formData.Employee ?? 0,
            salary: formData.salary ?? 0,
            allowance: formData.allowance ?? 0,
            bonus: formData.bonus ?? 0,
            total: formData.total ?? 0,
            AllowOverTime: formData.AllowOverTime ?? 0,
            OverTimeAmo: formData.OverTimeAmo ?? 0,
            Yearly: formData.Yearly ?? 0,
            Monthly: formData.Monthly ?? 0,
            AllowPaid: formData.AllowPaid ?? 0,
            AllowVisa: formData.AllowVisa ?? 0,
            VisaAmo: formData.VisaAmo ?? 0,
            Cashier: formData.Cashier ?? 0,
            Depositor: formData.Depositor ?? 0,
            Investor: formData.Investor ?? 0,
            Owner: formData.Owner ?? 0,
            Ownership: formData.Ownership ?? 0,
            Partner: formData.Partner ?? 0,
            Partnership: formData.Partnership ?? 0,
            AllowCommission: formData.AllowCommission ?? 0,
            Commission: formData.Commission ?? 0,
            Producer: formData.Producer ?? 0,
            Director: formData.Director ?? 0,
            Executor: formData.Executor ?? 0,
            Helper: formData.Helper ?? 0,
            updateId: formData.updateId || '',
            isEditing: true,
            hasChanges: true,
            isNew: true,
            originalResourceName: formData.originalResourceName || '',
            originalPhone1: formData.originalPhone1 || '',
            originalPhone2: formData.originalPhone2 || '',
            originalAddress: formData.originalAddress || '',
            originalCountry: formData.originalCountry || '',
            originalIN: formData.originalIN ?? 0,
            originalLogin: formData.originalLogin ?? 0,
            originalPassword: formData.originalPassword || '',
            originalShow: formData.originalShow ?? 0,
            originalEmployee: formData.originalEmployee ?? 0,
            originalSalary: formData.originalSalary ?? 0,
            originalAllowance: formData.originalAllowance ?? 0,
            originalBonus: formData.originalBonus ?? 0,
            originalAllowOverTime: formData.originalAllowOverTime ?? 0,
            originalOverTimeAmo: formData.originalOverTimeAmo ?? 0,
            originalYearly: formData.originalYearly ?? 0,
            originalMonthly: formData.originalMonthly ?? 0,
            originalAllowPaid: formData.originalAllowPaid ?? 0,
            originalAllowVisa: formData.originalAllowVisa ?? 0,
            originalVisaAmo: formData.originalVisaAmo ?? 0,
            originalCashier: formData.originalCashier ?? 0,
            originalDepositor: formData.originalDepositor ?? 0,
            originalInvestor: formData.originalInvestor ?? 0,
            originalOwner: formData.originalOwner ?? 0,
            originalOwnership: formData.originalOwnership ?? 0,
            originalPartner: formData.originalPartner ?? 0,
            originalPartnership: formData.originalPartnership ?? 0,
            originalAllowCommission: formData.originalAllowCommission ?? 0,
            originalCommission: formData.originalCommission ?? 0,
            originalProducer: formData.originalProducer ?? 0,
            originalDirector: formData.originalDirector ?? 0,
            originalExecutor: formData.originalExecutor ?? 0,
            originalHelper: formData.originalHelper ?? 0,
            originalUpdateId: formData.originalUpdateId || '',
          }
          newPrev.push(placeholder)
          setSelectedResourceId(0)
        }
        // Update the placeholder resource
        return newPrev.map(resource =>
          resource.idResources === 0
            ? { ...resource, [field]: value, hasChanges: true }
            : resource
        )
      })
    }
  }

  // Validate form
  const validateForm = () => {
    const errors: {
      [key: string]: {
        resourceName?: string
        password?: string
      }
    } = {}

    if (!formData.resourceName || formData.resourceName.trim() === '') {
      errors['form'] = { ...errors['form'], resourceName: 'Resource name is required' }
    }

    if (formData.Login === 1 && formMode === 'add' && (!formData.Password || formData.Password.trim() === '')) {
      errors['form'] = { ...errors['form'], password: 'Password is required for login resources' }
    }

    setValidationErrors(errors)
    return Object.keys(errors).length === 0
  }

  // Save form data
  const handleSaveForm = () => {
    if (!validateForm()) return

    if (formMode === 'add') {
      // Update or add placeholder resource (id 0)
      const newResource: ResourceRow = {
        ...formData as ResourceRow,
        idResources: Date.now(), // Temporary ID
        isEditing: false,
        hasChanges: true,
        isNew: true,
      }
      setResources(prev => {
        // Remove any existing placeholder with id 0
        const filtered = prev.filter(r => r.idResources !== 0)
        return [...filtered, newResource]
      })
    } else if (selectedResourceId !== null) {
      // Update existing resource
      setResources(prev =>
        prev.map(resource =>
          resource.idResources === selectedResourceId
            ? { ...formData as ResourceRow, hasChanges: true, isEditing: false }
            : resource
        )
      )
    }

    // Clear form
    setSelectedResourceId(null)
    setFormMode('add')
    setFormData({
      idResources: 0,
      resourceName: '',
      phone1: '',
      phone2: '',
      address: '',
      country: '',
      IN: 0,
      Login: 0,
      Password: '',
      Show: 0,
      Employee: 0,
      salary: 0,
      allowance: 0,
      bonus: 0,
      total: 0,
      AllowOverTime: 0,
      OverTimeAmo: 0,
      Yearly: 0,
      Monthly: 0,
      AllowPaid: 0,
      AllowVisa: 0,
      VisaAmo: 0,
      Cashier: 0,
      Depositor: 0,
      Investor: 0,
      Owner: 0,
      Ownership: 0,
      Partner: 0,
      Partnership: 0,
      AllowCommission: 0,
      Commission: 0,
      Producer: 0,
      Director: 0,
    Executor: 0,
    Helper: 0,
      updateId: '',
      isEditing: false,
      hasChanges: false,
      isNew: false,
      originalResourceName: '',
      originalPhone1: '',
      originalPhone2: '',
      originalAddress: '',
      originalCountry: '',
      originalIN: 0,
      originalLogin: 0,
      originalPassword: '',
      originalShow: 0,
      originalEmployee: 0,
      originalSalary: 0,
      originalAllowance: 0,
      originalBonus: 0,
      originalAllowOverTime: 0,
      originalOverTimeAmo: 0,
      originalYearly: 0,
      originalMonthly: 0,
      originalAllowPaid: 0,
      originalAllowVisa: 0,
      originalVisaAmo: 0,
      originalCashier: 0,
      originalDepositor: 0,
      originalInvestor: 0,
      originalOwner: 0,
      originalOwnership: 0,
      originalPartner: 0,
      originalPartnership: 0,
      originalAllowCommission: 0,
      originalCommission: 0,
      originalProducer: 0,
      originalDirector: 0,
    originalExecutor: 0,
    originalHelper: 0,
      originalUpdateId: '',
        })
  }

  // Save all changes
  const handleSaveChanges = () => saveChanges(resources, setSaving, setError, setSuccess, setResources, setValidationErrors)

  // Handle sorting
  const handleSort = (column: keyof ResourceRow) => {
    if (sortColumn === column) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc')
    } else {
      setSortColumn(column)
      setSortDirection('asc')
    }
  }

  // Sort resources
  const sortedResources = [...resources].sort((a, b) => {
    const aValue = a[sortColumn]
    const bValue = b[sortColumn]

    if (aValue === null || aValue === undefined) return 1
    if (bValue === null || bValue === undefined) return -1

    if (typeof aValue === 'string' && typeof bValue === 'string') {
      return sortDirection === 'asc'
        ? aValue.localeCompare(bValue)
        : bValue.localeCompare(aValue)
    }

    if (typeof aValue === 'number' && typeof bValue === 'number') {
      return sortDirection === 'asc' ? aValue - bValue : bValue - aValue
    }

    return 0
  })



  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-4 bg-blue-50 ">
       <div className=" w-full flex gap-4 items-center px-4 py-4 bg-blue-950">
     
          <h2 className=" text-2xl font-bold text-white">Resources </h2>
          <div className="flex justify-end w-full gap-2">
            {/* AibButton for  Save */}
            <AibButtonSave
              onClick={handleSaveChanges}
              saving={saving}
              hasUnsavedChanges={true}
              size="default"
              saveText="Save"
            />
            {/* AibButton for  Add */}
            <AibButtonPlusSM onClick={handleAddNewResource} size="default" />
            {/* AibButton for  Refresh */}
            <AibButtonRefresh onClick={handleLoadData} loading={loading} additionalDisabled={saving} size="default" />
            {/* AibButton for  Edit User */}
            <AibButton onClick={() => navigate('/dashboard/user-edit')} leftIcon={<Pencil className="h-4 w-4" />}>
              Edit User
            </AibButton>
          </div>
   
      {/* AibCard for  Error */}
      {error && <AibCardError error={error} />}
      {/* AibCard for  Success */}
      {success && <AibCardSuccess message="Changes saved successfully!" />}
</div>
{/* Form for adding new resources */}

      {/* Card for  Form */}
      <Card className='bg-white rounded-2xl shadow-sm px-1 pt-1 pb-1 mx-3'>
        <CardContent >
          <form onSubmit={(e) => { e.preventDefault(); handleSaveForm(); }}>
            <div className="mt-2 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2 rounded-lg p-2 space-y-1 ">
             
            <div className="space-y-1">
              {/* AibLabel for  Resource Name */}
              <AibLabel htmlFor="resourceName">Resource Name *</AibLabel>
              {/* Input for  Resource Name */}
              <Input
                id="resourceName"
                value={formData.resourceName || ''}
                onChange={(e) => handleFormFieldChange('resourceName', e.target.value)}
                disabled={saving}
                className={validationErrors['form']?.resourceName ? 'border-red-500' : ''}
              />
              {validationErrors['form']?.resourceName && (
                <p className="text-red-500 text-xs">{validationErrors['form']?.resourceName}</p>
              )}
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Phone 1 */}
              <AibLabel htmlFor="phone1">Phone 1</AibLabel>
              {/* Input for  Phone 1 */}
              <Input
                id="phone1"
                value={formData.phone1 || ''}
                onChange={(e) => handleFormFieldChange('phone1', e.target.value)}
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
                onChange={(e) => handleFormFieldChange('phone2', e.target.value)}
                disabled={saving}
              />
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Address */}
              <AibLabel htmlFor="address">Address</AibLabel>
              {/* Input for  Address */}
              <Input
                id="address"
                value={formData.address || ''}
                onChange={(e) => handleFormFieldChange('address', e.target.value)}
                disabled={saving}
              />
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Country */}
              <AibLabel htmlFor="country">Country</AibLabel>
              {/* Input for  Country */}
              <Input
                id="country"
                value={formData.country || ''}
                onChange={(e) => handleFormFieldChange('country', e.target.value)}
                disabled={saving}
              />
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Password */}
              <AibLabel htmlFor="Password">Password {formMode === 'add' && formData.Login === 1 ? '*' : ''}</AibLabel>
              {/* Input for  keep */}
              <Input
                id="Password"
                type="password"
                autoComplete="current-password"
                value={formData.Password || ''}
                onChange={(e) => handleFormFieldChange('Password', e.target.value)}
                placeholder={formMode === 'add' && formData.Login === 1 ? 'Required' : 'Leave blank to keep'}
                disabled={saving}
                className={validationErrors['form']?.password ? 'border-red-500' : ''}
              />
              {validationErrors['form']?.password && (
                <p className="text-red-500 text-xs">{validationErrors['form']?.password}</p>
              )}
            </div>
            <div className="space-y-1">
              {/* AibLabel for  Salary */}
              <AibLabel htmlFor="salary">Salary</AibLabel>
              {/* Input for  Salary */}
              <Input
                id="salary"
                type="number"
                value={formData.salary ?? 0}
                onChange={(e) => handleFormFieldChange('salary', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Allowance */}
              <AibLabel htmlFor="allowance">Allowance</AibLabel>
              {/* Input for  Allowance */}
              <Input
                id="allowance"
                type="number"
                value={formData.allowance ?? 0}
                onChange={(e) => handleFormFieldChange('allowance', parseInt(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Bonus */}
              <AibLabel htmlFor="bonus">Bonus</AibLabel>
              {/* Input for  Bonus */}
              <Input
                id="bonus"
                type="number"
                value={formData.bonus ?? 0}
                onChange={(e) => handleFormFieldChange('bonus', parseInt(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            <div className="space-y-1">
              {/* AibLabel for  OT Amount */}
              <AibLabel htmlFor="OverTimeAmo">OT Amount</AibLabel>
              {/* Input for  OT Amount */}
              <Input
                id="OverTimeAmo"
                type="number"
                value={formData.OverTimeAmo ?? 0}
                onChange={(e) => handleFormFieldChange('OverTimeAmo', parseInt(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Visa Amount */}
              <AibLabel htmlFor="VisaAmo">Visa Amount</AibLabel>
              {/* Input for  Visa Amount */}
              <Input
                id="VisaAmo"
                type="number"
                value={formData.VisaAmo ?? 0}
                onChange={(e) => handleFormFieldChange('VisaAmo', parseInt(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Ownership % */}
              <AibLabel htmlFor="Ownership">Ownership %</AibLabel>
              {/* Input for  Ownership % */}
              <Input
                id="Ownership"
                type="number"
                step="0.01"
                value={formData.Ownership ?? 0}
                onChange={(e) => handleFormFieldChange('Ownership', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Partnership % */}
              <AibLabel htmlFor="Partnership">Partnership %</AibLabel>
              {/* Input for  Partnership % */}
              <Input
                id="Partnership"
                type="number"
                step="0.01"
                value={formData.Partnership ?? 0}
                onChange={(e) => handleFormFieldChange('Partnership', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Commission % */}
              <AibLabel htmlFor="Commission">Commission %</AibLabel>
              {/* Input for  Commission % */}
              <Input
                id="Commission"
                type="number"
                step="0.01"
                value={formData.Commission ?? 0}
                onChange={(e) => handleFormFieldChange('Commission', parseFloat(e.target.value) || 0)}
                disabled={saving}
              />
            </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* All Checkboxes Card */}
      {/* Card for  Checkboxes */}
      <Card className='pt-1.5 px-1 rounded-2xl shadow-sm mx-3'>
        
        <CardContent>
          <div className=" flex flex-wrap gap-x-2 gap-y-3 grid grid-cols-3 md:grid-cols-6 lg:grid-cols-10 ">
            <div className="space-y-1">
              {/* AibLabel for  Login */}
              <AibLabel htmlFor="Login">Login</AibLabel>
              <div className="flex items-center space-x-2">
                {/* Checkbox for  Login */}
                <Checkbox
                  id="Login"
                  checked={formData.Login === 1}
                  onCheckedChange={(checked) => handleFormFieldChange('Login', checked ? 1 : 0)}
                  disabled={saving}
                />
                <span className="text-sm">{formData.Login === 1 ? 'Yes' : 'No'}</span>
              </div>
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Show */}
              <AibLabel htmlFor="Show">Show</AibLabel>
              <div className="flex items-center space-x-2">
                {/* Checkbox for  Show */}
                <Checkbox
                  id="Show"
                  checked={formData.Show === 1}
                  onCheckedChange={(checked) => handleFormFieldChange('Show', checked ? 1 : 0)}
                  disabled={saving}
                />
                <span className="text-sm">{formData.Show === 1 ? 'Yes' : 'No'}</span>
              </div>
            </div>

            <div className="space-y-1">
              {/* AibLabel for  IN */}
              <AibLabel htmlFor="IN">IN</AibLabel>
              <div className="flex items-center space-x-2">
                {/* Checkbox for  IN */}
                <Checkbox
                  id="IN"
                  checked={formData.IN === 1}
                  onCheckedChange={(checked) => handleFormFieldChange('IN', checked ? 1 : 0)}
                  disabled={saving}
                />
                <span className="text-sm">{formData.IN === 1 ? 'Yes' : 'No'}</span>
              </div>
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Employee */}
              <AibLabel htmlFor="Employee">Employee</AibLabel>
              <div className="flex items-center space-x-2">
                {/* Checkbox for  Employee */}
                <Checkbox
                  id="Employee"
                  checked={formData.Employee === 1}
                  onCheckedChange={(checked) => handleFormFieldChange('Employee', checked ? 1 : 0)}
                  disabled={saving}
                />
                <span className="text-sm">{formData.Employee === 1 ? 'Yes' : 'No'}</span>
              </div>
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Allow OT */}
              <AibLabel htmlFor="AllowOverTime">Over Time</AibLabel>
              <div className="flex items-center space-x-2">
                {/* Checkbox for  Allow OT */}
                <Checkbox
                  id="AllowOverTime"
                  checked={formData.AllowOverTime === 1}
                  onCheckedChange={(checked) => handleFormFieldChange('AllowOverTime', checked ? 1 : 0)}
                  disabled={saving}
                />
                <span className="text-sm">{formData.AllowOverTime === 1 ? 'Yes' : 'No'}</span>
              </div>
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Yearly */}
              <AibLabel htmlFor="Yearly">Yearly</AibLabel>
              <div className="flex items-center space-x-2">
                {/* Checkbox for  Yearly */}
                <Checkbox
                  id="Yearly"
                  checked={formData.Yearly === 1}
                  onCheckedChange={(checked) => handleFormFieldChange('Yearly', checked ? 1 : 0)}
                  disabled={saving}
                />
                <span className="text-sm">{formData.Yearly === 1 ? 'Yes' : 'No'}</span>
              </div>
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Monthly */}
              <AibLabel htmlFor="Monthly">Monthly</AibLabel>
              <div className="flex items-center space-x-2">
                {/* Checkbox for  Monthly */}
                <Checkbox
                  id="Monthly"
                  checked={formData.Monthly === 1}
                  onCheckedChange={(checked) => handleFormFieldChange('Monthly', checked ? 1 : 0)}
                  disabled={saving}
                />
                <span className="text-sm">{formData.Monthly === 1 ? 'Yes' : 'No'}</span>
              </div>
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Allow Pay */}
              <AibLabel htmlFor="AllowPaid">Pay</AibLabel>
              <div className="flex items-center space-x-2">
                {/* Checkbox for  Allow Pay */}
                <Checkbox
                  id="AllowPaid"
                  checked={formData.AllowPaid === 1}
                  onCheckedChange={(checked) => handleFormFieldChange('AllowPaid', checked ? 1 : 0)}
                  disabled={saving}
                />
                <span className="text-sm">{formData.AllowPaid === 1 ? 'Yes' : 'No'}</span>
              </div>
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Allow Visa */}
              <AibLabel htmlFor="AllowVisa">Visa</AibLabel>
              <div className="flex items-center space-x-2">
                {/* Checkbox for  Allow Visa */}
                <Checkbox
                  id="AllowVisa"
                  checked={formData.AllowVisa === 1}
                  onCheckedChange={(checked) => handleFormFieldChange('AllowVisa', checked ? 1 : 0)}
                  disabled={saving}
                />
                <span className="text-sm">{formData.AllowVisa === 1 ? 'Yes' : 'No'}</span>
              </div>
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Cashier */}
              <AibLabel htmlFor="Cashier">Cashier</AibLabel>
              <div className="flex items-center space-x-2">
                {/* Checkbox for  Cashier */}
                <Checkbox
                  id="Cashier"
                  checked={formData.Cashier === 1}
                  onCheckedChange={(checked) => handleFormFieldChange('Cashier', checked ? 1 : 0)}
                  disabled={saving}
                />
                <span className="text-sm">{formData.Cashier === 1 ? 'Yes' : 'No'}</span>
              </div>
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Depositor */}
              <AibLabel htmlFor="Depositor">Depositor</AibLabel>
              <div className="flex items-center space-x-2">
                {/* Checkbox for  Depositor */}
                <Checkbox
                  id="Depositor"
                  checked={formData.Depositor === 1}
                  onCheckedChange={(checked) => handleFormFieldChange('Depositor', checked ? 1 : 0)}
                  disabled={saving}
                />
                <span className="text-sm">{formData.Depositor === 1 ? 'Yes' : 'No'}</span>
              </div>
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Investor */}
              <AibLabel htmlFor="Investor">Investor</AibLabel>
              <div className="flex items-center space-x-2">
                {/* Checkbox for  Investor */}
                <Checkbox
                  id="Investor"
                  checked={formData.Investor === 1}
                  onCheckedChange={(checked) => handleFormFieldChange('Investor', checked ? 1 : 0)}
                  disabled={saving}
                />
                <span className="text-sm">{formData.Investor === 1 ? 'Yes' : 'No'}</span>
              </div>
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Owner */}
              <AibLabel htmlFor="Owner">Owner</AibLabel>
              <div className="flex items-center space-x-2">
                {/* Checkbox for  Owner */}
                <Checkbox
                  id="Owner"
                  checked={formData.Owner === 1}
                  onCheckedChange={(checked) => handleFormFieldChange('Owner', checked ? 1 : 0)}
                  disabled={saving}
                />
                <span className="text-sm">{formData.Owner === 1 ? 'Yes' : 'No'}</span>
              </div>
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Partner */}
              <AibLabel htmlFor="Partner">Partner</AibLabel>
              <div className="flex items-center space-x-2">
                {/* Checkbox for  Partner */}
                <Checkbox
                  id="Partner"
                  checked={formData.Partner === 1}
                  onCheckedChange={(checked) => handleFormFieldChange('Partner', checked ? 1 : 0)}
                  disabled={saving}
                />
                <span className="text-sm">{formData.Partner === 1 ? 'Yes' : 'No'}</span>
              </div>
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Stakeholder */}
              <AibLabel htmlFor="Stakeholder">Stakeholder</AibLabel>
              <div className="flex items-center space-x-2">
                {/* Checkbox for  Stakeholder */}
                <Checkbox
                  id="Stakeholder"
                  checked={formData.Stakeholder === 1}
                  onCheckedChange={(checked) => handleFormFieldChange('Stakeholder', checked ? 1 : 0)}
                  disabled={saving}
                />
                <span className="text-sm">{formData.Stakeholder === 1 ? 'Yes' : 'No'}</span>
              </div>
            </div>

            
            <div className="space-y-1">
              {/* AibLabel for  Producer */}
              <AibLabel htmlFor="Producer">Producer</AibLabel>
              <div className="flex items-center space-x-2">
                {/* Checkbox for  Producer */}
                <Checkbox
                  id="Producer"
                  checked={formData.Producer === 1}
                  onCheckedChange={(checked) => handleFormFieldChange('Producer', checked ? 1 : 0)}
                  disabled={saving}
                />
                <span className="text-sm">{formData.Producer === 1 ? 'Yes' : 'No'}</span>
              </div>
            </div>

            <div className="space-y-1">
              {/* AibLabel for  Director */}
              <AibLabel htmlFor="Director">Director</AibLabel>
              <div className="flex items-center space-x-2">
                {/* Checkbox for  Director */}
                <Checkbox
                  id="Director"
                  checked={formData.Director === 1}
                  onCheckedChange={(checked) => handleFormFieldChange('Director', checked ? 1 : 0)}
                  disabled={saving}
                />
                <span className="text-sm">{formData.Director === 1 ? 'Yes' : 'No'}</span>
              </div>
            </div>
            <div className="space-y-1">
              {/* AibLabel for  Executor */}
              <AibLabel htmlFor="Executor">Executor</AibLabel>
              <div className="flex items-center space-x-2">
                {/* Checkbox for  Executor */}
                <Checkbox
                  id="Executor"
                  checked={formData.Executor === 1}
                  onCheckedChange={(checked) => handleFormFieldChange('Executor', checked ? 1 : 0)}
                  disabled={saving}
                />
                <span className="text-sm">{formData.Executor === 1 ? 'Yes' : 'No'}</span>
              </div>
            </div>
            <div className="space-y-1">
              {/* AibLabel for  Helper */}
              <AibLabel htmlFor="Helper">Helper</AibLabel>
              <div className="flex items-center space-x-2">
                {/* Checkbox for  Helper */}
                <Checkbox
                  id="Helper"
                  checked={formData.Helper === 1}
                  onCheckedChange={(checked) => handleFormFieldChange('Helper', checked ? 1 : 0)}
                  disabled={saving}
                />
                <span className="text-sm">{formData.Helper === 1 ? 'Yes' : 'No'}</span>
              </div>
            </div>
            <div className="space-y-1">
              {/* AibLabel for  Commission */}
              <AibLabel htmlFor="AllowCommission">Commission</AibLabel>
              <div className="flex items-center space-x-2">
                {/* Checkbox for  Commission */}
                <Checkbox
                  id="AllowCommission"
                  checked={formData.AllowCommission === 1}
                  onCheckedChange={(checked) => handleFormFieldChange('AllowCommission', checked ? 1 : 0)}
                  disabled={saving}
                />
                <span className="text-sm">{formData.AllowCommission === 1 ? 'Yes' : 'No'}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

     
      {/* Table Section */}
      {/* Card for  Table */}
      <Card className="flex-1 mx-3">
        <CardContent className="p-0">
          <div className="overflow-auto max-h-[500px]">
            <table className="w-full border-collapse min-h-[300px]">
              <thead className="bg-gray-100 text-gray-600 sticky top-0 z-10">
                <tr className="border-b bg-muted/50">
                  <th
                    className="text-left px-4 py-3 font-medium cursor-pointer hover:bg-gray-200 transition"
                    onClick={() => handleSort('idResources')}
                  >
                    ID {sortColumn === 'idResources' && (sortDirection === 'asc' ? '↑' : '↓')}
                  </th>
                  <th
                    className="text-left px-4 py-3 font-medium cursor-pointer hover:bg-gray-200 transition"
                    onClick={() => handleSort('resourceName')}
                  >
                    Resource Name {sortColumn === 'resourceName' && (sortDirection === 'asc' ? '↑' : '↓')}
                  </th>
                  <th
                    className="text-left px-4 py-3 font-medium cursor-pointer hover:bg-gray-200 transition"
                    onClick={() => handleSort('phone1')}
                  >
                    Phone 1 {sortColumn === 'phone1' && (sortDirection === 'asc' ? '↑' : '↓')}
                  </th>
                  <th
                    className="text-left px-4 py-3 font-medium cursor-pointer hover:bg-gray-200 transition"
                    onClick={() => handleSort('phone2')}
                  >
                    Phone 2 {sortColumn === 'phone2' && (sortDirection === 'asc' ? '↑' : '↓')}
                  </th>
                  <th
                    className="text-left px-4 py-3 font-medium cursor-pointer hover:bg-gray-200 transition"
                    onClick={() => handleSort('address')}
                  >
                    Address {sortColumn === 'address' && (sortDirection === 'asc' ? '↑' : '↓')}
                  </th>
                  <th className="text-left px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sortedResources.map((resource) => (
                  <tr
                    key={resource.idResources}
                    className={`border-t hover:bg-gray-100 transition ${selectedResourceId === resource.idResources ? 'bg-blue-50' : ''}`}
                  >
                    <td className="p-3">
                      <span className="text-xs text-gray-500">{resource.idResources}</span>
                    </td>
                    <td className="p-3">
                      <span className={resource.hasChanges ? 'text-yellow-700 font-medium' : ''}>
                        {resource.resourceName}
                      </span>
                      {resource.hasChanges && <span className="ml-2 text-yellow-600">*</span>}
                    </td>
                    <td className="p-3">
                      <span>{resource.phone1 || '-'}</span>
                    </td>
                    <td className="p-3">
                      <span>{resource.phone2 || '-'}</span>
                    </td>
                    <td className="p-3">
                      <span>{resource.address || '-'}</span>
                    </td>

                    <td className="p-3">
                      {/* Button for Edit Resource */}
                      <button
                        onClick={() => handleSelectResource(resource)}
                        className="px-2 py-1 text-sm bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
                        disabled={saving}
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
                {sortedResources.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-12 text-center text-muted-foreground">
                      No resources found. Click the + button to add a new resource.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
