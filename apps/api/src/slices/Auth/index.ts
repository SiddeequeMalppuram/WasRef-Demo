//#region src/slices/Auth/index.ts
/**
 * This file exports the authentication and user management routers and related types.
 * 
 * Auth Endpoints:
 * - POST /auth/login: Authenticate user and return a token.
 * - GET /auth/me: Get information about the currently authenticated user.
 * 
 * User Management Endpoints (protected by authentication middleware):
 * - GET /auth/users: List users with filtering, sorting, and pagination
 * - GET /auth/users/count: Get total user count for pagination
 * - GET /auth/users/:id: Get single user by ID
 * - POST /auth/users: Create new user (admin only)
 * - PATCH /auth/users/:id: Update existing user (admin only)
 * - DELETE /auth/users/:id: Delete user (admin only)
 * 
 * Types:
 * - LoginRequest: Request body for login endpoint.
 * - LoginResponse: Response body for login endpoint, includes authentication token.
 * - MeResponse: Response body for me endpoint, includes user information.
 * - UserDTO: Data transfer object for user responses
 * - CreateUserInput: Input type for creating new users
 * - UpdateUserInput: Input type for updating existing users
 * - UsersQueryParams: Query parameters for listing users
 * - ApiResponse: Standard API response wrapper
 */
//#endregion

import { Hono } from 'hono'
import { authRouter } from './Auth.handlers.js'
import {
  getUsers,
  getUserById,
  getUsersCount,
  createUser,
  updateUser,
  deleteUser,
} from './Auth.handlers.js'
import type { ApiResponse } from '../Abstracts/Aib.types.js'
import type {
  LoginRequest,
  LoginResponse,
  MeResponse,
  UserDTO,
  CreateUserInput,
  UpdateUserInput,
  UsersQueryParams,
} from './Auth.types.js'
import { adminMiddleware, authMiddleware } from '../../utils/auth.middleware.js'

// Create user management router
export const usersRouter = new Hono()

// Apply auth middleware to all routes (any authenticated user can access)
usersRouter.use('/*', authMiddleware)

// GET Routes

// GET /api/auth/users - List all users with filtering, sorting, and pagination
usersRouter.get('/users', async (c) => {
  const { search, role, sort, order, page, limit } = c.req.query()

  const data = await getUsers({
    search,
    role: role as 'admin' | 'user',
    sort: sort as 'id' | 'username' | 'fullName' | 'role' | 'createdAt',
    order: order as 'asc' | 'desc',
    page: page ? Number(page) : undefined,
    limit: limit ? Number(limit) : undefined,
  })

  return c.json<ApiResponse<UserDTO[]>>({ success: true, data })
})

// GET /api/auth/users/count - Get total count of users (for pagination)
usersRouter.get('/users/count', async (c) => {
  const { search, role } = c.req.query()

  const count = await getUsersCount({
    search,
    role: role as 'admin' | 'user',
  })

  return c.json<ApiResponse<{ count: number }>>({ success: true, data: { count } })
})

// GET /api/auth/users/:id - Get single user
usersRouter.get('/users/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const user = await getUserById(id)

  if (!user) {
    return c.json<ApiResponse<never>>(
      { success: false, error: 'User not found' },
      404
    )
  }

  return c.json<ApiResponse<UserDTO>>({ success: true, data: user })
})

// POST Routes

// POST /api/auth/users - Create user (admin only)
usersRouter.post('/users', async (c) => {
  const body = await c.req.json<CreateUserInput>()

  // Validate required fields
  if (!body.username || !body.password) {
    return c.json<ApiResponse<never>>(
      { success: false, error: 'username and password are required' },
      400
    )
  }

  // Validate password length
  if (body.password.length < 6) {
    return c.json<ApiResponse<never>>(
      { success: false, error: 'Password must be at least 6 characters' },
      400
    )
  }

  const data = await createUser(body)
  return c.json<ApiResponse<UserDTO>>({ success: true, data }, 201)
})

// PATCH Routes

// PATCH /api/auth/users/:id - Update user (admin only)
usersRouter.patch('/users/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const body = await c.req.json<UpdateUserInput>()

  // Validate password length if provided
  if (body.password !== undefined && body.password.length < 6) {
    return c.json<ApiResponse<never>>(
      { success: false, error: 'Password must be at least 6 characters' },
      400
    )
  }

  const data = await updateUser(id, body)
  if (!data) {
    return c.json<ApiResponse<never>>(
      { success: false, error: 'User not found' },
      404
    )
  }

  return c.json<ApiResponse<UserDTO>>({ success: true, data })
})

// DELETE Routes

// DELETE /api/auth/users/:id - Delete user (admin only)
usersRouter.delete('/users/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const deleted = await deleteUser(id)

  if (!deleted) {
    return c.json<ApiResponse<never>>(
      { success: false, error: 'User not found' },
      404
    )
  }

  return c.json<ApiResponse<{ id: number }>>({ success: true, data: { id } })
})

// Export routers and types
export { authRouter }

export type {
  LoginRequest,
  LoginResponse,
  MeResponse,
  ApiResponse,
  UserDTO,
  CreateUserInput,
  UpdateUserInput,
  UsersQueryParams,
}
