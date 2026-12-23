//#region web/src/features/Com/Customer/Tab/TabCustomerCalls/TabCustomerCalls.api.ts
/**
 * TabCustomerCalls.api — thin wrapper over the project-local `CallLog`
 * Capacitor plugin (apps/web/android/…/CallLogPlugin.java).
 *
 * The plugin only exists on Android; on the web build (and on iOS, which has no
 * call-history API at all) `getDeviceCallLog()` resolves with
 * `{ available: false }` so the sheet can explain itself instead of throwing.
 *
 * Hierarchy:
 *   Types
 *     ├─ DeviceCallDirection → INCOMING | OUTGOING | MISSED | …
 *     ├─ DeviceCall          → one row of the device history
 *     └─ DeviceCallLogResult → { available, calls, notice }
 *   API
 *     ├─ isCallLogSupported()
 *     ├─ describeCallLogError()
 *     └─ getDeviceCallLog()
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { Capacitor, registerPlugin } from '@capacitor/core'

// -------------------------------------------------------------------------------
// -- Types ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

/** CallLog.Calls types normalised by the native plugin. */
export type DeviceCallDirection =
  | 'INCOMING'
  | 'OUTGOING'
  | 'MISSED'
  | 'VOICEMAIL'
  | 'REJECTED'
  | 'BLOCKED'
  | 'OTHER'

/** One row of the Android call history. */
export interface DeviceCall {
  /** CallLog `_ID` — strictly increasing, usable as an incremental cursor. */
  id: number
  /** Dialled / received number ('' when the device hid it). */
  number: string
  /**
   * Cached contact name. WasRef pushes Google `familyName = '#' + IDCustomer`,
   * so this often reads `#3406, Muhammed Su…` — the cheapest customer match.
   */
  name: string
  type: DeviceCallDirection
  /** Raw CallLog.Calls type code (kept for logging older rows). */
  typeCode: number
  /** Epoch milliseconds. */
  date: number
  /** Seconds (0 for missed / rejected). */
  duration: number
}

export interface DeviceCallLogResult {
  /** False when the platform has no call history at all (web, iOS). */
  available: boolean
  calls: DeviceCall[]
  /** Human-readable reason for an empty list (denied permission, unsupported). */
  notice: string | null
}

/** Shape of the native plugin (only `getCallLog` is exposed). */
interface CallLogPlugin {
  getCallLog(options?: { limit?: number; sinceId?: number }): Promise<{ calls: DeviceCall[] }>
}

// -------------------------------------------------------------------------------
// -- Constants ------------------------------------------------------------------
// -------------------------------------------------------------------------------

/** How many history rows one open of the sheet reads. */
export const CALL_LOG_PAGE_SIZE = 300

const CallLog = registerPlugin<CallLogPlugin>('CallLog')

// -------------------------------------------------------------------------------
// -- Platform helpers -----------------------------------------------------------
// -------------------------------------------------------------------------------

/** True only where the plugin exists: the Capacitor Android shell. */
export function isCallLogSupported(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'
}

/**
 * Turn a plugin rejection into something a shop user can act on. The native
 * side rejects with code `denied` when the runtime permission is refused.
 */
export function describeCallLogError(error: unknown): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : ''
  if (/denied|permission/i.test(raw)) {
    return 'Call history access was denied. Allow Phone permission for WasRef in Android Settings → Apps → WasRef → Permissions.'
  }
  return raw || 'The call history could not be read.'
}

/** Coerce one plugin row; malformed rows are dropped rather than rendered. */
export function normalizeDeviceCall(raw: Partial<DeviceCall> | null | undefined): DeviceCall | null {
  if (!raw) return null
  const id = Number(raw.id)
  if (!Number.isFinite(id) || id <= 0) return null
  const date = Number(raw.date)
  return {
    id,
    number: typeof raw.number === 'string' ? raw.number : '',
    name: typeof raw.name === 'string' ? raw.name : '',
    type: (raw.type ?? 'OTHER') as DeviceCallDirection,
    typeCode: Number(raw.typeCode) || 0,
    date: Number.isFinite(date) ? date : 0,
    duration: Math.max(0, Number(raw.duration) || 0),
  }
}

// -------------------------------------------------------------------------------
// -- API ------------------------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Read the device call history (newest first).
 *
 * @param limit   how many rows to read (default `CALL_LOG_PAGE_SIZE`)
 * @param sinceId only rows with `_ID > sinceId` — the incremental cursor
 */
export async function getDeviceCallLog(
  options: { limit?: number; sinceId?: number } = {},
): Promise<DeviceCallLogResult> {
  if (!isCallLogSupported()) {
    return {
      available: false,
      calls: [],
      notice: 'Call history is only available in the Android app.',
    }
  }

  try {
    const result = await CallLog.getCallLog({
      limit: options.limit ?? CALL_LOG_PAGE_SIZE,
      sinceId: options.sinceId ?? 0,
    })
    const rows = Array.isArray(result?.calls) ? result.calls : []
    return {
      available: true,
      calls: rows
        .map((row) => normalizeDeviceCall(row))
        .filter((row): row is DeviceCall => row !== null),
      notice: null,
    }
  } catch (error) {
    return { available: true, calls: [], notice: describeCallLogError(error) }
  }
}
