import { getSwMenuTree, updateGroup, createGroup, createItem, updateItem, createSubItem, updateSubItem, deleteSubItem, deleteItem as deleteItemApi,} from '../Sw.api'
import type { GroupRow, SwitchboardEditSetters, SwitchboardEditState } from './SwitchboardEdit.types'

// Check if there are any unsaved changes across all entities to enable/disable "Save Changes" button and show a warning message if there are unsaved changes.
// This checks the hasChanges flag for groups, items, and sub-items, as well as any deleted sub-items.
export function hasUnsavedChanges(
  groups: GroupRow[],
  deletedSubItems: Set<number>,
  deletedItems: Set<number>
): boolean {
  return (
    groups.some((g) => g.hasChanges) ||
    groups.some((g) => g.items.some((i) => i.hasChanges)) ||
    groups.some((g) => g.items.some((i) => (i.subItems || []).some((sub) => sub.hasChanges))) ||
    deletedSubItems.size > 0 ||
    deletedItems.size > 0
  )
}

// Load all groups with their items on mount and after saving changes. This function fetches the menu tree data, then transforms it into the nested GroupRow format used for rendering and editing in the UI. It also handles loading and error states during the data fetch process.
export async function loadData(
  setLoading: SwitchboardEditSetters['setLoading'],
  setError: SwitchboardEditSetters['setError'],
  setGroups: SwitchboardEditSetters['setGroups']
) {
  try {
    setLoading(true)
    setError(null)
    // Fetch the menu tree (groups with nested items and sub-items)
    const menuTreeData = await getSwMenuTree()

    // Transform to GroupRow format with nested items for easier rendering and editing in the UI
    // This transformation also initializes the editing state and original values for change tracking and validation
    setGroups(
      menuTreeData.map((group: any) => ({
        id: group.id,
        name: group.name,
        href: group.href ?? null,
        sortOrder: group.sortOrder,
        isEditing: false,
        hasChanges: false,
        isNew: false,
        originalName: group.name,
        originalHref: group.href ?? null,
        originalSortOrder: group.sortOrder,
        items: (group.items || []).map((item: any) => ({
          id: item.id,
          groupId: group.id,
          label: item.label,
          href: item.href,
          sortOrder: item.sortOrder,
          icon: item.icon,
          badge: item.badge,
          isEditing: false,
          hasChanges: false,
          isNew: false,
          originalLabel: item.label,
          originalHref: item.href,
          originalSortOrder: item.sortOrder,
          originalIcon: item.icon,
          originalBadge: item.badge,
          originalGroupId: group.id,
          subItems: (item.subItems || []).map((sub: any) => ({
            id: sub.id,
            itemId: sub.itemId,
            label: sub.label,
            icon: sub.icon,
            href: sub.href,
            badge: sub.badge,
            sortOrder: sub.sortOrder,
            isEditing: false,
            hasChanges: false,
            isNew: false,
            originalLabel: sub.label,
            originalItemId: sub.itemId,
            originalIcon: sub.icon,
            originalHref: sub.href,
            originalBadge: sub.badge,
            originalSortOrder: sub.sortOrder,
          })),
        })),
      }))
    )
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Failed to load menu groups')
  } finally {
    setLoading(false)
  }
}

// Toggle group expansion
export function toggleGroupExpansion(
  groupId: number,
  setExpandedGroups: SwitchboardEditSetters['setExpandedGroups']
) {
  setExpandedGroups((prev) => {
    const newSet = new Set(prev)
    if (newSet.has(groupId)) {
      newSet.delete(groupId)
    } else {
      newSet.add(groupId)
    }
    return newSet
  })
}

// Add new group row. This function generates a new unique ID for the group,
// then updates the state to add a new group with default values.
// The new group is initialized in edit mode with hasChanges set to true, allowing the user to immediately edit the new group's details.
export function addNewGroup(
  groups: GroupRow[],
  setGroups: SwitchboardEditSetters['setGroups']
) {
  const newId = Math.max(0, ...groups.map((g) => g.id)) + 1
  setGroups((prev) => [
    ...prev,
    {
      id: newId,
      name: '',
      href: '',
      sortOrder: prev.length,
      isEditing: true,
      hasChanges: true,
      isNew: true,
      originalName: '',
      originalHref: '',
      originalSortOrder: prev.length,
      items: [],
    },
  ])
}

