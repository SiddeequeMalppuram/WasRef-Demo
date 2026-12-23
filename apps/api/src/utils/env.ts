//#region src/utils/env.ts
/**
 * Runtime environment helper — reads a secret or variable from either runtime.
 * - Cloudflare Worker: values arrive on `c.env` (vars + `wrangler secret`)
 * - Node dev: values arrive on `process.env` (apps/.env)
 *
 * Hierarchy:
 *   readEnv      → Worker binding first, process.env fallback
 *   requireEnv   → same, but throws a named error when missing
 */
//#endregion

import type { Context } from 'hono'

/**
 * Read an environment value in both runtimes (Worker binding first).
 */
export function readEnv(c: Context, key: string): string {
  const fromBindings = (c.env as Record<string, unknown> | undefined)?.[key]
  const value = fromBindings ?? process.env[key]
  return value === undefined || value === null ? '' : String(value).trim()
}

/**
 * Read an environment value and throw when it is empty.
 * The thrown message names the key and where it lives, so the admin knows
 * exactly what to configure (the message is shown in the app UI).
 */
export function requireEnv(c: Context, key: string): string {
  const value = readEnv(c, key)
  if (!value) {
    throw new Error(
      `${key} is not configured — add it to apps/.env (local), .dev.vars (wrangler dev) ` +
        `or as a Worker secret. See docs/Google-Contacts-Import.md`,
    )
  }
  return value
}
