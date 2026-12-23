//#region src/telemetry/loki-writer.ts
/**
 * Lightweight Loki log pusher.
 * Pushes structured JSON logs to the local Loki instance via HTTP push API.
 * No external dependencies — uses the runtime's built-in fetch.
 * Graceful: silently ignores push failures so the API never crashes if Loki is down.
 *
 * Log line format: JSON string with { message, stack, timestamp, method, route, status, duration, source }
 * Labels: app, source (server|client), method, route, status
 *
 * Used by:
 *   - app.onError → server errors (source=server)
 *   - /api/client-errors → client errors (source=client)
 */
//#endregion

const LOKI_URL = 'http://localhost:3100/loki/api/v1/push'

export interface LokiLogEntry {
  source: 'server' | 'client'
  method: string
  route: string
  status: number
  message: string
  stack?: string
  duration?: number
  [key: string]: unknown
}

/**
 * Push a single log entry to Loki.
 * Non-blocking, non-throwing. Fire-and-forget with error capture.
 */
export function pushToLoki(entry: LokiLogEntry): void {
  const tsNanos = String(Date.now()) + '000000'
  const line = JSON.stringify({
    message: entry.message,
    stack: entry.stack,
    timestamp: new Date().toISOString(),
    method: entry.method,
    route: entry.route,
    status: entry.status,
    duration: entry.duration,
    source: entry.source,
  })
  const body = {
    streams: [
      {
        stream: {
          app: 'wasref-ionic-api',
          source: entry.source,
          method: entry.method,
          route: entry.route,
          status: String(entry.status),
        },
        values: [[tsNanos, line]],
      },
    ],
  }
  // Fire-and-forget. Never throw.
  fetch(LOKI_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => {
    // Silently ignore — Loki may be down, don't crash the API
  })
}
