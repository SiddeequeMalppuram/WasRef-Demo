//#region web/src/features/Work/WorkLookups/WorkLookupsEdit.tsx
/**
 * This component serves as a work lookup management editor with a tabbed interface.
 *
 * Admins can manage Work Statuses, Stages, Categories, and Descriptions using tabs.
 * Key features:
 * - Tabbed interface to switch between Status, Stage, Category, and Description
 * - Direct inline editing in table cells
 * - Table display with search and sort
 * - Delete items with confirmation
 * - Real-time validation feedback
 * - Save functionality
 */
//#endregion

import { useState, useEffect, useMemo } from 'react'
import { Loader2 } from 'lucide-react'
import { Card, CardContent } from '../../../components/ui/card'
import { Input } from '../../../components/ui/input'
import { AibCardError, AibCardSuccess } from '../../../core/AibComponents/AibCard'
import { AibButtonSave, AibButtonRefresh, AibButtonTrash2W7, AibButtonPlusSM } from '../../../core/AibComponents/AibButton'
import { AibLabel } from '../../../core/AibComponents/Aiblabel'
import type {
  WorkStatusRow,
  WorkStageRow,
  WorkCategoryRow,
  WorkDescriptionRow,
  WorkLookupType,
} from '../Work.types'
import {
  loadStatuses,
  deleteStatus,
  saveStatus,
  loadStages,
  deleteStage,
  saveStage,
  loadCategories,
  deleteCategory,
  saveCategory,
  loadDescriptions,
  deleteDescription,
  saveDescription,
  hasWorkUnsavedChanges,
} from '../Work.utils'

// Main component: Renders work lookup management editor with tabbed interface
export function WorkLookupEdit() {
  // Tab state
  const [activeTab, setActiveTab] = useState<WorkLookupType>('status')

  // Work Status state
  const [statuses, setStatuses] = useState<WorkStatusRow[]>([])

  // Work Stage state
  const [stages, setStages] = useState<WorkStageRow[]>([])

  // Work Categories state
  const [categories, setCategories] = useState<WorkCategoryRow[]>([])

  // Work Descriptions state
  const [descriptions, setDescriptions] = useState<WorkDescriptionRow[]>([])

  // Common state
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [validationErrors, setValidationErrors] = useState<{
    [key: string]: {
      label?: string
      category?: string
      description?: string
    }
  }>({})

  // Search and sort state
  const [searchTerm, setSearchTerm] = useState('')
  const [sortBy, setSortBy] = useState<'label' | 'category' | 'description' | 'sortOrder'>('sortOrder')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')

  // Handle column sorting
  const handleSort = (column: typeof sortBy) => {
    if (sortBy === column) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortBy(column)
      setSortDirection('asc')
    }
  }
