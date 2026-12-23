// Represents (3rd level) Group > Item > Sub-item
export interface SubItemRow {
  id: number
  itemId: number
  label: string
  icon: string
  href: string | null
  badge: string | null
  sortOrder: number
  isEditing: boolean
  hasChanges: boolean
  isNew: boolean
  originalLabel: string
  originalItemId: number
  originalIcon: string
  originalHref: string | null
  originalBadge: string | null
  originalSortOrder: number
}

// Represents (2nd level) Group > Item
export interface ItemRow {
  id: number
  groupId: number
  label: string
  href: string | null
  sortOrder: number
  icon: string
  badge: string | null
  isEditing: boolean
  hasChanges: boolean
  isNew: boolean
  originalLabel: string
  originalHref: string | null
  originalSortOrder: number
  originalIcon: string
  originalBadge: string | null
  originalGroupId: number
  subItems?: SubItemRow[]
}

// Represents (1st level) Group
export interface GroupRow {
  id: number
  name: string
  href: string | null
  sortOrder: number
  isEditing: boolean
  hasChanges: boolean
  isNew: boolean
  originalName: string
  originalHref: string | null
  originalSortOrder: number
  items: ItemRow[]
}

export interface SwitchboardEditState {
  groups: GroupRow[]
  loading: boolean
  saving: boolean
  error: string | null
  success: boolean
  expandedGroups: Set<number>
  expandedItems: Set<number>
  deletedSubItems: Set<number>
  deletedItems: Set<number>
  validationErrors: {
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
  }
}

export interface SwitchboardEditSetters {
  setGroups: React.Dispatch<React.SetStateAction<GroupRow[]>>
  setLoading: React.Dispatch<React.SetStateAction<boolean>>
  setSaving: React.Dispatch<React.SetStateAction<boolean>>
  setError: React.Dispatch<React.SetStateAction<string | null>>
  setSuccess: React.Dispatch<React.SetStateAction<boolean>>
  setExpandedGroups: React.Dispatch<React.SetStateAction<Set<number>>>
  setExpandedItems: React.Dispatch<React.SetStateAction<Set<number>>>
  setDeletedSubItems: React.Dispatch<React.SetStateAction<Set<number>>>
  setDeletedItems: React.Dispatch<React.SetStateAction<Set<number>>>
  setValidationErrors: React.Dispatch<React.SetStateAction<SwitchboardEditState['validationErrors']>>
}

// Predefined styles for different row types in the hierarchy to visually distinguish them and indicate their nesting level
export const HIERARCHY_ROW_STYLES = {
  group:
    'border-b bg-slate-100 dark:bg-slate-800/60 hover:bg-slate-200 dark:hover:bg-slate-700/70 transition-colors border-l-4 border-l-slate-500',
  item:
    'border-b bg-violet-100 dark:bg-violet-950/50 hover:bg-violet-200 dark:hover:bg-violet-900/60 transition-colors border-l-4 border-l-violet-500',
  subItem:
    'border-b bg-emerald-100 dark:bg-emerald-950/50 hover:bg-emerald-200 dark:hover:bg-emerald-900/60 transition-colors border-l-4 border-l-emerald-500',
  addGroup: 'border-b bg-slate-50/60 dark:bg-slate-900/30 border-l-4 border-l-slate-400',
  addItem: 'border-b bg-violet-50/60 dark:bg-violet-950/30 border-l-4 border-l-violet-400',
  addSubItem: 'border-b bg-emerald-50/60 dark:bg-emerald-950/30 border-l-4 border-l-emerald-400',
} as const

// Predefined icons available for sub-items
export const Switchboard_Icon = [
  'AibIconSale',
  'AibIconBulk',
  'AibIconExp',
  'AibIconWork',
  'AibIconCap',
  'AibIconCust',
  'AibIconProd',
  'AibIconBProd',
  'AibIconSup',
  'AibIconSwB',
  'AibIconCash',
  'AibIconTotal',
  'AibIconAuth',
  'Home',
  'Folder',
  'FileText',
  'Layout',
  'Settings',
  'Users',
  'BarChart3',
  'Check',
  'Search',
  'Plus',
  'Menu',
  'List',
  'Grid',
  'X',
] as const
