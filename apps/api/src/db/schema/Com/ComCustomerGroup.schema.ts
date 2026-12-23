import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const comCustomerGroup = sqliteTable('Com_CustomerGroup', {
  idGroup: integer('IDGroup').primaryKey({ autoIncrement: true }),
  groupName: text('GroupName').notNull().unique(),
})

export type ComCustomerGroup = typeof comCustomerGroup.$inferSelect
