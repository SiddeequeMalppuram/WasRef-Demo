//#region apps/web/src/features/Total/TotalDayDetail/TotalWork/TotalWork.api.ts
/**
 * Work-specific API client extracted from Total.api.ts.
 * Covers day detail, work orders, sub-items, expenses, products, and payments.
 */
//#endregion

import { fetchAPI } from '@/core/lib/Aib.api'

import type {
  DayDetailDTO,
  WorkOrderDetailDTO,
  WorkOrderSummaryDTO,
  WorkSubDetailDTO,
  UpdateWorkOrderInput,
  UpdateWorkSubInput,
  CreateWorkSubInput,
  WorkSubExpenseDTO,
  CreateWorkSubExpenseInput,
  UpdateWorkSubExpenseInput,
  WorkSubProductDTO,
  CreateWorkSubProductInput,
  UpdateWorkSubProductInput,
  WorkPaymentDTO,
  CreateWorkPaymentInput,
  UpdateWorkPaymentInput,
} from './TotalWork.types'

// ── Day Detail API ──────

export async function getDayDetail(idDate: number): Promise<DayDetailDTO> {
  return fetchAPI<DayDetailDTO>(`/api/total/day-detail?idDate=${idDate}`)
}

// ── Work Order Detail API ──────

export async function getWorkOrderDetail(idWork: number): Promise<WorkOrderDetailDTO> {
  return fetchAPI<WorkOrderDetailDTO>(`/api/total/work-order-detail?idWork=${idWork}`)
}

// ── Work Order Update API ──────

export async function updateWorkOrder(idWork: number, input: UpdateWorkOrderInput): Promise<WorkOrderSummaryDTO> {
  return fetchAPI<WorkOrderSummaryDTO>(`/api/total/work-order/${idWork}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  })
}

// ── Work Sub API ──────

export async function createWorkSub(input: CreateWorkSubInput): Promise<WorkSubDetailDTO> {
  return fetchAPI<WorkSubDetailDTO>('/api/total/work-sub', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateWorkSub(idWorkSub: number, input: UpdateWorkSubInput): Promise<WorkSubDetailDTO> {
  return fetchAPI<WorkSubDetailDTO>(`/api/total/work-sub/${idWorkSub}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export async function deleteWorkSub(idWorkSub: number): Promise<void> {
  return fetchAPI<void>(`/api/total/work-sub/${idWorkSub}`, {
    method: 'DELETE',
  })
}

// ── Work Sub Expense API ──────

export async function getWorkSubExpenses(idWorkSub: number): Promise<WorkSubExpenseDTO[]> {
  return fetchAPI<WorkSubExpenseDTO[]>(`/api/work-subs/${idWorkSub}/expenses`)
}

export async function createWorkSubExpense(input: CreateWorkSubExpenseInput): Promise<WorkSubExpenseDTO> {
  return fetchAPI<WorkSubExpenseDTO>('/api/work-sub-expenses', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateWorkSubExpense(id: number, input: UpdateWorkSubExpenseInput): Promise<WorkSubExpenseDTO | null> {
  return fetchAPI<WorkSubExpenseDTO>(`/api/work-sub-expenses/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export async function deleteWorkSubExpense(id: number): Promise<void> {
  return fetchAPI<void>(`/api/work-sub-expenses/${id}`, {
    method: 'DELETE',
  })
}

// ── Work Sub Product API ──────

export async function getWorkSubProducts(idWorkSub: number): Promise<WorkSubProductDTO[]> {
  return fetchAPI<WorkSubProductDTO[]>(`/api/work-subs/${idWorkSub}/products`)
}

export async function createWorkSubProduct(input: CreateWorkSubProductInput): Promise<WorkSubProductDTO> {
  return fetchAPI<WorkSubProductDTO>('/api/work-products', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateWorkSubProduct(id: number, input: UpdateWorkSubProductInput): Promise<WorkSubProductDTO | null> {
  return fetchAPI<WorkSubProductDTO>(`/api/work-products/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export async function deleteWorkSubProduct(id: number): Promise<void> {
  return fetchAPI<void>(`/api/work-products/${id}`, {
    method: 'DELETE',
  })
}

// ── Work Payment API ──────

export async function getWorkPayments(idWork: number): Promise<WorkPaymentDTO[]> {
  return fetchAPI<WorkPaymentDTO[]>(`/api/work-works/${idWork}/payments`)
}

export async function createWorkPayment(input: CreateWorkPaymentInput): Promise<WorkPaymentDTO> {
  return fetchAPI<WorkPaymentDTO>('/api/work-payments', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateWorkPayment(id: number, input: UpdateWorkPaymentInput): Promise<WorkPaymentDTO | null> {
  return fetchAPI<WorkPaymentDTO>(`/api/work-payments/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export async function deleteWorkPayment(id: number): Promise<void> {
  return fetchAPI<void>(`/api/work-payments/${id}`, {
    method: 'DELETE',
  })
}