/**
   * Loads data from the active tab when the component mounts or the active tab changes.
   * Clears errors and success messages before loading.
   * Dispatches a loading state and calls the corresponding load function for the active tab.
   */
  // Load data on mount and when tab changes
  useEffect(() => {
    setError(null)
    setSuccess(false)
    switch (activeTab) {
      case 'status':
        loadStatuses(setLoading, setError, setStatuses)
        break
      case 'stage':
        loadStages(setLoading, setError, setStages)
        break
      case 'category':
        loadCategories(setLoading, setError, setCategories)
        break
      case 'description':
        loadDescriptions(setLoading, setError, setDescriptions)
        break
    }
  }, [activeTab])

  // -- Work Status Handlers -----------------------------------------------------

  const handleLoadStatuses = () => {
    loadStatuses(setLoading, setError, setStatuses)
  }

  const handleAddNewStatus = () => {
    const newStatus: WorkStatusRow = {
      idStatus: Date.now(),
      label: '',
      description: '',
      sortOrder: 0,
      isEditing: true,
      hasChanges: true,
      isNew: true,
      originalLabel: '',
      originalDescription: '',
      originalSortOrder: 0,
    }
    setStatuses((prev) => [newStatus, ...prev])
  }

  const handleDeleteStatus = (id: number) => {
    const status = statuses.find((s) => s.idStatus === id)
    const statusLabel = status?.label || 'this status'

    if (window.confirm(`Are you sure you want to delete "${statusLabel}"? This action cannot be undone.`)) {
      deleteStatus(id, setStatuses)
    }
  }

  const handleStatusFieldChange = (
    id: number,
    field: keyof WorkStatusRow,
    value: string | number
  ) => {
    setStatuses((prev) =>
      prev.map((status) => {
        if (status.idStatus === id) {
          const updated = { ...status, [field]: value, hasChanges: true }
          return updated
        }
        return status
      })
    )
  }

  const handleSaveStatuses = () => {
    const statusWithChanges = statuses.filter((s) => s.hasChanges)
    if (statusWithChanges.length === 0) return

    // Validate all items with changes
    const errors: { [key: string]: { label?: string } } = {}
    let hasValidationErrors = false

    statusWithChanges.forEach((status) => {
      if (!status.label || status.label.trim() === '') {
        errors[status.idStatus.toString()] = { ...errors[status.idStatus.toString()], label: 'Label is required' }
        hasValidationErrors = true
      }
    })

    if (hasValidationErrors) {
      setValidationErrors(errors)
      return
    }

    setSaving(true)
    setError(null)
    setValidationErrors({})

    Promise.all(
      statusWithChanges.map((status) => saveStatus(status, setStatuses, setValidationErrors))
    )
      .then(() => {
        setSuccess(true)
        setTimeout(() => setSuccess(false), 3000)
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to save changes')
      })
      .finally(() => setSaving(false))
  }

  // -- Work Stage Handlers -----------------------------------------------------

  const handleLoadStages = () => {
    loadStages(setLoading, setError, setStages)
  }

  const handleAddNewStage = () => {
    const newStage: WorkStageRow = {
      idStage: Date.now(),
      label: '',
      description: '',
      sortOrder: 0,
      isEditing: true,
      hasChanges: true,
      isNew: true,
      originalLabel: '',
      originalDescription: '',
      originalSortOrder: 0,
    }
    setStages((prev) => [newStage, ...prev])
  }

  const handleDeleteStage = (id: number) => {
    const stage = stages.find((s) => s.idStage === id)
    const stageLabel = stage?.label || 'this stage'

    if (window.confirm(`Are you sure you want to delete "${stageLabel}"? This action cannot be undone.`)) {
      deleteStage(id, setStages)
    }
  }

  const handleStageFieldChange = (
    id: number,
    field: keyof WorkStageRow,
    value: string | number
  ) => {
    setStages((prev) =>
      prev.map((stage) => {
        if (stage.idStage === id) {
          const updated = { ...stage, [field]: value, hasChanges: true }
          return updated
        }
        return stage
      })
    )
  }

  const handleSaveStages = () => {
    const stageWithChanges = stages.filter((s) => s.hasChanges)
    if (stageWithChanges.length === 0) return

    // Validate all items with changes
    const errors: { [key: string]: { label?: string } } = {}
    let hasValidationErrors = false

    stageWithChanges.forEach((stage) => {
      if (!stage.label || stage.label.trim() === '') {
        errors[stage.idStage.toString()] = { ...errors[stage.idStage.toString()], label: 'Label is required' }
        hasValidationErrors = true
      }
    })

    if (hasValidationErrors) {
      setValidationErrors(errors)
      return
    }

    setSaving(true)
    setError(null)
    setValidationErrors({})

    Promise.all(
      stageWithChanges.map((stage) => saveStage(stage, setStages, setValidationErrors))
    )
      .then(() => {
        setSuccess(true)
        setTimeout(() => setSuccess(false), 3000)
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to save changes')
      })
      .finally(() => setSaving(false))
  }

  // -- Work Category Handlers -----------------------------------------------------

  const handleLoadCategories = () => {
    loadCategories(setLoading, setError, setCategories)
  }

  const handleAddNewCategory = () => {
    const newCategory: WorkCategoryRow = {
      idCategory: Date.now(),
      category: '',
      sortOrder: 0,
      isEditing: true,
      hasChanges: true,
      isNew: true,
      originalCategory: '',
      originalSortOrder: 0,
    }
    setCategories((prev) => [newCategory, ...prev])
  }

  const handleDeleteCategory = (id: number) => {
    const category = categories.find((c) => c.idCategory === id)
    const categoryLabel = category?.category || 'this category'

    if (window.confirm(`Are you sure you want to delete "${categoryLabel}"? This action cannot be undone.`)) {
      deleteCategory(id, setCategories)
    }
  }

  const handleCategoryFieldChange = (
    id: number,
    field: keyof WorkCategoryRow,
    value: string | number
  ) => {
    setCategories((prev) =>
      prev.map((category) => {
        if (category.idCategory === id) {
          const updated = { ...category, [field]: value, hasChanges: true }
          return updated
        }
        return category
      })
    )
  }

  const handleSaveCategories = () => {
    const categoriesWithChanges = categories.filter((c) => c.hasChanges)
    if (categoriesWithChanges.length === 0) return

    // Validate all items with changes
    const errors: { [key: string]: { category?: string } } = {}
    let hasValidationErrors = false

    categoriesWithChanges.forEach((category) => {
      if (!category.category || category.category.trim() === '') {
        errors[category.idCategory.toString()] = { ...errors[category.idCategory.toString()], category: 'Category is required' }
        hasValidationErrors = true
      }
    })

    if (hasValidationErrors) {
      setValidationErrors(errors)
      return
    }

    setSaving(true)
    setError(null)
    setValidationErrors({})

    Promise.all(
      categoriesWithChanges.map((category) => saveCategory(category, setCategories, setValidationErrors))
    )
      .then(() => {
        setSuccess(true)
        setTimeout(() => setSuccess(false), 3000)
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to save changes')
      })
      .finally(() => setSaving(false))
  }

  // -- Work Description Handlers -----------------------------------------------------

  const handleLoadDescriptions = () => {
    loadDescriptions(setLoading, setError, setDescriptions)
  }

  const handleAddNewDescription = () => {
    const newDescription: WorkDescriptionRow = {
      idDescription: Date.now(),
      description: '',
      sortOrder: 0,
      isEditing: true,
      hasChanges: true,
      isNew: true,
      originalDescription: '',
      originalSortOrder: 0,
    }
    setDescriptions((prev) => [newDescription, ...prev])
  }

  const handleDeleteDescription = (id: number) => {
    const description = descriptions.find((d) => d.idDescription === id)
    const descriptionLabel = description?.description || 'this description'

    if (window.confirm(`Are you sure you want to delete "${descriptionLabel}"? This action cannot be undone.`)) {
      deleteDescription(id, setDescriptions)
    }
  }

  const handleDescriptionFieldChange = (
    id: number,
    field: keyof WorkDescriptionRow,
    value: string | number
  ) => {
    setDescriptions((prev) =>
      prev.map((description) => {
        if (description.idDescription === id) {
          const updated = { ...description, [field]: value, hasChanges: true }
          return updated
        }
        return description
      })
    )
  }

  const handleSaveDescriptions = () => {
    const descriptionsWithChanges = descriptions.filter((d) => d.hasChanges)
    if (descriptionsWithChanges.length === 0) return

    // Validate all items with changes
    const errors: { [key: string]: { description?: string } } = {}
    let hasValidationErrors = false

    descriptionsWithChanges.forEach((description) => {
      if (!description.description || description.description.trim() === '') {
        errors[description.idDescription.toString()] = { ...errors[description.idDescription.toString()], description: 'Description is required' }
        hasValidationErrors = true
      }
    })

    if (hasValidationErrors) {
      setValidationErrors(errors)
      return
    }

    setSaving(true)
    setError(null)
    setValidationErrors({})

    Promise.all(
      descriptionsWithChanges.map((description) => saveDescription(description, setDescriptions, setValidationErrors))
    )
      .then(() => {
        setSuccess(true)
        setTimeout(() => setSuccess(false), 3000)
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to save changes')
      })
      .finally(() => setSaving(false))
  }

  // Filter and sort based on active tab
  const filteredItems = useMemo(() => {
    let items: WorkStatusRow[] | WorkStageRow[] | WorkCategoryRow[] | WorkDescriptionRow[]
    switch (activeTab) {
      case 'status':
        items = statuses
        break
      case 'stage':
        items = stages
        break
      case 'category':
        items = categories
        break
      case 'description':
        items = descriptions
        break
      default:
        items = []
    }

    if (!searchTerm.trim()) return items
    const term = searchTerm.toLowerCase()
    return items.filter((item) => {
      if (activeTab === 'status' || activeTab === 'stage') {
        const label = (item as WorkStatusRow | WorkStageRow).label
        return label && label.toLowerCase().includes(term)
      } else if (activeTab === 'category') {
        const category = (item as WorkCategoryRow).category
        return category && category.toLowerCase().includes(term)
      } else {
        const description = (item as WorkDescriptionRow).description
        return description && description.toLowerCase().includes(term)
      }
    })
  }, [statuses, stages, categories, descriptions, searchTerm, activeTab])

  const sortedItems = useMemo(() => {
    const filtered = filteredItems
    const direction = sortDirection === 'asc' ? 1 : -1
    return [...filtered].sort((a, b) => {
      let aVal: any
      let bVal: any

      if (sortBy === 'sortOrder') {
        aVal = (a as any).sortOrder ?? 0
        bVal = (b as any).sortOrder ?? 0
      } else if (sortBy === 'label') {
        aVal = (a as WorkStatusRow | WorkStageRow).label || ''
        bVal = (b as WorkStatusRow | WorkStageRow).label || ''
      } else if (sortBy === 'category') {
        aVal = (a as WorkCategoryRow).category || ''
        bVal = (b as WorkCategoryRow).category || ''
      } else if (sortBy === 'description') {
        aVal = (a as WorkDescriptionRow).description || ''
        bVal = (b as WorkDescriptionRow).description || ''
      } else {
        aVal = ''
        bVal = ''
      }

      // Handle null/undefined for text fields
      if (typeof aVal === 'string' && aVal == null) aVal = ''
      if (typeof bVal === 'string' && bVal == null) bVal = ''
      if (aVal < bVal) return -1 * direction
      if (aVal > bVal) return 1 * direction
      return 0
    })
  }, [filteredItems, sortBy, sortDirection, activeTab])

  // Check if there are unsaved changes
  const unsavedChanges = hasWorkUnsavedChanges(statuses) ||
    hasWorkUnsavedChanges(stages) ||
    hasWorkUnsavedChanges(categories) ||
    hasWorkUnsavedChanges(descriptions)

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  const getTabTitle = (): string => {
    switch (activeTab) {
      case 'status': return 'Work Statuses'
      case 'stage': return 'Work Stages'
      case 'category': return 'Work Categories'
      case 'description': return 'Work Descriptions'
      default: return ''
    }
  }

  const getHandleLoadData = (): (() => void) => {
    switch (activeTab) {
      case 'status': return handleLoadStatuses
      case 'stage': return handleLoadStages
      case 'category': return handleLoadCategories
      case 'description': return handleLoadDescriptions
      default: return () => {}
    }
  }

  const getHandleAddNew = (): (() => void) => {
    switch (activeTab) {
      case 'status': return handleAddNewStatus
      case 'stage': return handleAddNewStage
      case 'category': return handleAddNewCategory
      case 'description': return handleAddNewDescription
      default: return () => {}
    }
  }

  const getHandleSave = (): (() => void) => {
    switch (activeTab) {
      case 'status': return handleSaveStatuses
      case 'stage': return handleSaveStages
      case 'category': return handleSaveCategories
      case 'description': return handleSaveDescriptions
      default: return () => {}
    }
  }

  const getIdField = (): string => {
    switch (activeTab) {
      case 'status': return 'idStatus'
      case 'stage': return 'idStage'
      case 'category': return 'idCategory'
      case 'description': return 'idDescription'
      default: return ''
    }
  }

  const getHandleDelete = (id: number): (() => void) => {
    switch (activeTab) {
      case 'status': return () => handleDeleteStatus(id)
      case 'stage': return () => handleDeleteStage(id)
      case 'category': return () => handleDeleteCategory(id)
      case 'description': return () => handleDeleteDescription(id)
      default: return () => {}
    }
  }

  const getHandleFieldChange = (id: number, field: any, value: any): (() => void) => {
    switch (activeTab) {
      case 'status': return () => handleStatusFieldChange(id, field, value)
      case 'stage': return () => handleStageFieldChange(id, field, value)
      case 'category': return () => handleCategoryFieldChange(id, field, value)
      case 'description': return () => handleDescriptionFieldChange(id, field, value)
      default: return () => {}
    }
  }

  return (
    <div className="space-y-4">
      {/* AibCard for  Error */}
      {error && <AibCardError error={error} />}
      {/* AibCard for  Success */}
      {success && <AibCardSuccess message="Changes saved successfully!" />}

      {/* Card for  Tabs */}
      <Card>
        <CardContent className="p-4">
          <div className="flex gap-2 border-b pb-2 flex-wrap">
            <button
              onClick={() => setActiveTab('status')}
              className={`px-4 py-2 rounded-t font-medium transition-colors ${
                activeTab === 'status'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted hover:bg-muted/80'
              }`}
            >
              Status
            </button>
            <button
              onClick={() => setActiveTab('stage')}
              className={`px-4 py-2 rounded-t font-medium transition-colors ${
                activeTab === 'stage'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted hover:bg-muted/80'
              }`}
            >
              Stage
            </button>
            <button
              onClick={() => setActiveTab('category')}
              className={`px-4 py-2 rounded-t font-medium transition-colors ${
                activeTab === 'category'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted hover:bg-muted/80'
              }`}
            >
              Category
            </button>
            <button
              onClick={() => setActiveTab('description')}
              className={`px-4 py-2 rounded-t font-medium transition-colors ${
                activeTab === 'description'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted hover:bg-muted/80'
              }`}
            >
              Description
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Card for  Table */}
      <Card>
        <CardContent className="p-0">
          <div className="p-4 border-b flex items-center gap-2 flex-wrap">
            <div className="relative flex-1 max-w-sm">
              {/* Input for  Search */}
              <Input
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
                disabled={saving}
              />
              <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-semibold">Edit {getTabTitle()}</h2>
            </div>
            <div className="flex items-center gap-2 ml-auto">
              {/* AibButton for  Save */}
              <AibButtonSave
                onClick={getHandleSave()}
                saving={saving}
                hasUnsavedChanges={unsavedChanges}
                size="default"
              />
              {/* AibButton for  Add */}
              <AibButtonPlusSM onClick={getHandleAddNew()} size="default" />
              {/* AibButton for  Refresh */}
              <AibButtonRefresh onClick={getHandleLoadData()} loading={loading} additionalDisabled={saving} size="default" />
            </div>
          </div>
          <div className="overflow-y-auto max-h-[500px]">
            <table className="w-full border border-gray-300 border-collapse min-h-[300px]">
              <thead>
                <tr className="bg-muted border-b border-gray-300">
                  {/* Table Headers */}
                  {(activeTab === 'status' || activeTab === 'stage') && (
                    <>
                      <th className="text-left p-2 font-medium border-r border-gray-300 w-24 cursor-pointer hover:bg-muted/80" onClick={() => handleSort('sortOrder')}>
                        Sort Order
                        {sortBy === 'sortOrder' && (
                          <span className="ml-1">{sortDirection === 'asc' ? '?' : '?'}</span>
                        )}
                      </th>
                      <th className="text-left p-2 font-medium cursor-pointer hover:bg-muted/80" onClick={() => handleSort('label')}>
                        Label
                        {sortBy === 'label' && (
                          <span className="ml-1">{sortDirection === 'asc' ? '?' : '?'}</span>
                        )}
                      </th>
                    </>
                  )}
                  {activeTab === 'category' && (
                    <>
                      <th className="text-left p-2 font-medium border-r border-gray-300 w-24 cursor-pointer hover:bg-muted/80" onClick={() => handleSort('sortOrder')}>
                        Sort Order
                        {sortBy === 'sortOrder' && (
                          <span className="ml-1">{sortDirection === 'asc' ? '?' : '?'}</span>
                        )}
                      </th>
                      <th className="text-left p-2 font-medium cursor-pointer hover:bg-muted/80" onClick={() => handleSort('category')}>
                        Category
                        {sortBy === 'category' && (
                          <span className="ml-1">{sortDirection === 'asc' ? '?' : '?'}</span>
                        )}
                      </th>
                    </>
                  )}
                  {activeTab === 'description' && (
                    <>
                      <th className="text-left p-2 font-medium border-r border-gray-300 w-24 cursor-pointer hover:bg-muted/80" onClick={() => handleSort('sortOrder')}>
                        Sort Order
                        {sortBy === 'sortOrder' && (
                          <span className="ml-1">{sortDirection === 'asc' ? '?' : '?'}</span>
                        )}
                      </th>
                      <th className="text-left p-2 font-medium cursor-pointer hover:bg-muted/80" onClick={() => handleSort('description')}>
                        Description
                        {sortBy === 'description' && (
                          <span className="ml-1">{sortDirection === 'asc' ? '?' : '?'}</span>
                        )}
                      </th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {sortedItems.map((item) => {
                  const id = (item as any)[getIdField()]
                  const itemErrors = validationErrors[id.toString()] || {}
                  const isNew = (item as any).isNew
                  return (
                    <tr
                      key={id}
                      className={`border-b border-gray-300 hover:bg-muted/30 even:bg-muted/20 ${isNew ? 'bg-amber-50' : ''}`}
                    >
                      {(activeTab === 'status' || activeTab === 'stage') && (
                        <>
                          <td className="p-2 border-r border-gray-300">
                            {/* Input for  sortOrder */}
                            <Input
                              type="number"
                              value={(item as WorkStatusRow | WorkStageRow).sortOrder ?? 0}
                              onChange={(e) => getHandleFieldChange(id, 'sortOrder', parseInt(e.target.value) || 0)()}
                              disabled={saving}
                              className="w-24"
                            />
                          </td>
                          <td className="p-2">
                            {/* Input for label field */}
                            <Input
                              value={(item as WorkStatusRow | WorkStageRow).label || ''}
                              onChange={(e) => getHandleFieldChange(id, 'label', e.target.value)()}
                              disabled={saving}
                              className={itemErrors.label ? 'border-red-500' : ''}
                            />
                            {itemErrors.label && <span className="text-red-500 text-xs">{itemErrors.label}</span>}
                          </td>
                        </>
                      )}
                      {activeTab === 'category' && (
                        <>
                          <td className="p-2 border-r border-gray-300">
                            <Input
                              type="number"
                              value={(item as WorkCategoryRow).sortOrder ?? 0}
                              onChange={(e) => getHandleFieldChange(id, 'sortOrder', parseInt(e.target.value) || 0)()}
                              disabled={saving}
                              className="w-24"
                            />
                          </td>
                          <td className="p-2">
                            {/* Input for  category */}
                            <Input
                              value={(item as WorkCategoryRow).category || ''}
                              onChange={(e) => getHandleFieldChange(id, 'category', e.target.value)()}
                              disabled={saving}
                              className={itemErrors.category ? 'border-red-500' : ''}
                            />
                            {itemErrors.category && <span className="text-red-500 text-xs">{itemErrors.category}</span>}
                          </td>
                        </>
                      )}
                      {activeTab === 'description' && (
                        <>
                          <td className="p-2 border-r border-gray-300">
                            <Input
                              type="number"
                              value={(item as WorkDescriptionRow).sortOrder ?? 0}
                              onChange={(e) => getHandleFieldChange(id, 'sortOrder', parseInt(e.target.value) || 0)()}
                              disabled={saving}
                              className="w-24"
                            />
                          </td>
                          <td className="p-2">
                            {/* Input for  description */}
                            <Input
                              value={(item as WorkDescriptionRow).description || ''}
                              onChange={(e) => getHandleFieldChange(id, 'description', e.target.value)()}
                              disabled={saving}
                              className={itemErrors.description ? 'border-red-500' : ''}
                            />
                            {itemErrors.description && <span className="text-red-500 text-xs">{itemErrors.description}</span>}
                          </td>
                        </>
                      )}
                    </tr>
                  )
                })}
                {sortedItems.length === 0 && (
                  <tr>
                    <td colSpan={2} className="p-12 text-center text-muted-foreground">
                      {searchTerm.trim()
                        ? `No ${getTabTitle().toLowerCase()} match your search.`
                        : `No ${getTabTitle().toLowerCase()} found. Click the + button to add a new ${getTabTitle().slice(0, -1)}.`
                      }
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
