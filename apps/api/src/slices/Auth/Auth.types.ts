//#region api/src/slices/Auth/Auth.types.ts
/**
 * This file contains TypeScript type definitions for authentication and user management, including:
 * - LoginRequest  : Login request payload with username and password
 * - LoginResponse : Login response with JWT token and user data
 * - MeResponse    : Current user information response with user details
 * - UserDTO       : Data transfer object for user responses
 * - CreateUserInput: Input type for creating new users
 * - UpdateUserInput: Input type for updating existing users
 * - UsersQueryParams: Query parameters for listing users
 * - ApiResponse   : Standard API response wrapper
 */
//#endregion

// Auth Types

export interface LoginRequest {
  username: string
  password: string
}

export interface LoginResponse {
  success: boolean
  data?: {
    token: string // JWT authentication token
    user: {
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
      idDirector: number | null // Director resource ID
      idProducer: number | null // Producer resource ID
    }
  }
  error?: string // Error message if login failed
}

export interface MeResponse {
  success: boolean
  data?: {
    id: number
    username: string
    fullName: string | null
    role: string
    menuGroupId: number | null // Menu group ID for routing
    idLogin: number | null // Login resource ID
    idd: number | null // Current IDD date
    idp: number | null // Current IDP date
    idCashier: number | null // Cashier resource ID
    idDepositor: number | null // Depositor resource ID
    idCustomerWork: number | null // Customer work resource ID
    idDirector: number | null // Director resource ID
    idProducer: number | null // Producer resource ID
  }
  error?: string // Error message if token is invalid
}

// User Management Types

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

export interface UsersQueryParams {
  search?: string
  role?: 'admin' | 'user'
  sort?: 'id' | 'username' | 'fullName' | 'role' | 'createdAt'
  order?: 'asc' | 'desc'
  page?: number
  limit?: number
}


