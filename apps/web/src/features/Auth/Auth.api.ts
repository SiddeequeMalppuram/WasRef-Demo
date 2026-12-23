//#region web/src/features/Auth/Auth.api.ts
/**
 * This file provides the API client for authentication and user management operations, including:
 * Auth:
 * - login: Authenticate user with username and password
 * - getCurrentUser: Get current authenticated user information
 * User Management (shared by AuthUser sub-feature):
 * - getUsers: Get all users with optional filtering, sorting, and pagination
 * - getUsersCount: Get total count of users (for pagination)
 * - getUser: Get a single user by ID
 * - createUser: Create a new user
 * - updateUser: Update an existing user
 * - deleteUser: Delete a user by ID
 * - Helper function for API calls with error handling and auth header
 */
//#endregion

// ============================================================================
// API Base URLs
// ============================================================================

const AUTH_API_BASE = '/api/auth'
const USER_API_BASE = '/api/auth'

// ============================================================================
// Imports
// ============================================================================

import { fetchAPI } from '@/core/lib/Aib.api'
import { apiUrl } from '@/core/lib/Aib.env'

import type {
  User,
  LoginResponse,
  UserDTO,
  CreateUserInput,
  UpdateUserInput,
  UsersQueryParams,
} from './Auth.types'

// ============================================================================
// Auth API Functions
// ============================================================================

/**
 * Login with username and password.
 * Sends credentials to the API and returns JWT token.
 * @param username - User's username
 * @param password - User's password
 * @returns Promise with login response containing token and user data
 */
export async function login(username: string, password: string): Promise<LoginResponse> {
  const response = await fetch(apiUrl(`${AUTH_API_BASE}/login`), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ username, password }),
  })

  return await response.json()
}

/**
 * Get current authenticated user.
 * Fetches user information using the JWT token.
 * @param token - JWT authentication token
 * @returns Promise with user information
 */
export async function getCurrentUser(token: string): Promise<{ success: boolean; data?: User; error?: string }> {
  const response = await fetch(apiUrl(`${AUTH_API_BASE}/me`), {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  })

  return await response.json()
}

// ============================================================================
// User Management API Functions
// ============================================================================

/**
 * Get all users with optional filtering, sorting, and pagination.
 */
export async function getUsers(params?: UsersQueryParams): Promise<UserDTO[]> {
  const queryParams = new URLSearchParams()
  if (params?.search) queryParams.append('search', params.search)
  if (params?.role) queryParams.append('role', params.role)
  if (params?.sort) queryParams.append('sort', params.sort)
  if (params?.order) queryParams.append('order', params.order)
  if (params?.page) queryParams.append('page', String(params.page))
  if (params?.limit) queryParams.append('limit', String(params.limit))

  const queryString = queryParams.toString()
  return fetchAPI<UserDTO[]>(queryString ? `/users?${queryString}` : '/users', { base: USER_API_BASE })
}

/**
 * Get total count of users (for pagination).
 */
export async function getUsersCount(params?: Omit<UsersQueryParams, 'page' | 'limit' | 'sort' | 'order'>): Promise<number> {
  const queryParams = new URLSearchParams()
  if (params?.search) queryParams.append('search', params.search)
  if (params?.role) queryParams.append('role', params.role)

  const queryString = queryParams.toString()
  const result = await fetchAPI<{ count: number }>(queryString ? `/users/count?${queryString}` : '/users/count', { base: USER_API_BASE })
  return result.count
}

/**
 * Get a single user by ID.
 */
export async function getUser(id: number): Promise<UserDTO> {
  return fetchAPI<UserDTO>(`/users/${id}`, { base: USER_API_BASE })
}

/**
 * Create a new user.
 */
export async function createUser(input: CreateUserInput): Promise<UserDTO> {
  return fetchAPI<UserDTO>('/users', {
    base: USER_API_BASE,
    method: 'POST',
    body: JSON.stringify(input),
  })
}

/**
 * Update an existing user.
 */
export async function updateUser(
  id: number,
  input: UpdateUserInput
): Promise<UserDTO> {
  return fetchAPI<UserDTO>(`/users/${id}`, {
    base: USER_API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

/**
 * Delete a user.
 */
export async function deleteUser(id: number): Promise<{ id: number }> {
  return fetchAPI<{ id: number }>(`/users/${id}`, { base: USER_API_BASE, method: 'DELETE' })
}