// Add new item row to a group with a given group ID. This function generates a new unique ID for the item
export function addNewItem(
  groupId: number,
  groups: GroupRow[],
  setGroups: SwitchboardEditSetters['setGroups']
) {
  const newId = Math.max(0, ...groups.flatMap((g) => g.items.map((i) => i.id))) + 1
  setGroups((prev) =>
    prev.map((g) =>
      g.id === groupId
        ? {
            ...g,
            items: [
              ...g.items,
              {
                id: newId,
                groupId,
                label: '',
                href: '',
                sortOrder: g.items.length,
                icon: 'FileText',
                badge: '',
                isEditing: true,
                hasChanges: true,
                isNew: true,
                originalLabel: '',
                originalHref: '',
                originalSortOrder: g.items.length,
                originalIcon: 'FileText',
                originalBadge: '',
                originalGroupId: groupId,
              },
            ],
          }
        : g
    )
  )
}

// Delete group 
export function deleteGroup(
  id: number,
  setGroups: SwitchboardEditSetters['setGroups'],
  setValidationErrors: SwitchboardEditSetters['setValidationErrors']
) {
  setGroups((prev) => prev.filter((g) => g.id !== id))
  // Clear validation errors for this group
  setValidationErrors((prev) => {
    const newErrors = { ...prev }
    delete newErrors[`group-${id}`]
    return newErrors
  })
}

// Delete item
export function deleteItem(
  groupId: number,
  itemId: number,
  groups: GroupRow[],
  setGroups: SwitchboardEditSetters['setGroups'],
  setDeletedItems: SwitchboardEditSetters['setDeletedItems'],
  setValidationErrors: SwitchboardEditSetters['setValidationErrors']
) {
  // Find if the item is new before removing it from state
  let isNew = false
  const itemToDelete = groups
    .find((g) => g.id === groupId)
    ?.items.find((i) => i.id === itemId)
  
  if (itemToDelete) {
    isNew = itemToDelete.isNew
  }

  // Remove the item from state
  setGroups((prev) =>
    prev.map((g) =>
      g.id === groupId
        ? { ...g, items: g.items.filter((i) => i.id !== itemId) }
        : g
    )
  )

  // Add to deleted items tracking (only if it's not a new item)
  if (!isNew) {
    setDeletedItems((prev) => new Set(prev).add(itemId))
  }

  // Clear validation errors for this item
  setValidationErrors((prev) => {
    const newErrors = { ...prev }
    delete newErrors[`item-${itemId}`]
    return newErrors
  })
}

// Toggle edit mode for a group
export function toggleGroupEdit(
  groupId: number,
  setGroups: SwitchboardEditSetters['setGroups']
) {
  setGroups((prev) =>
    prev.map((g) => (g.id === groupId ? { ...g, isEditing: !g.isEditing } : g))
  )
}

// Toggle edit mode for an item
export function toggleItemEdit(
  groupId: number,
  itemId: number,
  setGroups: SwitchboardEditSetters['setGroups']
) {
  setGroups((prev) =>
    prev.map((g) =>
      g.id === groupId
        ? {
            ...g,
            items: g.items.map((i) =>
              i.id === itemId ? { ...i, isEditing: !i.isEditing } : i
            ),
          }
        : g
    )
  )
}

// Handle group field value change
export function handleGroupFieldChange(
  groupId: number,
  field: 'name' | 'href' | 'sortOrder',
  value: string,
  groups: GroupRow[],
  setGroups: SwitchboardEditSetters['setGroups'],
  validationErrors: SwitchboardEditState['validationErrors'],
  setValidationErrors: SwitchboardEditSetters['setValidationErrors']
) {
  setGroups((prev) =>
    prev.map((g) => {
      if (g.id !== groupId) return g

      const newValue = field === 'sortOrder' ? parseInt(value, 10) || 0 : value
      const originalValue =
        field === 'name' ? g.originalName : field === 'href' ? g.originalHref : g.originalSortOrder
      const hasChanges = newValue !== originalValue

      return {
        ...g,
        [field]: newValue,
        hasChanges: g.hasChanges || hasChanges,
      }
    })
  )

  // Clear validation error when user starts typing
  const errorKey = field === 'href' ? 'groupHref' : field
  if (validationErrors[`group-${groupId}`]?.[errorKey]) {
    setValidationErrors((prev) => {
      const newErrors = { ...prev }
      if (newErrors[`group-${groupId}`]) {
        delete newErrors[`group-${groupId}`][errorKey]
        if (Object.keys(newErrors[`group-${groupId}`]).length === 0) {
          delete newErrors[`group-${groupId}`]
        }
      }
      return newErrors
    })
  }
}

