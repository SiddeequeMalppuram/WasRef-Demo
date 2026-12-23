//#region apps/web/src/features/Work/Work.api.ts
/**
 * Consolidated API client for the Work feature.
 * Merged from WorkLookups.api.ts, WorkMain.api.ts, and WorkOrder.api.ts.
 * Covers lookup CRUD, work orders (all + active views), cash, subs, expenses, products, payments.
 */
//#endregion

import { fetchAPI } from '@/core/lib/Aib.api'
import { apiUrl } from '@/core/lib/Aib.env'
import { useAuthStore } from '../Auth'

import type { ChangedSinceResponse } from '@/core/lib/Aib.types'
import type {
  WorkStatusDTO,
  CreateWorkStatusInput,
  UpdateWorkStatusInput,
  WorkStageDTO,
  CreateWorkStageInput,
  UpdateWorkStageInput,
  WorkCategoryDTO,
  CreateWorkCategoryInput,
  UpdateWorkCategoryInput,
  WorkDescriptionDTO,
  CreateWorkDescriptionInput,
  UpdateWorkDescriptionInput,
  WorkIDMainDTO,
  WorkMainFinalDTO,
  WorkWorkDTO,
  CreateWorkWorkInput,
  UpdateWorkWorkInput,
  WorkCashDTO,
  CreateWorkCashInput,
  UpdateWorkCashInput,
  WorkWorkSubDTO,
  CreateWorkSubInput,
  UpdateWorkSubInput,
  WorkWorkSubExpenseDTO,
  CreateWorkSubExpenseInput,
  UpdateWorkSubExpenseInput,
  WorkProductDTO,
  CreateWorkProductInput,
  UpdateWorkProductInput,
  WorkPaymentDTO,
  CreateWorkPaymentInput,
  UpdateWorkPaymentInput,
  WorkWorkQueryParams,
} from './Work.types'

export const API_BASE = '/api'

// ── Work Status API ──────────────────────────────────────────────────────────────────────────

export async function getWorkStatuses(): Promise<WorkStatusDTO[]> {
  return (await fetchAPI<WorkStatusDTO[]>('/work-statuses', { base: API_BASE })) || []
}

export async function getWorkStatus(id: number): Promise<WorkStatusDTO | null> {
  return (await fetchAPI<WorkStatusDTO>(`/work-statuses/${id}`, { base: API_BASE })) || null
}

