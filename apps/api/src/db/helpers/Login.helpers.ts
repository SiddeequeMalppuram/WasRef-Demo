//#region src/db/helpers/Login.helpers.ts
/**
 * This file provides query helper functions for login-related Com_Resources operations, including:
 * - Getting all resources that can login (Login=1)
 * - Getting a resource by ID, only if Login=1
 * - Getting a resource by name, only if Login=1
 * - Checking if a resource can login
 */
//#endregion

import { db } from '../dbcontext'
import { comResources } from '../schema/Com/ComResources.schema'
import { eq, and } from 'drizzle-orm'

/**
 * Get all resources that can login (Login=1)
 */
export async function getLoginResources() {
  return await db
    .select()
    .from(comResources)
    .where(eq(comResources.login, 1))
}

/**
 * Get a resource by ID, only if Login=1
 */
export async function getLoginResourceById(id: number) {
  const results = await db
    .select()
    .from(comResources)
    .where(and(
      eq(comResources.idResources, id),
      eq(comResources.login, 1)
    ))
  
  return results[0] || null
}

/**
 * Get a resource by name, only if Login=1
 */
export async function getLoginResourceByName(name: string) {
  const results = await db
    .select()
    .from(comResources)
    .where(and(
      eq(comResources.resourceName, name),
      eq(comResources.login, 1)
    ))
  
  return results[0] || null
}

/**
 * Check if a resource can login
 */
export async function canResourceLogin(id: number): Promise<boolean> {
  const results = await db
    .select({ login: comResources.login })
    .from(comResources)
    .where(eq(comResources.idResources, id))
  
  return results[0]?.login === 1
}