// Handle item field value change
export function handleItemFieldChange(
  groupId: number,
  itemId: number,
  field: 'label' | 'href' | 'sortOrder' | 'icon' | 'badge',
  value: string | number,
  groups: GroupRow[],
  setGroups: SwitchboardEditSetters['setGroups'],
  validationErrors: SwitchboardEditState['validationErrors'],
  setValidationErrors: SwitchboardEditSetters['setValidationErrors']
) {
  setGroups((prev) =>
    prev.map((g) => {
      if (g.id !== groupId) return g

      return {
        ...g,
        items: g.items.map((i) => {
          if (i.id !== itemId) return i

          const newValue = field === 'sortOrder'
            ? (typeof value === 'number' ? value : parseInt(value.toString(), 10) || 0)
            : value

          const hasChanges =
            field === 'label'
              ? newValue !== i.originalLabel
              : field === 'href'
              ? newValue !== i.originalHref
              : field === 'sortOrder'
              ? newValue !== i.originalSortOrder
              : field === 'icon'
              ? newValue !== i.originalIcon
              : field === 'badge'
              ? newValue !== i.originalBadge
              : false

          return {
            ...i,
            [field]: newValue,
            hasChanges: i.hasChanges || hasChanges,
          }
        }),
      }
    })
  )

  // Clear validation error when user starts typing
  if (validationErrors[`item-${itemId}`]?.[field]) {
    setValidationErrors((prev) => {
      const newErrors = { ...prev }
      if (newErrors[`item-${itemId}`]) {
        delete newErrors[`item-${itemId}`][field]
        if (Object.keys(newErrors[`item-${itemId}`]).length === 0) {
          delete newErrors[`item-${itemId}`]
        }
      }
      return newErrors
    })
  }
}

// Cancel edit for a group
export function cancelGroupEdit(
  groupId: number,
  setGroups: SwitchboardEditSetters['setGroups']
) {
  setGroups((prev) =>
    prev.map((g) =>
      g.id === groupId
        ? {
            ...g,
            name: g.originalName,
            href: g.originalHref,
            sortOrder: g.originalSortOrder,
            isEditing: false,
            hasChanges: false,
          }
        : g
    )
  )
}

// Cancel edit for an item
export function cancelItemEdit(
  groupId: number,
  itemId: number,
  setGroups: SwitchboardEditSetters['setGroups']
) {
  setGroups((prev) =>
    prev.map((g) =>
      g.id === groupId
        ? {
            ...g,
            items: g.items.map((i) =>
              i.id === itemId
                ? {
                    ...i,
                    label: i.originalLabel,
                    href: i.originalHref,
                    sortOrder: i.originalSortOrder,
                    icon: i.originalIcon,
                    badge: i.originalBadge,
                    groupId: i.originalGroupId,
                    isEditing: false,
                    hasChanges: false,
                  }
                : i
            ),
          }
        : g
    )
  )
}

// Toggle item expansion for sub-items
export function toggleItemExpansion(
  itemId: number,
  setExpandedItems: SwitchboardEditSetters['setExpandedItems']
) {
  setExpandedItems((prev) => {
    const newSet = new Set(prev)
    if (newSet.has(itemId)) {
      newSet.delete(itemId)
    } else {
      newSet.add(itemId)
    }
    return newSet
  })
}

