//#region src/utils/loadEnvFile.ts
/**
 * Loads `apps/.env` into `process.env` for the Node dev runtime.
 *
 * Why this module exists: `utils/env.ts` resolves configuration from Worker
 * bindings first and falls back to `process.env`. Cloudflare supplies bindings
 * via `c.env` / `.dev.vars`, but plain `tsx` does not read any dotenv file, so
 * without this the API would only ever see variables exported by the shell.
 *
 * It is a side-effect module on purpose: `apps/api/src/index.ts` imports it
 * *first*, so the values exist before `dbcontext.ts` (TURSO_URL) or `jwt.ts`
 * (JWT_SECRET) read `process.env` at module load.
 *
 * Rules:
 * - Missing file is fine (production/Worker never has one) — silently skipped.
 * - Variables already present in the real environment win over the file.
 */
//#endregion

import { existsSync } from 'node:fs'
import { loadEnvFile } from 'node:process'
import { fileURLToPath } from 'node:url'

// apps/api/src/utils/ → apps/.env
const envPath = fileURLToPath(new URL('../../../.env', import.meta.url))

if (existsSync(envPath)) {
  try {
    loadEnvFile(envPath)
    console.log(`\u2705 Loaded environment from ${envPath}`)
  } catch (error) {
    console.warn(`\u26A0\uFE0F Could not load ${envPath}:`, error)
  }
}
