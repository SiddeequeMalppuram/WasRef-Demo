//#region apps/drizzle.config.ts
/**
 * This file provides the Drizzle configuration for the application.
 * It specifies the schema location, database dialect, and credentials for connecting to the database.
 * The configuration is exported as a default export and satisfies the Drizzle Config type.
 * Make sure to set the TURSO_URL environment variable if you want 
 * to connect to a different database, otherwise it will default to a local SQLite database.
 * You can also use environment variables to store sensitive information
 * such as database credentials, and access them in this configuration file.
 * 
 */
//#endregion

/// <reference types="node" />
import type { Config } from 'drizzle-kit'

export default {
  schema: './api/src/db/schema',
  dialect: 'sqlite',
  dbCredentials: {
    url: process.env.TURSO_URL ?? 'file:api/data/local.db',
  },
} satisfies Config
