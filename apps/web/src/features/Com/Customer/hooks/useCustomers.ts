//#region web/src/features/Com/Customer/hooks/useCustomers.ts
/**
 * React Query custom hooks for Customer data.
 *
 * This file provides typed React Query hooks for customer operations,
 * demonstrating the migration from Zustand stores to React Query.
 *
 * Hierarchy:
 *   Hooks
 *     ├─ Queries   → useCustomers, useCustomer
 *     └─ Mutations → useCreateCustomer, useUpdateCustomer, useDeleteCustomer
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as api from '../Customer.api'
import type {
  ComCustomerDTO,
  ComCustomerGroupDTO,
  CreateComCustomerInput,
  UpdateComCustomerInput,
} from '../Customer.types'

// -------------------------------------------------------------------------------
// -- Query hooks ----------------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Fetch all customers.
 *
 * @param enabled - Set false to defer the fetch until the consumer opens
 *                  (the global dialer only loads the list on first open)
 * @returns Query result with customers data, loading state, and error
 */
export function useCustomers(enabled = true) {
  return useQuery({
    queryKey: ['customers'],
    queryFn: () => api.getComCustomers(),
    staleTime: 5 * 60 * 1000, // 5 minutes
    enabled,
  })
}

export function useCustomerGroups(enabled = true) {
  return useQuery<ComCustomerGroupDTO[]>({
    queryKey: ['customer-groups'],
    queryFn: () => api.getComCustomerGroups(),
    staleTime: 5 * 60 * 1000,
    enabled,
  })
}

/**
 * Fetch a single customer by ID.
 *
 * @param id - Customer ID to fetch
 * @returns Query result with customer data, loading state, and error
 */
export function useCustomer(id: number | undefined) {
  return useQuery({
    queryKey: ['customers', id],
    queryFn: () => api.getComCustomer(id!),
    enabled: !!id,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

// -------------------------------------------------------------------------------
// -- Mutation hooks -------------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Create a new customer.
 *
 * @returns Mutation object with mutate function and state
 */
export function useCreateCustomer() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateComCustomerInput) => api.createComCustomer(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] })
    },
  })
}

/**
 * Update an existing customer.
 *
 * @returns Mutation object with mutate function and state
 */
export function useUpdateCustomer() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateComCustomerInput }) =>
      api.updateComCustomer(id, input),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['customers', data.idCustomer] })
      queryClient.invalidateQueries({ queryKey: ['customers'] })
    },
  })
}

/**
 * Delete a customer.
 *
 * @returns Mutation object with mutate function and state
 */
export function useDeleteCustomer() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => api.deleteComCustomer(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] })
    },
  })
}
