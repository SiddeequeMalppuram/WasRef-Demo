//#region src/telemetry/error-log.ts
/**
 * Persistent error log that captures the last N HTTP errors with full details.
 * Stored in a JSON file to survive server restarts.
 * Exposed via /api/errors endpoint and Prometheus metrics for Grafana visualization.
 */
//#endregion

import { readFileSync, writeFileSync, existsSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

interface ErrorEntry {
  timestamp: string
  method: string
  route: string
  status: number
  duration: number
  message: string
  stack?: string
}

const MAX_ERRORS = 100
const __filename = fileURLToPath(import.meta.url)
const ERROR_LOG_PATH = resolve(dirname(__filename), '..', '..', 'data', 'error-log.json')

let errorLog: ErrorEntry[] = []
let errorCounter = 0

// Load existing errors from file on startup
function loadErrors(): void {
  try {
    if (existsSync(ERROR_LOG_PATH)) {
      const data = JSON.parse(readFileSync(ERROR_LOG_PATH, 'utf-8'))
      errorLog = data.log || []
      errorCounter = data.counter || 0
    }
  } catch {
    // Start fresh if file is corrupted
    errorLog = []
    errorCounter = 0
  }
}

function saveErrors(): void {
  try {
    writeFileSync(ERROR_LOG_PATH, JSON.stringify({ log: errorLog, counter: errorCounter }, null, 2), 'utf-8')
  } catch {
    // Silently ignore write failures
  }
}

// Initialize on module load
loadErrors()

export function logError(entry: Omit<ErrorEntry, 'timestamp'>): void {
  errorCounter++
  errorLog.unshift({
    ...entry,
    timestamp: new Date().toISOString(),
  })
  if (errorLog.length > MAX_ERRORS) {
    errorLog.pop()
  }
  saveErrors()
}

export function getErrors(): ErrorEntry[] {
  return errorLog
}

export function clearErrors(): void {
  errorLog.length = 0
  errorCounter = 0
  saveErrors()
}

export function formatErrorMetrics(): string {
  const lines: string[] = []
  lines.push('# HELP wasref_http_error_details Recent HTTP errors with details')
  lines.push('# TYPE wasref_http_error_details gauge')
  for (let i = 0; i < errorLog.length; i++) {
    const e = errorLog[i]
    const safeMessage = e.message.replace(/"/g, '\\"').replace(/\n/g, ' ').slice(0, 200)
    const ts = Math.floor(new Date(e.timestamp).getTime() / 1000)
    // Unique id label ensures Prometheus keeps every error entry
    lines.push(
      `wasref_http_error_details{id="${errorCounter - i}",method="${e.method}",route="${e.route}",status="${e.status}",message="${safeMessage}"} ${ts}`
    )
  }
  return lines.join('\n') + '\n'
}