// Add new sub-item row to an item
export function addNewSubItem(
  groupId: number,
  itemId: number,
  groups: GroupRow[],
  setGroups: SwitchboardEditSetters['setGroups']
) {
  const newId = Math.max(0, ...groups.flatMap((g) => g.items.flatMap((i) => (i.subItems || []).map((sub) => sub.id)))) + 1
  setGroups((prev) =>
    prev.map((g) =>
      g.id === groupId
        ? {
            ...g,
            items: g.items.map((i) =>
              i.id === itemId
                ? {
                    ...i,
                    subItems: [
                      ...(i.subItems || []),
                      {
                        id: newId,
                        itemId,
                        label: '',
                        icon: 'FileText',
                        href: '',
                        badge: '',
                        sortOrder: (i.subItems || []).length,
                        isEditing: true,
                        hasChanges: true,
                        isNew: true,
                        originalLabel: '',
                        originalItemId: itemId,
                        originalIcon: 'FileText',
                        originalHref: '',
                        originalBadge: '',
                        originalSortOrder: (i.subItems || []).length,
                      },
                    ],
                  }
                : i
            ),
          }
        : g
    )
  )
}

// Delete sub-item
export function handleDeleteSubItem(
  groupId: number,
  itemId: number,
  subItemId: number,
  groups: GroupRow[],
  setGroups: SwitchboardEditSetters['setGroups'],
  setDeletedSubItems: SwitchboardEditSetters['setDeletedSubItems'],
  setValidationErrors: SwitchboardEditSetters['setValidationErrors']
) {
  // Find if the sub-item is new before removing it from state
  let isNew = false
  const subItemToDelete = groups
    .find((g) => g.id === groupId)
    ?.items.find((i) => i.id === itemId)
    ?.subItems?.find((sub) => sub.id === subItemId)
  
  if (subItemToDelete) {
    isNew = subItemToDelete.isNew
  }

  // Remove the sub-item from state
  setGroups((prev) =>
    prev.map((g) =>
      g.id === groupId
        ? {
            ...g,
            items: g.items.map((i) =>
              i.id === itemId ? { ...i, subItems: (i.subItems || []).filter((sub) => sub.id !== subItemId) } : i
            ),
          }
        : g
    )
  )

  // Add to deleted sub-items tracking (only if it's not a new item)
  if (!isNew) {
    setDeletedSubItems((prev) => new Set(prev).add(subItemId))
  }

  // Clear validation errors for this sub-item
  setValidationErrors((prev) => {
    const newErrors = { ...prev }
    delete newErrors[`subitem-${subItemId}`]
    return newErrors
  })
}

// Toggle edit mode for a sub-item
export function toggleSubItemEdit(
  groupId: number,
  itemId: number,
  subItemId: number,
  setGroups: SwitchboardEditSetters['setGroups']
) {
  setGroups((prev) =>
    prev.map((g) =>
      g.id === groupId
        ? {
            ...g,
            items: g.items.map((i) =>
              i.id === itemId
                ? {
                    ...i,
                    subItems: (i.subItems || []).map((sub) =>
                      sub.id === subItemId ? { ...sub, isEditing: !sub.isEditing } : sub
                    ),
                  }
                : i
            ),
          }
        : g
    )
  )
}

// Handle sub-item field value change
export function handleSubItemFieldChange(
  groupId: number,
  itemId: number,
  subItemId: number,
  field: 'label' | 'itemId' | 'href' | 'sortOrder' | 'icon' | 'badge',
  value: string | number,
  groups: GroupRow[],
  setGroups: SwitchboardEditSetters['setGroups'],
  validationErrors: SwitchboardEditState['validationErrors'],
  setValidationErrors: SwitchboardEditSetters['setValidationErrors']
) {
  setGroups((prev) =>
    prev.map((g) => {
      if (g.id !== groupId) return g

      return {
        ...g,
        items: g.items.map((i) => {
          if (i.id !== itemId) return i

          return {
            ...i,
            subItems: (i.subItems || []).map((sub) => {
              if (sub.id !== subItemId) return sub

              const newValue = field === 'sortOrder' || field === 'itemId'
                ? (typeof value === 'number' ? value : parseInt(value.toString(), 10) || 0)
                : value

              const hasChanges =
                field === 'label'
                  ? newValue !== sub.originalLabel
                  : field === 'itemId'
                  ? newValue !== sub.originalItemId
                  : field === 'href'
                  ? newValue !== sub.originalHref
                  : field === 'sortOrder'
                  ? newValue !== sub.originalSortOrder
                  : field === 'icon'
                  ? newValue !== sub.originalIcon
                  : field === 'badge'
                  ? newValue !== sub.originalBadge
                  : false

              return {
                ...sub,
                [field]: newValue,
                hasChanges: sub.hasChanges || hasChanges,
              }
            }),
          }
        }),
      }
    })
  )

  // Clear validation error when user starts typing
  if (validationErrors[`subitem-${subItemId}`]?.[field]) {
    setValidationErrors((prev) => {
      const newErrors = { ...prev }
      if (newErrors[`subitem-${subItemId}`]) {
        delete newErrors[`subitem-${subItemId}`][field]
        if (Object.keys(newErrors[`subitem-${subItemId}`]).length === 0) {
          delete newErrors[`subitem-${subItemId}`]
        }
      }
      return newErrors
    })
  }
}

