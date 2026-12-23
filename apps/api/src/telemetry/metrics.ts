//#region src/telemetry/metrics.ts
/**
 * Minimal Prometheus metrics registry.
 * Produces OpenMetrics text format. Zero external dependencies.
 *
 * Usage in handlers:
 *   import { metrics } from '../telemetry/metrics.js'
 *   metrics.workOrdersCreated.inc({ status: 'pending' })
 */
//#endregion

// ── Types ───────────────────────────────────────────────────────────────────

interface LabelMap { [key: string]: string }

// ── Counter ─────────────────────────────────────────────────────────────────

class Counter {
  name: string
  help: string
  private values = new Map<string, number>()

  constructor(name: string, help: string) {
    this.name = name
    this.help = help
  }

  inc(labels?: LabelMap, n = 1) {
    const key = labelsKey(labels)
    this.values.set(key, (this.values.get(key) ?? 0) + n)
  }

  format(): string[] {
    const lines: string[] = []
    if (this.help) lines.push(`# HELP ${this.name} ${this.help}`)
    lines.push(`# TYPE ${this.name} counter`)
    for (const [labelStr, value] of this.values) {
      lines.push(`${this.name}${labelStr} ${value}`)
    }
    return lines
  }
}

// ── Histogram ───────────────────────────────────────────────────────────────

const BUCKETS = [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10]

class Histogram {
  name: string
  help: string
  private buckets = new Map<string, Map<number, number>>()
  private counts = new Map<string, number>()
  private sums = new Map<string, number>()

  constructor(name: string, help: string) {
    this.name = name
    this.help = help
  }

  observe(value: number, labels?: LabelMap) {
    const key = labelsKey(labels)
    if (!this.buckets.has(key)) {
      this.buckets.set(key, new Map<number, number>(BUCKETS.map(b => [b, 0])))
      this.counts.set(key, 0)
      this.sums.set(key, 0)
    }
    const bucket = this.buckets.get(key)!
    for (const b of BUCKETS) {
      if (value <= b) bucket.set(b, (bucket.get(b) ?? 0) + 1)
    }
    this.counts.set(key, (this.counts.get(key) ?? 0) + 1)
    this.sums.set(key, (this.sums.get(key) ?? 0) + value)
  }

  format(): string[] {
    const lines: string[] = []
    if (this.help) lines.push(`# HELP ${this.name} ${this.help}`)
    lines.push(`# TYPE ${this.name} histogram`)
    for (const [labelStr, bucket] of this.buckets) {
      for (const b of BUCKETS) {
        lines.push(`${this.name}_bucket{${mergeLabels(labelStr, 'le', String(b))}} ${bucket.get(b) ?? 0}`)
      }
      lines.push(`${this.name}_bucket{${mergeLabels(labelStr, 'le', '+Inf')}} ${this.counts.get(labelStr) ?? 0}`)
      lines.push(`${this.name}_sum${labelStr} ${this.sums.get(labelStr) ?? 0}`)
      lines.push(`${this.name}_count${labelStr} ${this.counts.get(labelStr) ?? 0}`)
    }
    return lines
  }
}

// ── Registry ────────────────────────────────────────────────────────────────

class MetricsRegistry {
  private items: (Counter | Histogram)[] = []

  register(item: Counter | Histogram) {
    this.items.push(item)
    return item
  }

  format(): string {
    const seen = new Set<string>()
    const lines: string[] = []
    for (const item of this.items) {
      const formatted = item.format()
      for (const line of formatted) {
        if (line.startsWith('# TYPE') && seen.has(line)) continue
        if (line.startsWith('# HELP') && seen.has(line)) continue
        if (line.startsWith('#')) seen.add(line)
        lines.push(line)
      }
    }
    return lines.join('\n') + '\n'
  }
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function labelsKey(labels?: LabelMap): string {
  if (!labels || Object.keys(labels).length === 0) return ''
  const pairs = Object.entries(labels)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}="${String(v).replace(/"/g, '\\"')}"`)
  return `{${pairs.join(',')}}`
}

function mergeLabels(existing: string, extraKey: string, extraVal: string): string {
  const extra = `${extraKey}="${extraVal}"`
  if (!existing || existing === '{}') return extra
  // Strip outer braces, append extra label
  return existing.replace(/^\{/, '').replace(/\}$/, '') + ',' + extra
}

// ── Default metrics ─────────────────────────────────────────────────────────

const registry = new MetricsRegistry()

export const metrics = {
  // API-level
  httpRequestsTotal: registry.register(new Counter(
    'wasref_http_requests_total',
    'Total HTTP requests by method and route',
  )) as Counter,
  httpRequestDuration: registry.register(new Histogram(
    'wasref_http_request_duration_seconds',
    'HTTP request duration in seconds',
  )) as Histogram,
  httpErrorsTotal: registry.register(new Counter(
    'wasref_http_errors_total',
    'Total HTTP errors (5xx) by method and route',
  )) as Counter,

  // Business-level
  workOrdersCreated: registry.register(new Counter(
    'wasref_work_orders_created_total',
    'Total work orders created',
  )) as Counter,
  productsCreated: registry.register(new Counter(
    'wasref_products_created_total',
    'Total products created',
  )) as Counter,
  customersCreated: registry.register(new Counter(
    'wasref_customers_created_total',
    'Total customers created',
  )) as Counter,
  suppliersCreated: registry.register(new Counter(
    'wasref_suppliers_created_total',
    'Total suppliers created',
  )) as Counter,
}

export function formatMetrics(): string {
  return registry.format()
}
