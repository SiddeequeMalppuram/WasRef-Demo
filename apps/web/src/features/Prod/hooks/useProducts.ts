//#region web/src/features/Prod/hooks/useProducts.ts
/**
 * React Query custom hooks for Product data.
 * 
 * This file provides typed React Query hooks for product operations,
 * demonstrating the migration from Zustand stores to React Query.
 */
//#endregion

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as api from '../Prod.api'
import type { ProdProductDTO, CreateProdProductInput, UpdateProdProductInput } from '../Prod.types'

/**
 * Fetch all products.
 * 
 * @returns Query result with products data, loading state, and error
 */
export function useProducts() {
  return useQuery({
    queryKey: ['products'],
    queryFn: () => api.getProdProducts(),
    staleTime: 10 * 60 * 1000, // 10 minutes - products change less frequently
  })
}

/**
 * Fetch a single product by ID.
 * 
 * @param id - Product ID to fetch
 * @returns Query result with product data, loading state, and error
 */
export function useProduct(id: number | undefined) {
  return useQuery({
    queryKey: ['products', id],
    queryFn: () => api.getProdProduct(id!),
    enabled: !!id,
    staleTime: 10 * 60 * 1000, // 10 minutes
  })
}

/**
 * Create a new product.
 * 
 * @returns Mutation object with mutate function and state
 */
export function useCreateProduct() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateProdProductInput) => api.createProdProduct(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
    },
  })
}

/**
 * Update an existing product.
 * 
 * @returns Mutation object with mutate function and state
 */
export function useUpdateProduct() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateProdProductInput }) =>
      api.updateProdProduct(id, input),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['products', data.idProduct] })
      queryClient.invalidateQueries({ queryKey: ['products'] })
    },
  })
}

/**
 * Delete a product.
 * 
 * @returns Mutation object with mutate function and state
 */
export function useDeleteProduct() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => api.deleteProdProduct(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
    },
  })
}
