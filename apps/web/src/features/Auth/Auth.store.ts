//#region web/src/features/Auth/Auth.store.ts
/**
 * This file provides authentication state management using Zustand with persistence, including:
 * - State management: user, token, authentication status, and loading state.
 * - Login     : Authenticates the user with the API and stores the token and user data on success.
 *               After login it also defaults the Cash (Cashier) selection to the current user's
 *               own Cashier-flagged Com_Resources record (name match, persisted via PATCH).
 * - logout    : Clears the authentication state, effectively logging the user out.
 * - checkAuth : Verifies the stored token with the API to ensure it's still valid 
 *               And updates the authentication state accordingly.
 */
//#endregion

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User } from './Auth.types'
import { login as loginApi, getCurrentUser, updateUser } from './Auth.api'
import { getComResources } from '../Com/Resources/Resources.api'
import { isTokenExpired } from '@/core/lib/session'

// Authentication store interface defining the shape of the auth state and actions
interface AuthStore {
  user: User | null         // Currently logged in user
  token: string | null      // JWT token
  isAuthenticated: boolean  // Authentication status
  isLoading: boolean        // Loading state for operations
  sessionExpired: boolean   // Last session ended because the token was rejected (not a manual logout)

  // Login action - authenticate user with credentials and store token and user data on success
  login: (username: string, password: string) => Promise<{ success: boolean; error?: string; user?: User }>

  // Logout action - clear authentication state to log the user out
  logout: () => void

  // Expire session - the API rejected the stored token (401) or it passed `exp`;
  // clears the session and flags it so the sign-in page can explain why
  expireSession: () => void

  // Check authentication - verify stored token is valid and update authentication state accordingly
  checkAuth: () => Promise<void>

  // Update a single user field via API and update local state
  updateUserField: (field: string, value: number | null) => Promise<boolean>
}

// After login, default the Cash (Cashier) selection to the current user's own
// Com_Resources record: the resource whose name matches the user's fullName
// (or username), case-insensitively — even when it is not Cashier-flagged.
// Persisted via the user PATCH so the rail dropdown, tooltips and forms pick
// it up immediately.
async function defaultCashierToUser(
  loggedInUser: User,
  set: (partial: Partial<AuthStore>) => void,
  get: () => AuthStore
) {
  try {
    const resources = await getComResources()
    const name = (loggedInUser.fullName || loggedInUser.username || '').trim().toLowerCase()
    if (!name || name === '_' || name === '-') return
    const mine = resources.find((r) => r.resourceName.trim().toLowerCase() === name)
    if (mine && loggedInUser.idCashier !== mine.idResources) {
      await updateUser(loggedInUser.id, { idCashier: mine.idResources })
      const current = get().user
      if (current && current.id === loggedInUser.id) {
        set({ user: { ...current, idCashier: mine.idResources } })
      }
    }
  } catch (error) {
    console.error('Failed to default cashier to current user:', error)
  }
}

// Create and export the auth store with localStorage persistence using Zustand and the persist middleware
export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      sessionExpired: false,

      // Login action - authenticate user and store token
      login: async (username: string, password: string) => {
        set({ isLoading: true })
        try {
          const response = await loginApi(username, password)

          if (response.success && response.data) {
            // Store user data and token on successful login
            set({
              user: response.data.user,
              token: response.data.token,
              isAuthenticated: true,
              isLoading: false,
              sessionExpired: false,
            })
            // Default the Cash (Cashier) selection to the current user after login
            void defaultCashierToUser(response.data.user, set, get)
            return { success: true, user: response.data.user }
          } else {
            // Login failed
            set({ isLoading: false })
            return { success: false, error: response.error || 'Login failed' }
          }
        } catch (error) {
          // Network or other error
          set({ isLoading: false })
          return { success: false, error: 'Network error' }
        }
      },

      // Logout action - clear all auth state
      logout: () => {
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          sessionExpired: false,
        })
      },

      // Expire session - the stored token was rejected (401) or its `exp` passed.
      // Same clearing as logout, but flagged so Login can explain the redirect.
      expireSession: () => {
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          sessionExpired: true,
        })
      },

      // Check authentication - verify stored token with API to ensure it's still valid
      checkAuth: async () => {
        const { token } = get()
        if (!token) {
          set({ isAuthenticated: false, user: null })
          return
        }

        // Drop a locally-expired token without a round trip (the shell may have
        // been open for days, so `isAuthenticated` in localStorage is stale).
        if (isTokenExpired(token)) {
          get().expireSession()
          return
        }

        try {
          const response = await getCurrentUser(token)
          if (response?.success && response.data) {
            // Token is valid, update user data and authentication status
            set({
              user: response.data,
              isAuthenticated: true,
            })
            return
          }
          // The API answered and rejected the token — the session is gone
          if (response && response.success === false) {
            get().expireSession()
            return
          }
          // Unreadable answer (proxy/HTML error page) — keep the session and let
          // the next authenticated request decide
        } catch {
          // Network/offline — never log a user out for a failed connection
        }
      },

      // Update a single user field via API and update local state
      updateUserField: async (field: string, value: number | null) => {
        const { user } = get()
        if (!user) return false

        try {
          await updateUser(user.id, { [field]: value } as any)
          set({ user: { ...user, [field]: value } as User })
          return true
        } catch (error) {
          console.error('Failed to update user field:', error)
          return false
        }
      },
    }),
    {
      name: 'auth-storage', // Key for localStorage
      partialize: (state) => ({
        // Persist only these fields to localStorage
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)
