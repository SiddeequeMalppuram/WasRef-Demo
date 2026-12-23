//#region web/src/core/lib/query-client.ts
/**
 * React Query configuration with optimized caching and refetching strategies.
 * 
 * This file provides the QueryClient instance with default options for:
 * - Stale time: 5 minutes (data remains fresh)
 * - GC time: 30 minutes (unused data removed)
 * - Refetch on window focus: Disabled (better UX)
 * - Refetch on reconnect: Enabled (keep data fresh after network issues)
 * - Refetch on mount: Enabled (fetch fresh data if stale)
 */
//#endregion

import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // === Stale Time ===
      // Time (in ms) that data remains fresh before being considered stale
      // During this time, cached data is served without refetching
      staleTime: 5 * 60 * 1000, // 5 minutes - data stays fresh for 5 minutes
      
      // === Garbage Collection Time ===
      // Time (in ms) that inactive queries remain in cache
      // After this, they're removed from memory
      gcTime: 30 * 60 * 1000, // 30 minutes - unused data removed after 30 min
      
      // === Refetch on Window Focus ===
      // Refetch when window regains focus (user switches back to tab)
      refetchOnWindowFocus: false, // Disabled for better UX
      
      // === Refetch on Mount ===
      // Refetch when component mounts if data is stale
      refetchOnMount: true, // Refetch if stale on mount
      
      // === Refetch on Reconnect ===
      // Refetch when network reconnects
      refetchOnReconnect: true, // Refetch when back online
      
      // === Retry ===
      // Number of retry attempts on failure
      retry: 1, // Retry once on failure
      
      // === Retry Delay ===
      // Function to calculate delay between retries
      retryDelay: (attemptIndex: number) => Math.min(1000 * 2 ** attemptIndex, 30000),
      
      // === Refetch Interval (Polling) ===
      // Refetch at regular intervals (for real-time data)
      refetchInterval: false, // Disabled by default
    },
    mutations: {
      // === Retry ===
      // Number of retry attempts on mutation failure
      retry: 2, // Retry twice on failure
      
      // === Retry Delay ===
      // Function to calculate delay between retries
      retryDelay: (attemptIndex: number) => Math.min(1000 * 2 ** attemptIndex, 30000),
    },
  },
})
