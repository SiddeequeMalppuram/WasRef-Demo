//#region features/Opencode/Opencode.api.ts
const API_BASE = '/api/opencode'

import { fetchAPI } from '@/core/lib/Aib.api'
import type {
  OpencodeSessionDTO,
  OpencodeMessageDTO,
  OpencodeStats,
} from './Opencode.types'

export async function getOpencodeSessions(
  page: number = 1,
  pageSize: number = 50
): Promise<{ sessions: OpencodeSessionDTO[]; total: number }> {
  return fetchAPI(`/sessions?page=${page}&pageSize=${pageSize}`, { base: API_BASE })
}

export async function getOpencodeSession(id: string): Promise<OpencodeSessionDTO> {
  return fetchAPI(`/sessions/${id}`, { base: API_BASE })
}

export async function getOpencodeSessionMessages(id: string): Promise<OpencodeMessageDTO[]> {
  return fetchAPI(`/sessions/${id}/messages`, { base: API_BASE })
}

export async function getOpencodeStats(): Promise<OpencodeStats> {
  return fetchAPI('/stats', { base: API_BASE })
}

export async function deleteOpencodeSession(id: string): Promise<void> {
  return fetchAPI(`/sessions/${id}`, { base: API_BASE, method: 'DELETE' })
}

export async function deleteOpencodeSessions(ids: string[]): Promise<{ deleted: number }> {
  return fetchAPI('/bulk-delete-sessions', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify({ ids }),
  })
}
//#endregion