// Cancel edit for a sub-item
export function cancelSubItemEdit(
  groupId: number,
  itemId: number,
  subItemId: number,
  setGroups: SwitchboardEditSetters['setGroups']
) {
  setGroups((prev) =>
    prev.map((g) =>
      g.id === groupId
        ? {
            ...g,
            items: g.items.map((i) =>
              i.id === itemId
                ? {
                    ...i,
                    subItems: (i.subItems || []).map((sub) =>
                      sub.id === subItemId
                        ? {
                            ...sub,
                            label: sub.originalLabel,
                            itemId: sub.originalItemId,
                            href: sub.originalHref,
                            sortOrder: sub.originalSortOrder,
                            icon: sub.originalIcon,
                            badge: sub.originalBadge,
                            isEditing: false,
                            hasChanges: false,
                          }
                        : sub
                    ),
                  }
                : i
            ),
          }
        : g
    )
  )
}

// Validate all groups, items and sub-items
export function validateAll(
  groups: GroupRow[],
  setValidationErrors: SwitchboardEditSetters['setValidationErrors']
): boolean {
  const errors: {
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
  } = {}

  groups.forEach((group) => {
    // Validate group
    const groupErrors: { name?: string; groupHref?: string; sortOrder?: string } = {}

    if (!group.name.trim()) {
      groupErrors.name = 'Group name is required'
    }

    if (group.sortOrder < 0) {
      groupErrors.sortOrder = 'Sort order must be a non-negative number'
    }

    if (Object.keys(groupErrors).length > 0) {
      errors[`group-${group.id}`] = groupErrors
    }

    // Validate items
    group.items.forEach((item) => {
      const itemErrors: {
        label?: string
        href?: string
        sortOrder?: string
        icon?: string
        badge?: string
      } = {}

      if (!item.label.trim()) {
        itemErrors.label = 'Item label is required'
      }

      if (item.sortOrder < 0) {
        itemErrors.sortOrder = 'Sort order must be a non-negative number'
      }

      if (Object.keys(itemErrors).length > 0) {
        errors[`item-${item.id}`] = itemErrors
      }

      // Validate sub-items
      ;(item.subItems || []).forEach((subItem) => {
        const subItemErrors: {
          label?: string
          itemId?: string
          href?: string
          sortOrder?: string
          icon?: string
          badge?: string
        } = {}

        if (!subItem.label.trim()) {
          subItemErrors.label = 'Sub-item label is required'
        }

        if (subItem.sortOrder < 0) {
          subItemErrors.sortOrder = 'Sort order must be a non-negative number'
        }

        if (!subItem.itemId || subItem.itemId < 1) {
          subItemErrors.itemId = 'ItemID is required'
        }

        if (Object.keys(subItemErrors).length > 0) {
          errors[`subitem-${subItem.id}`] = subItemErrors
        }
      })
    })
  })

  setValidationErrors(errors)
  return Object.keys(errors).length === 0
}

