//#region src/slices/Switchboard/Switchboard.types.ts
/**
 * This file contains TypeScript type definitions for switchboard/menu management, including:
 * - SwMenuGroupDTO: Menu group data transfer object
 * - SwMenuGroupTreeDTO: Menu group with its items
 * - SwMenuItemDTO: Menu item with sub-items
 * - SwMenuItemSubDTO: Menu sub-item
 * - Input types for creating/updating groups, items, and sub-items
 * - ApiResponse: Standard API response wrapper type   
 * 
 */
//#endregion

// DTOs

/**
 * Menu group DTO.
 */
export interface SwMenuGroupDTO {
  IDGroup: number
  GroupName: string
  GroupOrder: number
  GroupHref: string | null
}

/**
 * Menu group DTO with its items.
 */
export interface SwMenuGroupTreeDTO {
  IDGroup: number
  GroupName: string
  GroupOrder: number
  GroupHref: string | null
  items: SwMenuItemDTO[]
}

/**
 * Menu item DTO with sub-items.
 */
export interface SwMenuItemDTO {
  IDItem: number
  groupId: number
  ItemLabel: string
  ItemIcon: string
  ItemHref: string | null
  ItemBadge: string | null
  ItemOrder: number
  subItems: SwMenuItemSubDTO[]
}

/**
 * Menu sub-item DTO.
 */
export interface SwMenuItemSubDTO {
  IDSub: number
  ItemID: number
  Sublabel: string
  Subicon: string
  Subhref: string | null
  Subbadge: string | null
  SubOrder: number
}

// Input Types

/**
 * Input for creating a new menu item.
 */
export interface CreateSwMenuItemInput {
  groupId: number
  ItemLabel: string
  ItemIcon: string
  ItemHref?: string
  ItemBadge?: string
  ItemOrder?: number
}

/**
 * Input for updating a menu item (all fields optional).
 */
export interface UpdateSwMenuItemInput {
  groupId?: number
  ItemLabel?: string
  ItemIcon?: string
  ItemHref?: string
  ItemBadge?: string
  ItemOrder?: number
}

/**
 * Input for creating a new menu sub-item.
 */
export interface CreateSwMenuItemSubInput {
  ItemID: number
  Sublabel: string
  Subicon: string
  Subhref?: string
  Subbadge?: string
  SubOrder?: number
}

/**
 * Input for updating a menu sub-item (all fields optional).
 */
export interface UpdateSwMenuItemSubInput {
  ItemID?: number
  Sublabel?: string
  Subicon?: string
  Subhref?: string
  Subbadge?: string
  SubOrder?: number
}

/**
 * Input for creating a new menu group.
 */
export interface CreateSwMenuGroupInput {
  GroupName: string
  GroupOrder?: number
  GroupHref?: string
}


