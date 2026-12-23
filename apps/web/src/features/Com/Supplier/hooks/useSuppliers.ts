//#region web/src/features/Com/Supplier/hooks/useSuppliers.ts
/**
 * React Query custom hooks for Supplier data.
 * 
 * This file provides typed React Query hooks for supplier operations,
 * demonstrating the migration from Zustand stores to React Query.
 */
//#endregion

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as api from '../Supplier.api'
import type { ComSupplierDTO, CreateComSupplierInput, UpdateComSupplierInput } from '../Supplier.types'

/**
 * Fetch all suppliers.
 * 
 * @returns Query result with suppliers data, loading state, and error
 */
export function useSuppliers() {
  return useQuery({
    queryKey: ['suppliers'],
    queryFn: () => api.getComSuppliers(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

/**
 * Fetch a single supplier by ID.
 * 
 * @param id - Supplier ID to fetch
 * @returns Query result with supplier data, loading state, and error
 */
export function useSupplier(id: number | undefined) {
  return useQuery({
    queryKey: ['suppliers', id],
    queryFn: () => api.getComSupplier(id!),
    enabled: !!id,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

/**
 * Create a new supplier.
 * 
 * @returns Mutation object with mutate function and state
 */
export function useCreateSupplier() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateComSupplierInput) => api.createComSupplier(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] })
    },
  })
}

/**
 * Update an existing supplier.
 * 
 * @returns Mutation object with mutate function and state
 */
export function useUpdateSupplier() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateComSupplierInput }) =>
      api.updateComSupplier(id, input),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['suppliers', data.idSupplier] })
      queryClient.invalidateQueries({ queryKey: ['suppliers'] })
    },
  })
}

/**
 * Delete a supplier.
 * 
 * @returns Mutation object with mutate function and state
 */
export function useDeleteSupplier() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => api.deleteComSupplier(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] })
    },
  })
}
