import { Route } from 'react-router-dom'
import { Login } from '@/features'

/**
 * Public routes - No authentication required
 */
export const publicRoutes = (
  <>
    <Route path="/" element={<Login />} />
  </>
)
