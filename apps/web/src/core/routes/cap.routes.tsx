import { Route } from 'react-router-dom'
import { CapPage } from '@/features/Cap'

/**
 * Capital (Cap) routes - Require authentication
 */
export const capRoutes = (
  <>
    <Route
      path="capital"
      element={<CapPage />}
    />
  </>
)
