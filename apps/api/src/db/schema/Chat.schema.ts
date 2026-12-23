//#region src/db/schema/Chat.schema.ts
/**
 * This file defines the database schema for WR-Chat (staff-only messaging):
 * - Chat_Conversation: 1:1 or group conversation
 * - Chat_Participant: membership + last read message id
 * - Chat_Message: messages sent by Auth_User staff
 */
//#endregion

import { sql } from 'drizzle-orm'
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const chatConversation = sqliteTable('Chat_Conversation', {
  idConversation: integer('IDConversation').primaryKey({ autoIncrement: true }),
  chatName: text('ChatName'),
  isGroup: integer('IsGroup').notNull().default(0),
  createdBy: integer('CreatedBy').notNull(),
  createdAt: integer('CreatedAt').default(sql`(strftime('%s', 'now'))`),
  updatedAt: integer('UpdatedAt').default(sql`(strftime('%s', 'now'))`),
})

export const chatParticipant = sqliteTable('Chat_Participant', {
  idParticipant: integer('IDParticipant').primaryKey({ autoIncrement: true }),
  idConversation: integer('IDConversation').notNull(),
  idUser: integer('IDUser').notNull(),
  lastReadIdMessage: integer('LastReadIDMessage').notNull().default(0),
  joinedAt: integer('JoinedAt').default(sql`(strftime('%s', 'now'))`),
})

export const chatMessage = sqliteTable('Chat_Message', {
  idMessage: integer('IDMessage').primaryKey({ autoIncrement: true }),
  idConversation: integer('IDConversation').notNull(),
  idUser: integer('IDUser').notNull(),
  message: text('Message').notNull(),
  createdAt: integer('CreatedAt').default(sql`(strftime('%s', 'now'))`),
})

export type ChatConversationRow = typeof chatConversation.$inferSelect
export type ChatMessageRow = typeof chatMessage.$inferSelect

export const chatCall = sqliteTable('Chat_Call', {
  idCall: integer('IDCall').primaryKey({ autoIncrement: true }),
  idConversation: integer('IDConversation').notNull(),
  idCaller: integer('IDCaller').notNull(),
  idCallee: integer('IDCallee').notNull(),
  status: text('Status').notNull().default('ringing'),
  offerSDP: text('OfferSDP'),
  answerSDP: text('AnswerSDP'),
  createdAt: integer('CreatedAt').default(sql`(strftime('%s', 'now'))`),
  answeredAt: integer('AnsweredAt'),
  endedAt: integer('EndedAt'),
})

export const chatCallIce = sqliteTable('Chat_CallIce', {
  idIce: integer('IDIce').primaryKey({ autoIncrement: true }),
  idCall: integer('IDCall').notNull(),
  idUser: integer('IDUser').notNull(),
  candidate: text('Candidate').notNull(),
  createdAt: integer('CreatedAt').default(sql`(strftime('%s', 'now'))`),
})
