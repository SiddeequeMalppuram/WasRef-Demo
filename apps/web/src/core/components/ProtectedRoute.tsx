//#region web/src/core/components/ProtectedRoute.tsx
/**
 * This file provides a ProtectedRoute component that checks if the user is authenticated 
 * before allowing access to certain routes. If the user is not authenticated, 
 * they are redirected to the login page. The component also stores the intended 
 * destination so that after successful login, the user can be redirected back to where they wanted to go.
 */
//#endregion

import { useEffect } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../../features/Auth'

// Props for ProtectedRoute component
interface ProtectedRouteProps {
  children: React.ReactNode // Child components to render if authenticated
}

/**
 * ProtectedRoute component that requires authentication.
 * Redirects to login page if user is not authenticated.
 * Stores the intended destination for redirect after login.
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated, checkAuth, isLoading } = useAuthStore()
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

  // Render children if authenticated
  return <>{children}</>
}
