//#region web/src/core/components/AdminOnlyRoute.tsx
/**
 * This file provides a route wrapper that requires both authentication and admin role.
 * If the user is not authenticated, they are redirected to the login page ("/").
 * If the user is authenticated but does not have the admin role, they are redirected to the dashboard ("/dashboard").
 * The intended destination is stored in the location state for redirect after login.
 */
//#endregion

import { useEffect } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../../features/Auth'

// Props for AdminOnlyRoute component
interface AdminOnlyRouteProps {
  children: React.ReactNode // Child components to render if authenticated and admin
}

/**
 * AdminOnlyRoute component that requires authentication AND admin role.
 * Redirects to /dashboard if user is not authenticated or not admin.
 * Stores the intended destination for redirect after login.
 */
export function AdminOnlyRoute({ children }: AdminOnlyRouteProps) {
  const { user, isAuthenticated, checkAuth, isLoading } = useAuthStore()
  const location = useLocation()

  // Check authentication status on mount
  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  // Show loading spinner while checking auth
  if (isLoading) {
    return (
      <div className="loading-spinner" style={{ display: 'block', margin: '100px auto' }} />
    )
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    // Store the current location for redirect after login
    return <Navigate to="/" state={{ from: location }} replace />
  }

  // Redirect to dashboard if authenticated but not admin
  if (user?.role !== 'admin') {
    return <Navigate to="/dashboard" replace />
  }

  // Render children if authenticated and admin
  return <>{children}</>
}
