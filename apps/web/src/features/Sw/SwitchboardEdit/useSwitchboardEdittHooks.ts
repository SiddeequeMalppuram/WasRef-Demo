//#region web/src/features/Sw/SwitchboardEdit/useSwitchboardEdittHooks.ts
/**
 * React Query custom hooks for Switchboard data.
 * 
 * This file provides typed React Query hooks for switchboard operations,
 * demonstrating the migration from Zustand stores to React Query.
 */
//#endregion

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as api from '../Sw.api'
import type {
  MenuGroupDTO,
  SwMenuItemDTO,
  CreateSwMenuItemInput,
  UpdateSwMenuItemInput,
  CreateSwMenuItemSubInput,
  UpdateSwMenuItemSubInput,
} from '../Sw.types'

/**
 * Fetch the menu tree.
 * 
 * @param groupId - Optional group ID to filter by
 * @returns Query result with menu tree data, loading state, and error
 */
export function useMenuTree(groupId?: number) {
  return useQuery({
    queryKey: ['menu-tree', groupId],
    queryFn: () => api.getSwMenuTree(groupId),
    staleTime: 10 * 60 * 1000, // 10 minutes - menu changes rarely
  })
}

/**
 * Fetch all menu groups.
 * 
 * @returns Query result with menu groups data, loading state, and error
 */
export function useMenuGroups() {
  return useQuery({
    queryKey: ['menu-groups'],
    queryFn: () => api.getSwMenuGroups(),
    staleTime: 10 * 60 * 1000, // 10 minutes - groups change rarely
  })
}

/**
 * Create a new menu item.
 *
 * @returns Mutation object with mutate function and state
 */
export function useCreateMenuItem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateSwMenuItemInput) => api.createItem(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu-tree'] })
    },
  })
}

/**
 * Update an existing menu item.
 *
 * @returns Mutation object with mutate function and state
 */
export function useUpdateMenuItem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateSwMenuItemInput }) =>
      api.updateItem(id, input),
    onSuccess: (data) => {
      if (data) {
        queryClient.invalidateQueries({ queryKey: ['menu-tree', data.IDItem] })
      }
      queryClient.invalidateQueries({ queryKey: ['menu-tree'] })
    },
  })
}

/**
 * Delete a menu item.
 *
 * @returns Mutation object with mutate function and state
 */
export function useDeleteMenuItem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => api.deleteItem(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu-tree'] })
    },
  })
}

/**
 * Create a new menu sub-item.
 *
 * @returns Mutation object with mutate function and state
 */
export function useCreateMenuItemSub() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateSwMenuItemSubInput) => api.createSubItem(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu-tree'] })
    },
  })
}

/**
 * Update an existing menu sub-item.
 *
 * @returns Mutation object with mutate function and state
 */
export function useUpdateMenuItemSub() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateSwMenuItemSubInput }) =>
      api.updateSubItem(id, input),
    onSuccess: (data) => {
      if (data) {
        queryClient.invalidateQueries({ queryKey: ['menu-tree', data.IDSub] })
      }
      queryClient.invalidateQueries({ queryKey: ['menu-tree'] })
    },
  })
}

/**
 * Delete a menu sub-item.
 *
 * @returns Mutation object with mutate function and state
 */
export function useDeleteMenuItemSub() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => api.deleteSubItem(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu-tree'] })
    },
  })
}
