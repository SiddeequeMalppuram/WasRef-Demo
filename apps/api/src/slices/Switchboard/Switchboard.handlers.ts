
//#region src\slices\Switchboard\Switchboard.handlers.ts
/**
 * This file handles all database interactions related to switchboard/menu management, including:
 * - Building hierarchical menu tree from flat database records
 * - Retrieving menu groups, items, and sub-items
 * - Creating new menu groups, items, and sub-items
 * - Updating existing menu items and sub-items
 * - Deleting menu items and sub-items
 * - Reordering menu items and sub-items
 */
//#endregion


import { eq, asc } from 'drizzle-orm'
import { db } from '../../db/dbcontext.js'
import { SwMenuItems, SwMenuItemsSub, SwMenuGroup } from '../../db/schema/Switchboard.schema.js'
import type {
  SwMenuGroupDTO,
  SwMenuGroupTreeDTO,
  SwMenuItemDTO,
  SwMenuItemSubDTO,
  CreateSwMenuItemInput,
  UpdateSwMenuItemInput,
  CreateSwMenuItemSubInput,
  UpdateSwMenuItemSubInput,
  CreateSwMenuGroupInput,
} from './Switchboard.types.js'

// Helper Functions

/**
 * Builds the hierarchical menu tree from flat database records.
 * @param groupId - Optional group ID to filter groups by
 */
export async function buildTree(groupId?: number): Promise<SwMenuGroupTreeDTO[]> {
  // Fetch groups ordered by GroupOrder, optionally filtered by groupId
  const groups = groupId !== undefined
    ? await db.select().from(SwMenuGroup)
        .where(eq(SwMenuGroup.IDGroup, groupId))
        .orderBy(asc(SwMenuGroup.GroupOrder))
    : await db.select().from(SwMenuGroup)
        .orderBy(asc(SwMenuGroup.GroupOrder))

  // Fetch all items ordered by groupId and ItemOrder
  const items = await db
    .select()
    .from(SwMenuItems)
    .orderBy(asc(SwMenuItems.groupId), asc(SwMenuItems.ItemOrder))

  // Fetch all sub-items ordered by IDItem and sortOrder
  const subItems = await db
    .select()
    .from(SwMenuItemsSub)
    .orderBy(asc(SwMenuItemsSub.ItemID), asc(SwMenuItemsSub.SubOrder))

  // Build tree: for each group, find its top-level items and their sub-items
  return groups.map((g) => {
    const groupItems = items.filter((i) => i.groupId === g.IDGroup)
    return {
      IDGroup:     g.IDGroup,
      GroupName:   g.GroupName,
      GroupOrder:  g.GroupOrder,
      GroupHref:   g.GroupHref ?? null,
      items: groupItems.map((item) => toItemDTO(item, subItems)),
    }
  })
}

/**
 * Converts a database item to a DTO with sub-items.
 */
function toItemDTO(
  item: typeof SwMenuItems.$inferSelect,
  allSubItems: (typeof SwMenuItemsSub.$inferSelect)[]
): SwMenuItemDTO {
  return {
    IDItem:     item.IDItem,
    groupId:    item.groupId,
    ItemLabel:   item.ItemLabel,
    ItemIcon:    item.ItemIcon,
    ItemHref:    item.ItemHref ?? null,
    ItemBadge:   item.ItemBadge ?? null,
    ItemOrder:   item.ItemOrder,
    subItems:  allSubItems
                  .filter((s) => s.ItemID === item.IDItem)
                  .map((s) => toSubItemDTO(s)),
  }
}

/**
 * Converts a database sub-item to a DTO.
 */
function toSubItemDTO(
  subItem: typeof SwMenuItemsSub.$inferSelect
): SwMenuItemSubDTO {
  return {
    IDSub:     subItem.IDSub,
    ItemID:    subItem.ItemID,
    Sublabel:   subItem.Sublabel,
    Subicon:    subItem.Subicon,
    Subhref:   subItem.Subhref ?? null,
    Subbadge:  subItem.Subbadge ?? null,
    SubOrder:   subItem.SubOrder,
  }
}

// Queries

/**
 * Get the complete menu tree, optionally filtered by group.
 * @param groupId - Optional group ID to filter groups by
 */
export async function getSwMenuTree(groupId?: number): Promise<SwMenuGroupTreeDTO[]> {
  return buildTree(groupId)
}

