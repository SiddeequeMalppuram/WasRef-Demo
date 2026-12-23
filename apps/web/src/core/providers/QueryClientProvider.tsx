//#region web/src/core/providers/QueryClientProvider.tsx
/**
 * QueryClientProvider component that wraps the application with React Query.
 * 
 * This component provides the QueryClient instance to all components in the app,
 * enabling the use of useQuery, useMutation, and other React Query hooks.
 */
//#endregion

import { QueryClientProvider as TanStackQueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '../lib/query-client'

export function QueryClientProvider({ children }: { children: React.ReactNode }) {
  return (
    <TanStackQueryClientProvider client={queryClient}>
      {children}
    </TanStackQueryClientProvider>
  )
}
