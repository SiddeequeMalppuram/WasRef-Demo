//#region src/core/db/schema.ts
/**
 * This file defines the database schemas for switchboard/menu tables, including:
 * - SwMenuGroup: Menu groups table
 * - SwMenuItems: Menu items table with foreign key to SwMenuGroup
 * - SwMenuItemsSub: Menu sub-items table with foreign key to SwMenuItems
 * - Inferred TypeScript types for all tables
 */
//#endregion

import { sql } from 'drizzle-orm'
import {
  integer,
  sqliteTable,
  text,
} from 'drizzle-orm/sqlite-core'

// ── Tables ─────────────────────────────────────────────────────────────────────

export const SwMenuGroup = sqliteTable('sw_menu-group', {
  IDGroup:   integer('IDGroup').primaryKey({ autoIncrement: true }),
  GroupOrder: integer('GroupOrder').notNull().default(0),
  GroupName: text('GroupName').notNull(),
  GroupHref: text('GroupHref'),
})

export const SwMenuItems = sqliteTable('sw_menu-items', {
  IDItem:     integer('IDItem').primaryKey({ autoIncrement: true }),
  groupId:    integer('group_ID')
                    .notNull()
                    .references(() => SwMenuGroup.IDGroup, { onDelete: 'cascade' }),
  ItemOrder:   integer('ItemOrder').notNull().default(0),
  ItemLabel:   text('ItemLabel').notNull(),
  ItemIcon:    text('ItemIcon').notNull(),
  ItemHref:    text('ItemHref'),
  ItemBadge:   text('ItemBadge'),
  createdAt:   text('created_at').default(sql`(datetime('now'))`),
})

export const SwMenuItemsSub = sqliteTable('sw_menu-items-sub', {
  IDSub:       integer('IDSub').primaryKey({ autoIncrement: true }),
  ItemID:       integer('ItemID')
                    .notNull()
                    .references(() => SwMenuItems.IDItem, { onDelete: 'cascade' }),
  SubOrder:      integer('SubOrder').notNull().default(0),
  Sublabel:     text('Sublabel').notNull(),
  Subicon:      text('Subicon').notNull(),
  Subhref:       text('Subhref'),
  Subbadge:      text('Subbadge'),
  createdAt:     text('created_at').default(sql`(datetime('now'))`),
})

// ── Inferred types ─────────────────────────────────────────────────────────────

export type MenuGroup    = typeof SwMenuGroup.$inferSelect
export type NewMenuGroup = typeof SwMenuGroup.$inferInsert

export type MenuItem    = typeof SwMenuItems.$inferSelect
export type NewMenuItem = typeof SwMenuItems.$inferInsert

export type MenuItemSub    = typeof SwMenuItemsSub.$inferSelect
export type NewMenuItemSub = typeof SwMenuItemsSub.$inferInsert