// Save all changes
export async function saveChanges(
  groups: GroupRow[],
  deletedSubItems: Set<number>,
  deletedItems: Set<number>,
  setSaving: SwitchboardEditSetters['setSaving'],
  setError: SwitchboardEditSetters['setError'],
  setSuccess: SwitchboardEditSetters['setSuccess'],
  setDeletedSubItems: SwitchboardEditSetters['setDeletedSubItems'],
  setDeletedItems: SwitchboardEditSetters['setDeletedItems'],
  validateAllFn: () => boolean,
  loadDataFn: () => Promise<void>
) {
  console.log('saveChanges called', { groupsCount: groups.length })
  if (!validateAllFn()) {
    setError('Please fix validation errors before saving')
    return
  }

  const changedGroups = groups.filter((g) => g.hasChanges || g.isNew)
  const changedItems = groups.flatMap((g) =>
    g.items.filter((i) => i.hasChanges || i.isNew)
  )
  console.log('changedItems count', changedItems.length, changedItems.map(i => ({ id: i.id, label: i.label, hasChanges: i.hasChanges, isNew: i.isNew })))
  const changedSubItems = groups.flatMap((g) =>
    g.items.flatMap((i) => (i.subItems || []).filter((sub) => sub.hasChanges || sub.isNew))
  )
  console.log('changedSubItems count', changedSubItems.length)

  if (changedGroups.length === 0 && changedItems.length === 0 && changedSubItems.length === 0 && deletedSubItems.size === 0 && deletedItems.size === 0) {
    setError('No changes to save')
    return
  }

  setSaving(true)
  setError(null)
  setSuccess(false)

  try {
    // Save each changed group
    for (const group of changedGroups) {
      if (group.isNew) {
        // Create new group
        await createGroup({
          GroupName: group.name,
          GroupOrder: group.sortOrder,
          GroupHref: group.href || undefined,
        })
      } else {
        // Update existing group
        await updateGroup(group.id, {
          name: group.name,
          sortOrder: group.sortOrder,
          href: group.href ?? null,
        })
      }
    }

    // Save each changed item
    for (const item of changedItems) {
      if (item.isNew) {
        // Create new item
        await createItem({
          groupId: item.groupId,
          ItemLabel: item.label,
          ItemHref: item.href ?? undefined,
          ItemOrder: item.sortOrder,
          ItemIcon: item.icon,
          ItemBadge: item.badge ?? undefined,
        })
      } else {
        // Update existing item
        console.log('Updating item', item.id, { ItemLabel: item.label, ItemHref: item.href ?? undefined, ItemOrder: item.sortOrder, ItemIcon: item.icon, ItemBadge: item.badge ?? undefined })
        await updateItem(item.id, {
          ItemLabel: item.label,
          ItemHref: item.href ?? undefined,
          ItemOrder: item.sortOrder,
          ItemIcon: item.icon,
          ItemBadge: item.badge ?? undefined,
        })
        console.log('Updated item', item.id)
      }
    }

    // Save each changed sub-item
    for (const subItem of changedSubItems) {
      if (subItem.isNew) {
        // Create new sub-item
        await createSubItem({
          ItemID: subItem.itemId,
          Sublabel: subItem.label,
          Subhref: subItem.href ?? undefined,
          SubOrder: subItem.sortOrder,
          Subicon: subItem.icon,
          Subbadge: subItem.badge ?? undefined,
        })
      } else {
        // Update existing sub-item
        await updateSubItem(subItem.id, {
          ItemID: subItem.itemId,
          Sublabel: subItem.label,
          Subhref: subItem.href ?? undefined,
          SubOrder: subItem.sortOrder,
          Subicon: subItem.icon,
          Subbadge: subItem.badge ?? undefined,
        })
      }
    }

    // Delete items that were marked for deletion
    for (const itemId of deletedItems) {
      await deleteItemApi(itemId)
    }

    // Delete sub-items that were marked for deletion
    for (const subItemId of deletedSubItems) {
      await deleteSubItem(subItemId)
    }

    // Clear deleted items and sub-items tracking after successful save
    setDeletedItems(new Set())
    setDeletedSubItems(new Set())

    setSuccess(true)
    // Reload data to get updated data
    await loadDataFn()

    setTimeout(() => {
      setSuccess(false)
    }, 3000)
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Failed to save changes')
  } finally {
    setSaving(false)
  }
}