/**
 * Get all menu groups.
 */
export async function getSwMenuGroups(): Promise<SwMenuGroupDTO[]> {
  const groups = await db
    .select()
    .from(SwMenuGroup)
    .orderBy(asc(SwMenuGroup.GroupOrder))
  
  // Return groups with frontend-friendly property names
  return groups.map((group) => ({
    IDGroup: group.IDGroup,
    GroupName: group.GroupName,
    GroupOrder: group.GroupOrder,
    GroupHref: group.GroupHref ?? null,
  }))
}

/**
 * Get a single menu group by ID.
 */
export async function getGroupById(id: number): Promise<SwMenuGroupDTO | null> {
  const [group] = await db.select().from(SwMenuGroup).where(eq(SwMenuGroup.IDGroup, id))
  if (!group) return null

  return {
    IDGroup: group.IDGroup,
    GroupName: group.GroupName,
    GroupOrder: group.GroupOrder,
    GroupHref: group.GroupHref ?? null,
  }
}

/**
 * Get a single menu item by ID.
 */
export async function getItemById(id: number): Promise<SwMenuItemDTO | null> {
  const [item] = await db.select().from(SwMenuItems).where(eq(SwMenuItems.IDItem, id))
  if (!item) return null

  const subItems = await db.select().from(SwMenuItemsSub)
  return toItemDTO(item, subItems)
}

/**
 * Get all menu items (flat list).
 */
export async function getSwMenuItems(): Promise<SwMenuItemDTO[]> {
  const items = await db
    .select()
    .from(SwMenuItems)
    .orderBy(asc(SwMenuItems.groupId), asc(SwMenuItems.ItemOrder))

  const subItems = await db.select().from(SwMenuItemsSub)
  return items.map((item) => toItemDTO(item, subItems))
}

/**
 * Get all sub-items for a specific menu item.
 */
export async function getSubItemsByItemId(itemId: number): Promise<SwMenuItemSubDTO[]> {
  const subItems = await db
    .select()
    .from(SwMenuItemsSub)
    .where(eq(SwMenuItemsSub.ItemID, itemId))
    .orderBy(asc(SwMenuItemsSub.SubOrder))

  return subItems.map((s) => toSubItemDTO(s))
}

/**
 * Get a single sub-item by ID.
 */
export async function getSubItemById(id: number): Promise<SwMenuItemSubDTO | null> {
  const [subItem] = await db.select().from(SwMenuItemsSub).where(eq(SwMenuItemsSub.IDSub, id))
  if (!subItem) return null

  return toSubItemDTO(subItem)
}

// Commands

/**
 * Create a new menu item.
 */
export async function createItem(input: CreateSwMenuItemInput): Promise<SwMenuItemDTO> {
  const [created] = await db.insert(SwMenuItems).values({
    groupId:   input.groupId,
    ItemLabel: input.ItemLabel,
    ItemIcon:  input.ItemIcon,
    ItemHref:  input.ItemHref ?? null,
    ItemBadge: input.ItemBadge ?? null,
    ItemOrder: input.ItemOrder ?? 0,
  }).returning()

  const subItems = await db.select().from(SwMenuItemsSub)
  return toItemDTO(created, subItems)
}

/**
 * Update an existing menu item (partial update).
 */
export async function updateItem(
  id: number,
  input: UpdateSwMenuItemInput
): Promise<SwMenuItemDTO | null> {
  const [updated] = await db
    .update(SwMenuItems)
    .set({
      ...(input.groupId !== undefined && { groupId: input.groupId }),
      ...(input.ItemLabel !== undefined && { ItemLabel: input.ItemLabel }),
      ...(input.ItemIcon !== undefined && { ItemIcon: input.ItemIcon }),
      ...(input.ItemHref !== undefined && { ItemHref: input.ItemHref }),
      ...(input.ItemBadge !== undefined && { ItemBadge: input.ItemBadge }),
      ...(input.ItemOrder !== undefined && { ItemOrder: input.ItemOrder }),
    })
    .where(eq(SwMenuItems.IDItem, id))
    .returning()

  if (!updated) return null

  const subItems = await db.select().from(SwMenuItemsSub)
  return toItemDTO(updated, subItems)
}

/**
 * Delete a menu item.
 */
export async function deleteItem(id: number): Promise<boolean> {
  const [deleted] = await db
    .delete(SwMenuItems)
    .where(eq(SwMenuItems.IDItem, id))
    .returning()

  return !!deleted
}

