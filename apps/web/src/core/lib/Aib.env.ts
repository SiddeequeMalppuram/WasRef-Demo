/**
 * Runtime environment helpers.
 *
 * - API_BASE_URL: absolute API origin for native builds (Capacitor). When
 *   empty (web/Cloudflare Pages), API paths stay relative and go through the
 *   Pages Function proxy at functions/api/[[path]].ts.
 * - isNativePlatform: true when running inside the Capacitor native shell (Android / iOS).
 * - apiUrl: resolves an API path against API_BASE_URL.
 */

import { Capacitor } from '@capacitor/core'

const rawApiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ?? ''

export const API_BASE_URL = rawApiBase.replace(/\/+$/, '')

export function isNativePlatform(): boolean {
  return Capacitor.isNativePlatform()
}

export function apiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`
  return API_BASE_URL ? `${API_BASE_URL}${normalized}` : normalized
}
