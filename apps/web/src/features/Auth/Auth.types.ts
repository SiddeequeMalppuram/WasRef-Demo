//#region web/src/features/Auth/Auth.types.ts
/**
 * This file contains TypeScript type definitions for authentication and user management (client), including:
 * - User: User information from authentication endpoints
 * - UserDTO: User data transfer object from user management endpoints
 * - LoginRequest: Login request payload
 * - LoginResponse: Login response with token and user data
 * - MeResponse: Current user information response
 * - CreateUserInput: Input type for creating new users
 * - UpdateUserInput: Input type for updating existing users
 * - UsersQueryParams: Query parameters for listing users
 * - AuthState: Authentication state
 * - ApiResponse: Standard API response wrapper
 */
//#endregion

// ============================================================================
// Authentication Types
// ============================================================================

/**
 * User information from the API.
 * Contains user details returned from login/me endpoints.
 */
export interface User {
  id: number
  username: string
  fullName: string | null
  role: string // 'admin' or 'user'
  menuGroupId: number | null // Menu group ID for routing
  idLogin: number | null // Login resource ID
  idd: number | null // Current IDD date
  idp: number | null // Current IDP date
  idCashier: number | null // Cashier resource ID
  idDepositor: number | null // Depositor resource ID
  idCustomerWork: number | null // Customer work resource ID
  idDirector: number  // Director resource ID
  idProducer: number  // Producer resource ID
}

/**
 * Login request payload.
 * Contains username and password for authentication.
 */
export interface LoginRequest {
  username: string
  password: string
}

/**
 * Login API response.
 * Contains JWT token and user information on success.
 */
export interface LoginResponse {
  success: boolean
  data?: {
    token: string // JWT authentication token
    user: User // User information
  }
  error?: string // Error message if login failed
}

/**
 * Authentication state.
 * Represents the current authentication status in the app.
 */
export interface AuthState {
  user: User | null // Currently logged in user
  token: string | null // JWT token
  isAuthenticated: boolean // Whether user is authenticated
  isLoading: boolean // Whether auth operation is in progress
}

// ============================================================================
// User Management Types
// ============================================================================

/**
 * User DTO (camelCase for API responses).
 * Used for user management operations.
 */
export interface UserDTO {
  id: number
  username: string
  fullName: string | null
  role: 'admin' | 'user'
  menuGroupId: number
  idLogin: number | null
  idCashier: number | null
  idDepositor: number | null
  idCustomerWork: number | null
  idDirector: number | null
  idProducer: number | null
  idd: number | null
  idp: number | null
  createdAt: string
  updatedAt: string
}

/**
 * Input for creating a new user.
 */
export interface CreateUserInput {
  username: string
  password: string
  fullName?: string
  role?: 'admin' | 'user'
  menuGroupId?: number
  idLogin?: number
  idCashier?: number
  idDepositor?: number
  idCustomerWork?: number
  idDirector?: number
  idProducer?: number
  idd?: number
  idp?: number
}

/**
 * Input for updating a user (all fields optional).
 */
export interface UpdateUserInput {
  username?: string
  password?: string
  fullName?: string
  role?: 'admin' | 'user'
  menuGroupId?: number
  idLogin?: number
  idCashier?: number
  idDepositor?: number
  idCustomerWork?: number
  idDirector?: number
  idProducer?: number
  idd?: number
  idp?: number
}

/**
 * Query parameters for listing users.
 */
export interface UsersQueryParams {
  search?: string
  role?: 'admin' | 'user'
  sort?: 'id' | 'username' | 'fullName' | 'role' | 'createdAt'
  order?: 'asc' | 'desc'
  page?: number
  limit?: number
}

// ============================================================================
// User Management Editor Types (AuthUser)
// ============================================================================

/**
 * UserRow - Represents a user in the editable table.
 * Contains all user fields along with editing state flags and original values for change tracking.
 */
export interface UserRow {
  id: number
  username: string
  fullName: string | null
  menuGroupId: number
  idLogin: number | null
  idCashier: number | null
  idDepositor: number | null
  idCustomerWork: number | null
  idDirector: number | null
  idProducer: number | null
  idd: number | null
  idp: number | null
  password: string | null  // Password field (null = no change, string = new password)
  isEditing: boolean
  hasChanges: boolean
  isNew: boolean
  originalUsername: string
  originalFullName: string | null
  originalMenuGroupId: number
  originalIdLogin: number | null
  originalIdCashier: number | null
  originalIdDepositor: number | null
  originalIdCustomerWork: number | null
  originalIdDirector: number | null
  originalIdProducer: number | null
  originalIdd: number | null
  originalIdp: number | null
  originalPassword: string | null
}

/**
 * UserEditState - Component state.
 * Contains all state variables for the UserEdit component.
 */
export interface UserEditState {
  users: UserRow[]
  loading: boolean
  saving: boolean
  error: string | null
  success: boolean
  validationErrors: {
    [key: string]: {
      username?: string
      menuGroupId?: string
      password?: string
    }
  }
}

/**
 * UserEditSetters - State setter functions.
 * Provides type-safe setters for all state variables.
 */
export interface UserEditSetters {
  setUsers: React.Dispatch<React.SetStateAction<UserRow[]>>
  setLoading: React.Dispatch<React.SetStateAction<boolean>>
  setSaving: React.Dispatch<React.SetStateAction<boolean>>
  setError: React.Dispatch<React.SetStateAction<string | null>>
  setSuccess: React.Dispatch<React.SetStateAction<boolean>>
  setValidationErrors: React.Dispatch<React.SetStateAction<UserEditState['validationErrors']>>
}

/**
 * Table cell styles for visual feedback.
 */
export const USER_EDIT_STYLES = {
  editedCell: 'bg-yellow-50',
  errorCell: 'bg-red-50',
  normalCell: '',
} as const