/**
 * Create a new menu sub-item.
 */
export async function createSubItem(input: CreateSwMenuItemSubInput): Promise<SwMenuItemSubDTO> {
  const [created] = await db.insert(SwMenuItemsSub).values({
    ItemID:    input.ItemID,
    Sublabel:   input.Sublabel,
    Subicon:    input.Subicon,
    Subhref:   input.Subhref ?? null,
    Subbadge:  input.Subbadge ?? null,
    SubOrder:   input.SubOrder ?? 0,
  }).returning()

  return toSubItemDTO(created)
}

/**
 * Update an existing menu sub-item (partial update).
 */
export async function updateSubItem(
  id: number,
  input: UpdateSwMenuItemSubInput
): Promise<SwMenuItemSubDTO | null> {
  const [updated] = await db
    .update(SwMenuItemsSub)
    .set({
      ...(input.ItemID !== undefined && { ItemID: input.ItemID }),
      ...(input.Sublabel !== undefined && { Sublabel: input.Sublabel }),
      ...(input.Subicon !== undefined && { Subicon: input.Subicon }),
      ...(input.Subhref !== undefined && { Subhref: input.Subhref }),
      ...(input.Subbadge !== undefined && { Subbadge: input.Subbadge }),
      ...(input.SubOrder !== undefined && { SubOrder: input.SubOrder }),
    })
    .where(eq(SwMenuItemsSub.IDSub, id))
    .returning()

  if (!updated) return null

  return toSubItemDTO(updated)
}

/**
 * Delete a menu sub-item.
 */
export async function deleteSubItem(id: number): Promise<boolean> {
  const [deleted] = await db
    .delete(SwMenuItemsSub)
    .where(eq(SwMenuItemsSub.IDSub, id))
    .returning()

  return !!deleted
}

/**
 * Create a new menu group.
 */
export async function createGroup(input: CreateSwMenuGroupInput): Promise<SwMenuGroupDTO> {
  const [created] = await db
    .insert(SwMenuGroup)
    .values({
      GroupName:   input.GroupName,
      GroupOrder: input.GroupOrder ?? 0,
      GroupHref: input.GroupHref ?? null,
    })
    .returning()

  return {
    IDGroup: created.IDGroup,
    GroupName: created.GroupName,
    GroupOrder: created.GroupOrder,
    GroupHref: created.GroupHref ?? null,
  }
}

/**
 * Update an existing menu group.
 */
export async function updateGroup(
  id: number,
  input: { GroupName?: string; GroupOrder?: number; GroupHref?: string | null }
): Promise<SwMenuGroupDTO | null> {
  const [updated] = await db
    .update(SwMenuGroup)
    .set({
      ...(input.GroupName !== undefined && { GroupName: input.GroupName }),
      ...(input.GroupOrder !== undefined && { GroupOrder: input.GroupOrder }),
      ...(input.GroupHref !== undefined && { GroupHref: input.GroupHref }),
    })
    .where(eq(SwMenuGroup.IDGroup, id))
    .returning()

  if (!updated) return null
  return {
    IDGroup: updated.IDGroup,
    GroupName: updated.GroupName,
    GroupOrder: updated.GroupOrder,
    GroupHref: updated.GroupHref ?? null,
  }
}

/**
 * Batch update sortOrder for multiple items.
 * Uses a transaction to ensure all updates are atomic.
 */
export async function reorderItems(
  updates: Array<{ id: number; ItemOrder: number }>
): Promise<void> {
  // Use a transaction to update all items atomically
  await db.transaction(async (tx) => {
    for (const update of updates) {
      await tx
        .update(SwMenuItems)
        .set({ ItemOrder: update.ItemOrder })
        .where(eq(SwMenuItems.IDItem, update.id))
    }
  })
}

/**
 * Batch update sortOrder for multiple sub-items.
 * Uses a transaction to ensure all updates are atomic.
 */
export async function reorderSubItems(
  updates: Array<{ id: number; SubOrder: number }>
): Promise<void> {
  // Use a transaction to update all sub-items atomically
  await db.transaction(async (tx) => {
    for (const update of updates) {
      await tx
        .update(SwMenuItemsSub)
        .set({ SubOrder: update.SubOrder })
        .where(eq(SwMenuItemsSub.IDSub, update.id))
    }
  })
}
