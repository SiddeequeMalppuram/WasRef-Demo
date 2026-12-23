import { Route } from 'react-router-dom'
import { DashboardPage } from '@/features/Dashboard'
import { ProtectedRoute } from '../components'

/**
 * Dashboard routes - Require authentication
 */
export const dashboardRoutes = (
  <>
    <Route
      path="dashboard"
      element={
        <ProtectedRoute>
          <DashboardPage />
        </ProtectedRoute>
      }
    />
  </>
)
