//#region web/src/features/Sw/SwitchboardEdit/SwitchboardEdit.tsx
/**
 * This component serves as 3-level hierarchy editor:
 * Group > Item > Sub-item.
 *
 * Admins can view, edit, and save changes to multiple groups, items, and sub-items in a table format.
 * Key features:
 * - Inline editable table cells for all groups, items, and sub-items
 * - Nested items under each group with expand/collapse
 * - Nested sub-items under each item with expand/collapse
 * - ItemIcon combo-box with predefined icons
 * - Real-time validation feedback
 * - Visual indicators for edited fields
 * - Bulk save functionality
 */
//#endregion

import { Fragment, useState, useEffect } from 'react'
import { Loader2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card'
import { Input } from '../../../components/ui/input'
import { AibPageHeader } from '../../../core/AibComponents/AibPageHeader'
import { AibCardError, AibCardSuccess } from '../../../core/AibComponents/AibCard'
import { AibButtonSave, AibButtonRefresh, AibButtonToggleW6, AibButtonCheckW7, AibButtonTrash2W7, AibButtonPlusSM } from '../../../core/AibComponents/AibButton'
import type { GroupRow } from './SwitchboardEdit.types'
import { HIERARCHY_ROW_STYLES } from './SwitchboardEdit.types'
import { SwitchboardEditItem } from './SwitchboardEditItem'
import { useSwitchboardStore } from '../Sw.store'
import {
  loadData,
  toggleGroupExpansion,
  addNewGroup,
  addNewItem,
  deleteGroup,
  deleteItem,
  toggleGroupEdit,
  toggleItemEdit,
  handleGroupFieldChange,
  handleItemFieldChange,
  cancelGroupEdit,
  cancelItemEdit,
  toggleItemExpansion,
  addNewSubItem,
  handleDeleteSubItem,
  toggleSubItemEdit,
  handleSubItemFieldChange,
  cancelSubItemEdit,
  validateAll,
  saveChanges,
  hasUnsavedChanges,
} from './SwitchboardEdit.utils'

// Main component: Renders 3-level hierarchy editor (Group > Item > Sub-item)
// Handles all state management, data loading, validation, and saving logic for switchboard menu configuration
export function SwitchboardEdit() {

  // State for groups with nested items and sub-items
  const [groups, setGroups] = useState<GroupRow[]>([])
  // Loading state for initial data fetch and during save operation
  const [loading, setLoading] = useState(true)
  // Saving state to indicate when save operation is in progress and disable inputs accordingly
  const [saving, setSaving] = useState(false)
  // Error state to capture and display any errors that occur during data loading or saving operations
  const [error, setError] = useState<string | null>(null)
  // Success state to indicate when changes have been successfully saved, allowing for user feedback such as a success message or visual confirmation
  const [success, setSuccess] = useState(false)
  // Track expanded groups to manage which groups are currently expanded in UI, allowing for nested items to be shown or hidden
  const [expandedGroups, setExpandedGroups] = useState<Set<number>>(new Set())
  // Track expanded items
  const [expandedItems, setExpandedItems] = useState<Set<number>>(new Set())

  // Track deleted sub-items to be removed when saving
  const [deletedSubItems, setDeletedSubItems] = useState<Set<number>>(new Set())

  // Track deleted items to be removed when saving
  const [deletedItems, setDeletedItems] = useState<Set<number>>(new Set())

  // Validation errors state to store validation error messages for groups, items, and sub-items. The keys are in format "group-{id}", "item-{id}", "subitem-{id}" to associate errors with specific entities.
  const [validationErrors, setValidationErrors] = useState<{
    [key: string]: {
      name?: string
      groupHref?: string
      sortOrder?: string
      label?: string
      itemId?: string
      icon?: string
      href?: string
      badge?: string
    }
  }>({})

  // Load groups, items and sub-items on mount
  useEffect(() => {
    loadData(setLoading, setError, setGroups)
  }, [])

  // Wrapper functions that connect imported helper functions with component state
  
  // Load data from server
  const handleLoadData = () => loadData(setLoading, setError, setGroups)
  
  // Toggle expansion for groups and items
  const handleToggleGroupExpansion = (groupId: number) => toggleGroupExpansion(groupId, setExpandedGroups)
  const handleToggleItemExpansion = (itemId: number) => toggleItemExpansion(itemId, setExpandedItems)
  
  // Add new entities (group, item, sub-item)
  const handleAddNewGroup = () => addNewGroup(groups, setGroups)
  const handleAddNewItem = (groupId: number) => addNewItem(groupId, groups, setGroups)
  const handleAddNewSubItem = (groupId: number, itemId: number) => addNewSubItem(groupId, itemId, groups, setGroups)
  
  // Delete entities (group, item, sub-item)
  const handleDeleteGroup = (id: number) => deleteGroup(id, setGroups, setValidationErrors)
  const handleDeleteItem = (groupId: number, itemId: number) => deleteItem(groupId, itemId, groups, setGroups, setDeletedItems, setValidationErrors)
  const handleDeleteSubItemWrapper = (groupId: number, itemId: number, subItemId: number) =>
    handleDeleteSubItem(groupId, itemId, subItemId, groups, setGroups, setDeletedSubItems, setValidationErrors)
  
  // Toggle edit mode for entities
  const handleToggleGroupEdit = (groupId: number) => toggleGroupEdit(groupId, setGroups)
  const handleToggleItemEdit = (groupId: number, itemId: number) => toggleItemEdit(groupId, itemId, setGroups)
  const handleToggleSubItemEdit = (groupId: number, itemId: number, subItemId: number) => toggleSubItemEdit(groupId, itemId, subItemId, setGroups)
  
  // Handle field value changes for groups, items, and sub-items with validation
  const handleGroupFieldChangeWrapper = (groupId: number, field: 'name' | 'href' | 'sortOrder', value: string) =>
    handleGroupFieldChange(groupId, field, value, groups, setGroups, validationErrors, setValidationErrors)
  const handleItemFieldChangeWrapper = (groupId: number, itemId: number, field: 'label' | 'href' | 'sortOrder' | 'icon' | 'badge', value: string | number) =>
    handleItemFieldChange(groupId, itemId, field, value, groups, setGroups, validationErrors, setValidationErrors)
  const handleSubItemFieldChangeWrapper = (groupId: number, itemId: number, subItemId: number, field: 'label' | 'itemId' | 'href' | 'sortOrder' | 'icon' | 'badge', value: string | number) =>
    handleSubItemFieldChange(groupId, itemId, subItemId, field, value, groups, setGroups, validationErrors, setValidationErrors)
  
  // Cancel edit mode for entities and revert changes by resetting to original values
  const handleCancelGroupEdit = (groupId: number) => cancelGroupEdit(groupId, setGroups)
  const handleCancelItemEdit = (groupId: number, itemId: number) => cancelItemEdit(groupId, itemId, setGroups)
  const handleCancelSubItemEdit = (groupId: number, itemId: number, subItemId: number) => cancelSubItemEdit(groupId, itemId, subItemId, setGroups)
  
  // Validation and save functions that are called when user clicks "Save Changes". They validate all entities and then save if validation passes.
  const handleValidateAll = () => validateAll(groups, setValidationErrors)
  const handleSaveChanges = async () => {
    await saveChanges(groups, deletedSubItems, deletedItems, setSaving, setError, setSuccess, setDeletedSubItems, setDeletedItems, handleValidateAll, handleLoadData)
    // Refresh global Switchboard store so sidebar nav reflects saved changes immediately
    try {
      await useSwitchboardStore.getState().load()
      await useSwitchboardStore.getState().loadGroups()
    } catch {
      // store reload failure is non-blocking; editor already reloaded via handleLoadData
    }
  }

  // Computed property: Check if there are any unsaved changes across all entities to enable/disable "Save Changes" button and show a warning message if there are unsaved changes.
  // This checks the hasChanges flag for groups, items, and sub-items, as well as any deleted sub-items and items.
  const unsavedChanges = hasUnsavedChanges(groups, deletedSubItems, deletedItems)

  // Render loading state with a spinner while data is being fetched from server
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  // Main render: Header, messages, table, and footer actions for managing switchboard groups, items, and sub-items
  return (
    // Container with max width, centered, and padding with vertical spacing between sections 
    <div className="max-w-7xl mx-auto p-6 space-y-6 bg-blue-950" >
     <AibPageHeader
       title="Edit Switchboard Groups & Items"
       description="Manage all switchboard groups, items and sub-items in one place"
     />

      {/* Error message display */}
      {/* AibCard for  Error */}
      {error && <AibCardError error={error} />}

      {/* Success message display */}
      {/* AibCard for  Success */}
      {success && <AibCardSuccess />}

      {/* Main editable table */}
      <Card >
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>
              {/* Display total counts of groups, items, and sub-items in header for quick overview */}
              All Groups ({groups.length}) & Items ({groups.reduce((acc, g) => acc + g.items.length, 0)}) & Sub-items ({groups.reduce((acc, g) => acc + g.items.reduce((iAcc, i) => iAcc + (i.subItems || []).length, 0), 0)})
            </CardTitle>
            <div className="flex items-center gap-3">
              {/* AibButton for  Save */}
              <AibButtonSave
                onClick={handleSaveChanges}
                saving={saving}
                hasUnsavedChanges={unsavedChanges}
              />
              {/* AibButton for  Refresh */}
              <AibButtonRefresh
                onClick={handleLoadData}
                loading={loading}
                text="Refresh"
                additionalDisabled={saving}
              />
              {/* Unsaved Changes indicator */}
              {unsavedChanges && (
                <span className="text-sm text-muted-foreground">
                  You have unsaved changes
                </span>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Table container with horizontal scrolling for better usability on smaller screens */}
          <div className="w-full overflow-x-auto">
            {/* Table with fixed column layout for hierarchy with full width */}
            <table className="w-full">
 {/* Heading row for table with fixed column layout for hierarchy with full width */}
              <thead>
                <tr className="border-b">
                  {/* Table Headers */}
                  <th className="text-left py-2 px-1 font-medium text-muted-foreground w-8"></th>
                  <th className="text-left py-2 px-1 font-medium text-muted-foreground w-1/5">
                    Label/Name <span className="text-destructive">*</span>
                  </th>
                  <th className="text-left py-2 px-1 font-medium text-muted-foreground w-1/4">
                    Href / Details
                  </th>
                  <th className="text-left py-2 px-1 font-medium text-muted-foreground w-32">
                    Icon
                  </th>
                  <th className="text-left py-2 px-1 font-medium text-muted-foreground w-24">
                    Sort Order
                  </th>
                  <th className="text-left py-2 px-1 font-medium text-muted-foreground w-32">
                    Status
                  </th>
                  <th className="text-left py-2 px-1 font-medium text-muted-foreground w-32">
                    Actions
                  </th>
                </tr>
              </thead>
              {/* Table body */}
              <tbody>
                {/* Render each group with nested items and sub-items */}
                {groups.map((group) => (
                  <Fragment key={`group-fragment-${group.id}`}>
 {/* Group row with expand/collapse button and total item count */}
                    <tr
                      key={`group-${group.id}`}
                      className={HIERARCHY_ROW_STYLES.group}
                    >
                      {/* Expand/collapse button */}
                      <td className="py-2 px-1">
                        {/* AibButton for  Toggle */}
                        <AibButtonToggleW6
                          onClick={() => handleToggleGroupExpansion(group.id)}
                          expanded={expandedGroups.has(group.id)}
                        />
                      </td>

                     {/* Group name - editable input or display */}
                      <td className="py-2 px-1">
                        {group.isEditing ? (
                          <Input
                            type="text"
                            value={group.name}
                            onChange={(e) => handleGroupFieldChangeWrapper(group.id, 'name', e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                handleToggleGroupEdit(group.id)
                              } else if (e.key === 'Escape') {
                                handleCancelGroupEdit(group.id)
                              }
                            }}
                            autoFocus
                            className={validationErrors[`group-${group.id}`]?.name ? 'border-destructive' : ''}
                          />
                        ) : (
                          <span className={group.hasChanges ? 'font-semibold' : ''}>
                            {group.name || <span className="text-muted-foreground italic">Not set</span>}
                            {!group.isNew && (
                              <span className="ml-2 text-xs text-muted-foreground">
                                ({group.items?.length ?? 0} item{(group.items?.length ?? 0) === 1 ? '' : 's'})
                              </span>
                            )}
                          </span>
                        )}
                        {validationErrors[`group-${group.id}`]?.name && (
                          <p className="text-sm text-destructive mt-1">
                            {validationErrors[`group-${group.id}`].name}
                          </p>
                        )}
                      </td>

                      {/* Input for  Group Href */}
                      <td className="py-2 px-1">
                        {group.isEditing ? (
                          <Input
                            type="text"
                            value={group.href || ''}
                            onChange={(e) => handleGroupFieldChangeWrapper(group.id, 'href', e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                handleToggleGroupEdit(group.id)
                              } else if (e.key === 'Escape') {
                                handleCancelGroupEdit(group.id)
                              }
                            }}
                            placeholder="e.g. /order-work-order"
                            className={validationErrors[`group-${group.id}`]?.groupHref ? 'border-destructive' : ''}
                          />
                        ) : (
                          <span className={group.hasChanges ? 'font-semibold' : ''}>
                            {group.href || <span className="text-muted-foreground italic">-</span>}
                          </span>
                        )}
                        {validationErrors[`group-${group.id}`]?.groupHref && (
                          <p className="text-sm text-destructive mt-1">
                            {validationErrors[`group-${group.id}`].groupHref}
                          </p>
                        )}
                      </td>

                      {/* Icon column (not applicable for groups) */}
                      <td className="py-2 px-1">
                        <span className="text-muted-foreground italic">-</span>
                      </td>

                      {/* Sort order - editable number input or display */}
                      <td className="py-2 px-1">
                        {group.isEditing ? (
                          <Input
                            type="number"
                            value={group.sortOrder}
                            onChange={(e) => handleGroupFieldChangeWrapper(group.id, 'sortOrder', e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                handleToggleGroupEdit(group.id)
                              } else if (e.key === 'Escape') {
                                handleCancelGroupEdit(group.id)
                              }
                            }}
                            min="0"
                            className={validationErrors[`group-${group.id}`]?.sortOrder ? 'border-destructive' : ''}
                          />
                        ) : (
                          <span className={group.hasChanges ? 'font-semibold' : ''}>
                            {group.sortOrder}
                          </span>
                        )}
                        {validationErrors[`group-${group.id}`]?.sortOrder && (
                          <p className="text-sm text-destructive mt-1">
                            {validationErrors[`group-${group.id}`].sortOrder}
                          </p>
                        )}
                      </td>

                      {/* Status badges (Modified/New) */}
                      <td className="py-2 px-1">
                        {group.hasChanges && (
                          <span className="text-xs bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded">
                            Modified
                          </span>
                        )}
                        {group.isNew && (
                          <span className="text-xs bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded ml-1">
                            New
                          </span>
                        )}
                      </td>

                      {/* Action buttons */}
                      <td className="py-2 px-1">
                        <div className="flex items-center gap-1">
                          {group.isEditing ? (
                            <>
                              {/* AibButton for  Confirm */}
                              <AibButtonCheckW7
                                onClick={() => handleToggleGroupEdit(group.id)}
                              />
                              {/* AibButton for  Delete */}
                              <AibButtonTrash2W7
                                onClick={() => handleDeleteGroup(group.id)}
                              />
                            </>
                          ) : (
                            <>
                              <AibButtonCheckW7
                                onClick={() => handleToggleGroupEdit(group.id)}
                                color="blue"
                              />
                              <AibButtonTrash2W7
                                onClick={() => handleDeleteGroup(group.id)}
                              />
                            </>
                          )}
                        </div>
                      </td>
                    </tr>

                    {/* Item rows (shown when group is expanded) */}
                    <SwitchboardEditItem
                      group={group}
                      expanded={expandedGroups.has(group.id)}
                      expandedItems={expandedItems}
                      validationErrors={validationErrors}
                      onToggleItemExpansion={handleToggleItemExpansion}
                      onToggleItemEdit={handleToggleItemEdit}
                      onItemFieldChange={handleItemFieldChangeWrapper}
                      onCancelItemEdit={handleCancelItemEdit}
                      onDeleteItem={handleDeleteItem}
                      onAddItem={handleAddNewItem}
                      subItemActions={{
                        onToggleSubItemEdit: handleToggleSubItemEdit,
                        onSubItemFieldChange: handleSubItemFieldChangeWrapper,
                        onCancelSubItemEdit: handleCancelSubItemEdit,
                        onDeleteSubItem: handleDeleteSubItemWrapper,
                        onAddSubItem: handleAddNewSubItem,
                      }}
                    />
                  </Fragment>
                ))}
                  {/* Add new group button */}
                  <tr className={HIERARCHY_ROW_STYLES.addGroup}>
                     <td colSpan={7} className="py-2 px-1">
                       <AibButtonPlusSM
                         onClick={handleAddNewGroup}
                         text="Add Group"
                       />
                    </td>
                  </tr>
                  {/* Empty state */}
                  {groups.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-muted-foreground">
                        No groups found.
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
