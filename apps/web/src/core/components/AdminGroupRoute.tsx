//#region web/src/core/components/AdminGroupRoute.tsx
/**
 * This file provides a route wrapper that requires authentication and a menu group permission.
 * If the user is not authenticated, they are redirected to the login page ("/").
 * If the user is authenticated but has menuGroupId <= 2, they are redirected to "/dashboard".
 */
//#endregion

import { useEffect } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../../features/Auth'

interface AdminGroupRouteProps {
  children: React.ReactNode
}

/**
 * AdminGroupRoute component that requires:
 * - authenticated user
 * - user.menuGroupId > 2
 */
export function AdminGroupRoute({ children }: AdminGroupRouteProps) {
  const { user, isAuthenticated, checkAuth, isLoading } = useAuthStore()
  const location = useLocation()

  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  if (isLoading) {
    return (
      <div className="loading-spinner" style={{ display: 'block', margin: '100px auto' }} />
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/" state={{ from: location }} replace />
  }
  // If the user is authenticated but does not have the required menu group permission, redirect to dashboard
  // Assuming menuGroupId > 2 is required for access to this route
  if ((user?.menuGroupId ?? 0) <= 2) {
    return <Navigate to="/dashboard" replace />
  }

  return <>{children}</>
}
