import { Route } from 'react-router-dom'
import { ExpPage } from '@/features/Exp'

/**
 * Expenses (Exp) routes - Require authentication
 */
export const expRoutes = (
  <>
    <Route
      path="expenses"
      element={<ExpPage />}
    />
  </>
)