export async function createWorkStatus(input: CreateWorkStatusInput): Promise<WorkStatusDTO> {
  return await fetchAPI<WorkStatusDTO>('/work-statuses', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateWorkStatus(id: number, input: UpdateWorkStatusInput): Promise<WorkStatusDTO | null> {
  return (await fetchAPI<WorkStatusDTO>(`/work-statuses/${id}`, {
    base: API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })) || null
}

export async function deleteWorkStatus(id: number): Promise<WorkStatusDTO | null> {
  return (await fetchAPI<WorkStatusDTO>(`/work-statuses/${id}`, {
    base: API_BASE,
    method: 'DELETE',
  })) || null
}

// ── Work Stage API ───────────────────────────────────────────────────────────────────────────

export async function getWorkStages(): Promise<WorkStageDTO[]> {
  return (await fetchAPI<WorkStageDTO[]>('/work-stages', { base: API_BASE })) || []
}

export async function getWorkStage(id: number): Promise<WorkStageDTO | null> {
  return (await fetchAPI<WorkStageDTO>(`/work-stages/${id}`, { base: API_BASE })) || null
}

export async function createWorkStage(input: CreateWorkStageInput): Promise<WorkStageDTO> {
  return await fetchAPI<WorkStageDTO>('/work-stages', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateWorkStage(id: number, input: UpdateWorkStageInput): Promise<WorkStageDTO | null> {
  return (await fetchAPI<WorkStageDTO>(`/work-stages/${id}`, {
    base: API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })) || null
}

export async function deleteWorkStage(id: number): Promise<WorkStageDTO | null> {
  return (await fetchAPI<WorkStageDTO>(`/work-stages/${id}`, {
    base: API_BASE,
    method: 'DELETE',
  })) || null
}

// ── Work Category API ────────────────────────────────────────────────────────────────────────

export async function getWorkCategories(): Promise<WorkCategoryDTO[]> {
  return (await fetchAPI<WorkCategoryDTO[]>('/work-categories', { base: API_BASE })) || []
}

export async function getWorkCategory(id: number): Promise<WorkCategoryDTO | null> {
  return (await fetchAPI<WorkCategoryDTO>(`/work-categories/${id}`, { base: API_BASE })) || null
}

export async function createWorkCategory(input: CreateWorkCategoryInput): Promise<WorkCategoryDTO> {
  return await fetchAPI<WorkCategoryDTO>('/work-categories', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateWorkCategory(id: number, input: UpdateWorkCategoryInput): Promise<WorkCategoryDTO | null> {
  return (await fetchAPI<WorkCategoryDTO>(`/work-categories/${id}`, {
    base: API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })) || null
}

export async function deleteWorkCategory(id: number): Promise<WorkCategoryDTO | null> {
  return (await fetchAPI<WorkCategoryDTO>(`/work-categories/${id}`, {
    base: API_BASE,
    method: 'DELETE',
  })) || null
}

// ── Work Description API ─────────────────────────────────────────────────────────────────────

export async function getWorkDescriptions(): Promise<WorkDescriptionDTO[]> {
  return (await fetchAPI<WorkDescriptionDTO[]>('/work-descriptions', { base: API_BASE })) || []
}

export async function getWorkDescription(id: number): Promise<WorkDescriptionDTO | null> {
  return (await fetchAPI<WorkDescriptionDTO>(`/work-descriptions/${id}`, { base: API_BASE })) || null
}

export async function createWorkDescription(input: CreateWorkDescriptionInput): Promise<WorkDescriptionDTO> {
  return await fetchAPI<WorkDescriptionDTO>('/work-descriptions', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateWorkDescription(id: number, input: UpdateWorkDescriptionInput): Promise<WorkDescriptionDTO | null> {
  return (await fetchAPI<WorkDescriptionDTO>(`/work-descriptions/${id}`, {
    base: API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })) || null
}

export async function deleteWorkDescription(id: number): Promise<WorkDescriptionDTO | null> {
  return (await fetchAPI<WorkDescriptionDTO>(`/work-descriptions/${id}`, {
    base: API_BASE,
    method: 'DELETE',
  })) || null
}

// ── Work IDMain / MainFinal API ─────────────────────────────────────────────────────────────

export async function getIDMain(): Promise<WorkIDMainDTO[]> {
  return (await fetchAPI<WorkIDMainDTO[]>('/id-main', { base: API_BASE })) || []
}

export async function getWorkMainFinal(): Promise<WorkMainFinalDTO[]> {
  return (await fetchAPI<WorkMainFinalDTO[]>('/work-main-final', { base: API_BASE })) || []
}

// ── Work Works API (all + active views) ──────────────────────────────────────────────────────

export async function getWorkWorks(params?: WorkWorkQueryParams): Promise<WorkWorkDTO[]> {
  const queryString = params ? new URLSearchParams(params as any).toString() : ''
  const path = queryString ? `/work-works?${queryString}` : '/work-works'
  return (await fetchAPI<WorkWorkDTO[]>(path, { base: API_BASE })) || []
}

export async function getActiveWorkWorks(params?: WorkWorkQueryParams): Promise<WorkWorkDTO[]> {
  const queryString = params ? new URLSearchParams(params as any).toString() : ''
  const path = queryString ? `/work-works?${queryString}&active=1` : '/work-works?active=1'
  return (await fetchAPI<WorkWorkDTO[]>(path, { base: API_BASE })) || []
}

export async function getWorkWork(id: number): Promise<WorkWorkDTO | null> {
  return (await fetchAPI<WorkWorkDTO>(`/work-works/${id}`, { base: API_BASE })) || null
}

export async function getActiveWorkWork(id: number): Promise<WorkWorkDTO | null> {
  return (await fetchAPI<WorkWorkDTO>(`/work-works/${id}?active=1`, { base: API_BASE })) || null
}

export async function createWorkWork(input: CreateWorkWorkInput): Promise<WorkWorkDTO> {
  return await fetchAPI<WorkWorkDTO>('/work-works', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateWorkWork(id: number, input: UpdateWorkWorkInput): Promise<WorkWorkDTO | null> {
  return (await fetchAPI<WorkWorkDTO>(`/work-works/${id}`, {
    base: API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })) || null
}

export async function deleteWorkWork(id: number): Promise<WorkWorkDTO | null> {
  return (await fetchAPI<WorkWorkDTO>(`/work-works/${id}`, {
    base: API_BASE,
    method: 'DELETE',
  })) || null
}

// ── Work Cash API ────────────────────────────────────────────────────────────────────────────

export async function getWorkCashByWorkId(idWork: number): Promise<WorkCashDTO[]> {
  return (await fetchAPI<WorkCashDTO[]>(`/work-works/${idWork}/cash`, { base: API_BASE })) || []
}

export async function getWorkCash(id: number): Promise<WorkCashDTO | null> {
  return (await fetchAPI<WorkCashDTO>(`/work-cash/${id}`, { base: API_BASE })) || null
}

export async function createWorkCash(input: CreateWorkCashInput): Promise<WorkCashDTO> {
  return await fetchAPI<WorkCashDTO>(`/work-works/${input.idWork}/cash`, {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateWorkCash(id: number, input: UpdateWorkCashInput): Promise<WorkCashDTO | null> {
  return (await fetchAPI<WorkCashDTO>(`/work-cash/${id}`, {
    base: API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })) || null
}

export async function deleteWorkCash(id: number): Promise<WorkCashDTO | null> {
  return (await fetchAPI<WorkCashDTO>(`/work-cash/${id}`, {
    base: API_BASE,
    method: 'DELETE',
  })) || null
}

// ── Work Sub API ─────────────────────────────────────────────────────────────────────────────

export async function getWorkWorkSubs(idWork: number): Promise<WorkWorkSubDTO[]> {
  return (await fetchAPI<WorkWorkSubDTO[]>(`/work-works/${idWork}/subs`, { base: API_BASE })) || []
}

export async function getAllWorkWorkSubs(): Promise<WorkWorkSubDTO[]> {
  return (await fetchAPI<WorkWorkSubDTO[]>('/work-subs', { base: API_BASE })) || []
}

export async function getWorkWorkSub(id: number): Promise<WorkWorkSubDTO | null> {
  return (await fetchAPI<WorkWorkSubDTO>(`/work-subs/${id}`, { base: API_BASE })) || null
}

export async function createWorkWorkSub(input: CreateWorkSubInput): Promise<WorkWorkSubDTO> {
  return await fetchAPI<WorkWorkSubDTO>('/work-subs', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateWorkWorkSub(id: number, input: UpdateWorkSubInput): Promise<WorkWorkSubDTO | null> {
  return (await fetchAPI<WorkWorkSubDTO>(`/work-subs/${id}`, {
    base: API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })) || null
}

export async function deleteWorkWorkSub(id: number): Promise<WorkWorkSubDTO | null> {
  return (await fetchAPI<WorkWorkSubDTO>(`/work-subs/${id}`, {
    base: API_BASE,
    method: 'DELETE',
  })) || null
}

// ── Work SubExpense API ──────────────────────────────────────────────────────────────────────

export async function getWorkWorkExpenses(idWork: number): Promise<WorkWorkSubExpenseDTO[]> {
  return (await fetchAPI<WorkWorkSubExpenseDTO[]>(`/work-works/${idWork}/expenses`, { base: API_BASE })) || []
}

export async function getAllWorkWorkSubExpenses(): Promise<WorkWorkSubExpenseDTO[]> {
  return (await fetchAPI<WorkWorkSubExpenseDTO[]>('/work-expenses', { base: API_BASE })) || []
}

export async function createWorkWorkSubExpense(input: CreateWorkSubExpenseInput): Promise<WorkWorkSubExpenseDTO> {
  return await fetchAPI<WorkWorkSubExpenseDTO>('/work-expenses', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateWorkWorkSubExpense(id: number, input: UpdateWorkSubExpenseInput): Promise<WorkWorkSubExpenseDTO | null> {
  return (await fetchAPI<WorkWorkSubExpenseDTO>(`/work-expenses/${id}`, {
    base: API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })) || null
}

export async function deleteWorkWorkSubExpense(id: number): Promise<WorkWorkSubExpenseDTO | null> {
  return (await fetchAPI<WorkWorkSubExpenseDTO>(`/work-expenses/${id}`, {
    base: API_BASE,
    method: 'DELETE',
  })) || null
}

// ── Work Product API ─────────────────────────────────────────────────────────────────────────

export async function getWorkProducts(idWork: number): Promise<WorkProductDTO[]> {
  return (await fetchAPI<WorkProductDTO[]>(`/work-works/${idWork}/products`, { base: API_BASE })) || []
}

export async function getAllWorkProducts(): Promise<WorkProductDTO[]> {
  return (await fetchAPI<WorkProductDTO[]>('/work-products', { base: API_BASE })) || []
}

export async function getWorkProduct(id: number): Promise<WorkProductDTO | null> {
  return (await fetchAPI<WorkProductDTO>(`/work-products/${id}`, { base: API_BASE })) || null
}

export async function createWorkProduct(input: CreateWorkProductInput): Promise<WorkProductDTO> {
  return await fetchAPI<WorkProductDTO>('/work-products', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateWorkProduct(id: number, input: UpdateWorkProductInput): Promise<WorkProductDTO | null> {
  return (await fetchAPI<WorkProductDTO>(`/work-products/${id}`, {
    base: API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })) || null
}

export async function deleteWorkProduct(id: number): Promise<WorkProductDTO | null> {
  return (await fetchAPI<WorkProductDTO>(`/work-products/${id}`, {
    base: API_BASE,
    method: 'DELETE',
  })) || null
}

// ── Work Payment API ─────────────────────────────────────────────────────────────────────────

export async function getWorkPayments(idWork: number): Promise<WorkPaymentDTO[]> {
  return (await fetchAPI<WorkPaymentDTO[]>(`/work-works/${idWork}/payments`, { base: API_BASE })) || []
}

export async function getAllWorkPayments(): Promise<WorkPaymentDTO[]> {
  return (await fetchAPI<WorkPaymentDTO[]>('/work-payments', { base: API_BASE })) || []
}

export async function getWorkPayment(id: number): Promise<WorkPaymentDTO | null> {
  return (await fetchAPI<WorkPaymentDTO>(`/work-payments/${id}`, { base: API_BASE })) || null
}

export async function createWorkPayment(input: CreateWorkPaymentInput): Promise<WorkPaymentDTO> {
  return await fetchAPI<WorkPaymentDTO>('/work-payments', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateWorkPayment(id: number, input: UpdateWorkPaymentInput): Promise<WorkPaymentDTO | null> {
  return (await fetchAPI<WorkPaymentDTO>(`/work-payments/${id}`, {
    base: API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })) || null
}

export async function deleteWorkPayment(id: number): Promise<WorkPaymentDTO | null> {
  return (await fetchAPI<WorkPaymentDTO>(`/work-payments/${id}`, {
    base: API_BASE,
    method: 'DELETE',
  })) || null
}

// ── Work Orders View API ─────────────────────────────────────────────────────────────────────

export async function getWorkOrders(): Promise<any[]> {
  const { token } = useAuthStore.getState()
  const response = await fetch(apiUrl(`${API_BASE}/work-orders`), {
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
    },
  })
  if (!response.ok) {
    throw new Error('Failed to fetch work order view data')
  }
  const result = await response.json()
  return result.data || []
}

export async function getWorkOrdersByIDD(): Promise<any[]> {
  const { token } = useAuthStore.getState()
  const response = await fetch(apiUrl(`${API_BASE}/work-orders-by-idd`), {
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
    },
  })
  if (!response.ok) {
    throw new Error('Failed to fetch work orders grouped by IDD')
  }
  const result = await response.json()
  return result.data || []
}

// ── Changed-since (polling) ──────────────────────────────────────────────────────────────────

export async function getChangedSince(since: number): Promise<ChangedSinceResponse> {
  return (await fetchAPI<ChangedSinceResponse>(`/work-works/changed-since?since=${since}`, { base: API_BASE })) || { changedIds: [], since, count: 0 }
}

export async function getChangedSinceActive(since: number): Promise<ChangedSinceResponse> {
  return (await fetchAPI<ChangedSinceResponse>(`/work-works/changed-since?since=${since}&active=1`, { base: API_BASE })) || { changedIds: [], since, count: 0 }
}
