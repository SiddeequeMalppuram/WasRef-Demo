//#region src/telemetry/tracing.ts
/**
 * Minimal OpenTelemetry tracing for Node.js dev runtime.
 * Uses a custom span processor + HTTP export to otel-collector.
 * Avoids OTel SDK ESM/CJS compatibility issues with Node 24 + tsx + pnpm.
 */
//#endregion

import type { Span, Context, TracerProvider, Tracer } from '@opentelemetry/api'

const SERVICE_NAME = process.env.OTEL_SERVICE_NAME ?? 'wasref-ionic-api'
const OTLP_ENDPOINT = process.env.OTEL_EXPORTER_OTLP_ENDPOINT ?? 'http://localhost:4318'
const TRACES_URL = `${OTLP_ENDPOINT}/v1/traces`

const resourceAttrs = [
  { key: 'service.name', value: { stringValue: SERVICE_NAME } },
]

class MinimalTracerProvider implements TracerProvider {
  private spans: SpanRecord[] = []
  private interval: ReturnType<typeof setInterval> | null = null
  private collectorDown = false

  getTracer(_name: string, _version?: string): Tracer {
    const self = this
    return {
      startSpan(name: string, options?: any, _context?: Context): Span {
        const startHr = process.hrtime.bigint()
        return new MinimalSpan(name, options, startHr, (s) => self.spans.push(s))
      },
      startActiveSpan: undefined as any,
    }
  }

  start() {
    this.interval = setInterval(() => this.flush(), 10000)
    // Register globally so middleware can use trace.getTracer()
    // Note: skipping registration to avoid API conflicts; middleware gets tracer from this provider directly
  }

  shutdown() {
    if (this.interval) clearInterval(this.interval)
    return this.flush()
  }

  private async flush() {
    if (this.spans.length === 0) return
    const spans = this.spans.splice(0)
    const body = {
      resourceSpans: [{
        resource: { attributes: resourceAttrs },
        scopeSpans: [{
          scope: { name: 'wasref-ionic-api', version: '1.0.0' },
          spans: spans.map(s => ({
            traceId: s.traceId,
            spanId: s.spanId,
            ...(s.parentSpanId ? { parentSpanId: s.parentSpanId } : {}),
            name: s.name,
            kind: 2,
            startTimeUnixNano: s.startTimeNs.toString(),
            endTimeUnixNano: s.endTimeNs.toString(),
            status: s.error ? { code: 2, message: s.error } : { code: 1 },
            attributes: s.attributes.map(([k, v]) => ({
              key: k, value: { stringValue: String(v) },
            })),
          })),
        }],
      }],
    }
    try {
      const res = await fetch(TRACES_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        console.error(`[tracing] collector returned ${res.status}: ${await res.text().catch(() => '')}`)
      }
    } catch (err) {
      if (!this.collectorDown) {
        this.collectorDown = true
        console.warn(`[tracing] collector unreachable at ${TRACES_URL} — tracing disabled (${err})`)
      }
    }
  }
}

interface SpanRecord {
  traceId: string
  spanId: string
  parentSpanId?: string
  name: string
  startTimeNs: bigint
  endTimeNs: bigint
  attributes: [string, string][]
  error?: string
}

// ── MinimalSpan ─────────────────────────────────────────────────────────────

class MinimalSpan {
  readonly traceId: string
  readonly spanId: string
  readonly parentSpanId?: string
  readonly name: string
  readonly startTimeNs: bigint
  attributes: [string, string][] = []
  error?: string
  private endTimeNsVal: bigint = 0n
  private ended = false
  private onEnd: (record: SpanRecord) => void

  constructor(
    name: string,
    options: any,
    startHr: bigint,
    onEnd: (record: SpanRecord) => void,
  ) {
    this.name = name
    this.startTimeNs = BigInt(Date.now()) * 1_000_000n
    this.traceId = options?.links?.[0]?.context?.traceId ?? randomHex(32)
    this.spanId = randomHex(16)
    this.parentSpanId = options?.links?.[0]?.context?.spanId
    this.onEnd = onEnd
    if (options?.attributes) {
      for (const k of Object.keys(options.attributes)) {
        this.attributes.push([k, String(options.attributes[k])])
      }
    }
  }

  setAttribute(key: string, value: any) {
    this.attributes.push([key, String(value)])
  }

  setStatus(status: { code: number; message?: string }) {
    if (status.code === 2) this.error = status.message ?? 'ERROR'
  }

  end() {
    if (this.ended) return
    this.ended = true
    this.endTimeNsVal = BigInt(Date.now()) * 1_000_000n
    this.onEnd({
      traceId: this.traceId,
      spanId: this.spanId,
      parentSpanId: this.parentSpanId,
      name: this.name,
      startTimeNs: this.startTimeNs,
      endTimeNs: this.endTimeNsVal,
      attributes: this.attributes,
      error: this.error,
    })
  }

  get endTimeNs() { return this.endTimeNsVal }
  spanContext = () => ({ traceId: this.traceId, spanId: this.spanId, traceFlags: 1 })
  isRecording = () => true
  addEvent() { return this }
  recordException(_e: any) { this.error = String(_e) }
  updateName(name: string) { Object.assign(this, { name }); return this }
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function randomHex(len: number): string {
  return Array.from({ length: len }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join('')
}

// ── Init ────────────────────────────────────────────────────────────────────

export const traceProvider = new MinimalTracerProvider()
traceProvider.start()

console.log(`🔭 Tracing → ${TRACES_URL} (service: ${SERVICE_NAME})`)

export function getTracer(): Tracer {
  return traceProvider.getTracer('wasref-ionic-api')
}
