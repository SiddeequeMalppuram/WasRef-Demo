//#region web/src/features/Auth/index.ts
/**
 * This file provides an index for all Auth-related features.
 * It allows for easy imports and better organization of Auth components.
 * AuthUser (user management editor) is now co-located here as a sub-feature.
 */
//#endregion

// ── AuthUser sub-feature (user management editor) ──────────────────────────────

export { UserEdit } from './AuthUser'

// ── Auth components ─────────────────────────────────────────────────────────────

export { Login } from './login/Login'

// ── Auth store ──────────────────────────────────────────────────────────────────

export { useAuthStore } from './Auth.store'

// ── Auth + User Management API ──────────────────────────────────────────────────

export { login, getCurrentUser, getUsers, createUser, updateUser, deleteUser, getUsersCount, getUser } from './Auth.api'

// ── Auth + User Management Types ────────────────────────────────────────────────

export type {
  User,
  LoginRequest,
  LoginResponse,
  AuthState,
  UserDTO,
  CreateUserInput,
  UpdateUserInput,
  UsersQueryParams,
  UserRow,
  UserEditState,
  UserEditSetters,
} from './Auth.types'

export type { ApiResponse } from '@/core/lib/Aib.types'

// ── AuthUser constants ──────────────────────────────────────────────────────────

export { USER_EDIT_STYLES } from './Auth.types'
