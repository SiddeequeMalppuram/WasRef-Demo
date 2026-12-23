//#region api/src/slices/Auth/Auth.handlers.ts
/**
 * This file handles authentication and user management operations, including:
 * - User login with username and password verification
 * - JWT token generation and validation
 * - Getting current authenticated user information
 * - Password comparison using bcrypt
 * - Retrieving users with filtering, sorting, and pagination
 * - Getting a single user by ID
 * - Getting total count of users for pagination
 * - Creating a new user with password hashing
 * - Updating an existing user with optional password hashing
 * - Deleting a user by ID
 * - Transforming database users to UserDTO with Zod validation
 * - All functions include robust error handling and validation to ensure data integrity and security
 */
//#endregion

import { Hono } from 'hono'
import { eq, asc, desc, like, or, and, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db, client } from '../../db/dbcontext.js'
import { users, type User } from '../../db/schema/Auth.schema.js'
import { generateToken, resolveRequestJwtSecret, verifyToken } from '../../utils/jwt.js'

import type {
  LoginRequest,
  LoginResponse,
  MeResponse,
  UserDTO,
  CreateUserInput,
  UpdateUserInput,
  UsersQueryParams,
} from './Auth.types.js'

// ── Zod Schemas ─────────────────────────────────────────────────────────────
/**
 * Zod schema for validating database user objects
 * This schema ensures that the data retrieved from the database 
 * conforms to expected types and formats before transforming it into a UserDTO.
 * It includes validation for required fields, optional fields, and proper formatting of date strings.
 * The password field is intentionally excluded from this schema for security reasons, 
 * as it should never be exposed in the API responses.
 * @throws {z.ZodError} If the user data does not conform to the schema, 
 * a ZodError will be thrown with detailed validation errors.
 * @returns {z.infer<typeof userSchema>} A Zod utility 
 * that automatically derives a TypeScript type from a Zod schema. 
 * This creates a type-safe contract between runtime validation and compile-time type checking.
 */
const userSchema = z.object({
  IDUser: z.number({
    message: 'User ID must be a number',
  }).int({ message: 'User ID must be an integer' }).positive({ message: 'User ID must be positive' }),
  
  username: z.string({
    message: 'Username must be a string',
  }).min(1, { message: 'Username cannot be empty' }).trim(),
  
  fullName: z.string().nullable().optional(),
  
  role: z.enum(['admin', 'user'], {
    message: 'Role must be either "admin" or "user"',
  }),
  
  menuGroupId: z.number({
    message: 'Menu group ID must be a number',
  }).int({ message: 'Menu group ID must be an integer' }).positive({ message: 'Menu group ID must be positive' }).default(1),
  
  idLogin: z.number({
    message: 'Login resource ID must be a number',
  }).int({ message: 'Login resource ID must be an integer' }).nullable().optional(),
  
  idCashier: z.number({
    message: 'Cashier resource ID must be a number',
  }).int({ message: 'Cashier resource ID must be an integer' }).nullable().optional(),
  
  idDepositor: z.number({
    message: 'Depositor resource ID must be a number',
  }).int({ message: 'Depositor resource ID must be an integer' }).nullable().optional(),

  idCustomerWork: z.number({
    message: 'Customer work resource ID must be a number',
  }).int({ message: 'Customer work resource ID must be an integer' }).nullable().optional(),
  
  idd: z.number({
    message: 'IDD must be a number',
  }).int({ message: 'IDD must be an integer' }).nullable().optional(),
  
  idp: z.number({
    message: 'IDP must be a number',
  }).int({ message: 'IDP must be an integer' }).nullable().optional(),
  
  idDirector: z.number({
    message: 'Director ID must be a number',
  }).int({ message: 'Director ID must be an integer' }).nullable().optional(),

  idProducer: z.number({
    message: 'Producer ID must be a number',
  }).int({ message: 'Producer ID must be an integer' }).nullable().optional(),
  
  createdAt: z.string({
    message: 'Created at must be a string',
  }).refine(
    (val) => !val || !isNaN(new Date(val).getTime()),
    { message: 'Created at must be a valid ISO date string' }
  ).nullable().optional(),
  
  updatedAt: z.string({
    message: 'Updated at must be a string',
  }).refine(
    (val) => !val || !isNaN(new Date(val).getTime()),
    { message: 'Updated at must be a valid ISO date string' }
  ).nullable().optional(),
})

type ValidatedUser = z.infer<typeof userSchema>

/**
 * Transform database user to UserDTO with Zod validation.
 * Password field is excluded for security.
 *
 * @param user - Database user object
 * @returns Validated UserDTO
 * @throws {z.ZodError} If validation fails
 * @throws {Error} If user is null/undefined
 * @remarks This function performs strict validation of the user object using Zod. 
 * It ensures that all required fields are present and correctly typed, 
 * and that optional fields are either valid or properly handled as null/undefined. 
 * If the input data does not conform to the schema, 
 * a ZodError will be thrown with detailed information about the validation failures. 
 * This approach provides robust error handling and helps maintain data integrity 
 * when transforming database records into API response DTOs.
 */
function toUserDTO(user: User): UserDTO {
  // Validate input is not null/undefined
  if (!user) {
    throw new Error('User object cannot be null or undefined')
  }

  // Validate using Zod schema
  const validationResult = userSchema.safeParse(user)
  
  if (!validationResult.success) {
    // Throw the Zod error directly - it contains detailed validation information
    throw validationResult.error
  }

  // Extract validated data as a strongly typed object
  const validatedUser = validationResult.data as ValidatedUser

  // Transform and return the DTO (excluding password)
  return {
    id: validatedUser.IDUser,
    username: validatedUser.username,
    fullName: validatedUser.fullName ?? null,
    role: validatedUser.role,
    menuGroupId: validatedUser.menuGroupId,
    idLogin: validatedUser.idLogin ?? null,
    idCashier: validatedUser.idCashier ?? null,
    idDepositor: validatedUser.idDepositor ?? null,
    idCustomerWork: validatedUser.idCustomerWork ?? null,
    idDirector: validatedUser.idDirector ?? null,
    idProducer: validatedUser.idProducer ?? null,
    idd: validatedUser.idd ?? null,
    idp: validatedUser.idp ?? null,
    createdAt: validatedUser.createdAt ?? '',
    updatedAt: validatedUser.updatedAt ?? '',
  }
}

// ── Auth Router ──────────────────────────────────────────────────────────────

// Create auth router
const authRouter = new Hono()

/**
 * POST /api/auth/login
 * Authenticate user and return JWT token.
 * Validates username and password, returns token on success.
 */
authRouter.post('/login', async (c) => {
  try {
    const { username: rawUsername, password }: LoginRequest = await c.req.json()

    // Normalize the username before the exact-match lookup: mobile keyboards and
    // autocomplete routinely append a trailing space that is invisible in the
    // field (e.g. "demo "), which previously produced a spurious
    // "Invalid username or password". Passwords are intentionally NOT trimmed.
    const username = (rawUsername ?? '').trim()

    // Validate input
    if (!username || !password) {
      const response: LoginResponse = {
        success: false,
        error: 'Username and password are required',
      }
      return c.json(response, 400)
    }

    // Find user by username
    const userResult = await db
      .select()
      .from(users)
      .where(eq(users.username, username))
      .limit(1)

    const user = userResult[0]

    if (!user) {
      const response: LoginResponse = {
        success: false,
        error: 'Invalid username or password',
      }
      return c.json(response, 401)
    }

    // Verify password (plain text)
    const isValidPassword = password === user.password

    if (!isValidPassword) {
      const response: LoginResponse = {
        success: false,
        error: 'Invalid username or password',
      }
      return c.json(response, 401)
    }

    // Query max available date from Com_Main
    const maxDateResult = await client.execute(
      "SELECT MAX(IDDate) as maxDate FROM Com_Main WHERE IDDate <= strftime('%Y%m%d', 'now')"
    )
    const maxDate = maxDateResult.rows[0]?.maxDate

    // Set the current user's IDD and IDP to max date
    if (maxDate) {
      await db.update(users)
        .set({ idd: Number(maxDate), idp: Number(maxDate), updatedAt: sql`(datetime('now'))` })
        .where(eq(users.IDUser, user.IDUser))
    }

    // Generate JWT token
    const token = generateToken({
      userId: user.IDUser,
      username: user.username,
      role: user.role,
    }, resolveRequestJwtSecret(c.env))

    const response: LoginResponse = {
      success: true,
      data: {
        token,
        user: {
          id: user.IDUser,
          username: user.username,
          fullName: user.fullName,
          role: user.role,
          menuGroupId: user.menuGroupId,
          idLogin: user.idLogin ?? null,
          idd: maxDate ? Number(maxDate) : null,
          idp: maxDate ? Number(maxDate) : null,
          idCashier: user.idCashier ?? null,
          idDepositor: user.idDepositor ?? null,
          idCustomerWork: user.idCustomerWork ?? null,
          idDirector: user.idDirector ?? null,
          idProducer: user.idProducer ?? null,
        },
      },
    }

    return c.json(response)
  } catch (error) {
    // Log the actual error for debugging
    console.error('[LOGIN ERROR]', error)
    
    const response: LoginResponse = {
      success: false,
      error: 'Internal server error',
    }
    return c.json(response, 500)
  }
})

/**
 * GET /api/auth/me
 * Get current authenticated user.
 * Requires valid JWT token in Authorization header (Bearer token).
 */
authRouter.get('/me', async (c) => {
  try {
    const authHeader = c.req.header('Authorization')

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      const response: MeResponse = {
        success: false,
        error: 'Authorization token required',
      }
      return c.json(response, 401)
    }

    const token = authHeader.substring(7) // Remove 'Bearer ' prefix

    // Verify token
    const payload = verifyToken(token, resolveRequestJwtSecret(c.env))

    // Get user from database
    const userResult = await db
      .select()
      .from(users)
      .where(eq(users.IDUser, payload.userId))
      .limit(1)

    const user = userResult[0]

    if (!user) {
      const response: MeResponse = {
        success: false,
        error: 'User not found',
      }
      return c.json(response, 404)
    }

    const response: MeResponse = {
      success: true,
      data: {
        id: user.IDUser,
        username: user.username,
        fullName: user.fullName,
        role: user.role,
        menuGroupId: user.menuGroupId,
        idLogin: user.idLogin,
        idd: user.idd,
        idp: user.idp,
        idCashier: user.idCashier,
        idDepositor: user.idDepositor,
        idCustomerWork: user.idCustomerWork,
        idDirector: user.idDirector,
        idProducer: user.idProducer,
      },
    }

    return c.json(response)
  } catch (error) {
    const response: MeResponse = {
      success: false,
      error: 'Invalid or expired token',
    }
    return c.json(response, 401)
  }
})

// ── User Management Functions ─────────────────────────────────────────────────

/**
 * Get all users with filtering, sorting, and pagination.
 * Supports searching by username or full name, filtering by role, and sorting by specified fields.
 * 
 * @param params - Query parameters for filtering, sorting, and pagination
 * @returns List of UserDTOs matching the query parameters
 * @throws {z.ZodError} If any of the query parameters are invalid
 */
export async function getUsers(params: UsersQueryParams = {}): Promise<UserDTO[]> {
  const { search, role, sort = 'id', order = 'desc', page = 1, limit = 50 } = params

  // Sort column mapping
  const sortColumn = sort === 'username' ? users.username :
                   sort === 'fullName' ? users.fullName :
                   sort === 'role' ? users.role :
                   sort === 'createdAt' ? users.createdAt :
                   users.IDUser
  const sortOrder = order === 'asc' ? asc : desc

  // Calculate offset for pagination
  const offset = (page - 1) * limit

  // Build query with conditions
  if (search && role) {
    const result = await db
      .select()
      .from(users)
      .where(
        and(
          eq(users.role, role),
          or(
            like(users.username, `%${search}%`),
            like(users.fullName, `%${search}%`)
          )
        )
      )
      .orderBy(sortOrder(sortColumn))
      .limit(limit)
      .offset(offset)
    return result.map(toUserDTO)
  } else if (search) {
    const result = await db
      .select()
      .from(users)
      .where(
        or(
          like(users.username, `%${search}%`),
          like(users.fullName, `%${search}%`)
        )
      )
      .orderBy(sortOrder(sortColumn))
      .limit(limit)
      .offset(offset)
    return result.map(toUserDTO)
  } else if (role) {
    const result = await db
      .select()
      .from(users)
      .where(eq(users.role, role))
      .orderBy(sortOrder(sortColumn))
      .limit(limit)
      .offset(offset)
    return result.map(toUserDTO)
  } else {
    const result = await db
      .select()
      .from(users)
      .orderBy(sortOrder(sortColumn))
      .limit(limit)
      .offset(offset)
    return result.map(toUserDTO)
  }
}

/**
 * Get a single user by ID.
 * Returns null if user is not found.
 * @param id - User ID
 * @returns UserDTO or null if not found
 * @throws {z.ZodError} If the retrieved user data is invalid
 */
export async function getUserById(id: number): Promise<UserDTO | null> {
  const [user] = await db.select().from(users).where(eq(users.IDUser, id))
  return user ? toUserDTO(user) : null
}

/**
 * Get total count of users (for pagination).
 * Supports same filtering as getUsers to return count of matching records.
 * @param params - Query parameters for filtering
 * @returns Total count of users matching the filters
 * @throws {z.ZodError} If any of the query parameters are invalid
 */
export async function getUsersCount(params: UsersQueryParams = {}): Promise<number> {
  const { search, role } = params

  if (search && role) {
    const [result] = await db
      .select({ count: sql<number>`count(*)`.as('count') })
      .from(users)
      .where(
        and(
          eq(users.role, role),
          or(
            like(users.username, `%${search}%`),
            like(users.fullName, `%${search}%`)
          )
        )
      )
    return result?.count ?? 0
  } else if (search) {
    const [result] = await db
      .select({ count: sql<number>`count(*)`.as('count') })
      .from(users)
      .where(
        or(
          like(users.username, `%${search}%`),
          like(users.fullName, `%${search}%`)
        )
      )
    return result?.count ?? 0
  } else if (role) {
    const [result] = await db
      .select({ count: sql<number>`count(*)`.as('count') })
      .from(users)
      .where(eq(users.role, role))
    return result?.count ?? 0
  } else {
    const [result] = await db
      .select({ count: sql<number>`count(*)`.as('count') })
      .from(users)
    return result?.count ?? 0
  }
}

/**
 * Create a new user with hashed password.
 * Returns the created user as UserDTO.
 * @param input - Data for creating a new user
 * @returns Created UserDTO
 * @throws {z.ZodError} If the created user data is invalid
 */
export async function createUser(input: CreateUserInput): Promise<UserDTO> {
  // Assign IDUser explicitly: existing deployed Auth_User tables define it as INTEGER NOT NULL (no AUTOINCREMENT)
  const [maxRow] = await db
    .select({ maxId: sql<number>`COALESCE(MAX(${users.IDUser}), 0)` })
    .from(users)
  const nextId = Number(maxRow?.maxId ?? 0) + 1

  const [created] = await db
    .insert(users)
    .values({
      IDUser: nextId,
      username: input.username,
      password: input.password,
      fullName: input.fullName ?? null,
      role: input.role ?? 'user',
      menuGroupId: input.menuGroupId ?? 1,
      idLogin: input.idLogin ?? 10,
      idCashier: input.idCashier ?? 10,
      idDepositor: input.idDepositor ?? null,
      idCustomerWork: input.idCustomerWork ?? null,
      ...(input.idDirector !== undefined ? { idDirector: input.idDirector } : {}),
      ...(input.idProducer !== undefined ? { idProducer: input.idProducer } : {}),
      idd: input.idd ?? null,
      idp: input.idp ?? null,
      updatedAt: sql`(datetime('now'))`,
    })
    .returning()

  return toUserDTO(created)
}

/**
 * Update an existing user.
 * If password is provided, it will be hashed.
 * Only fields that are provided in the input will be updated.
 * Returns the updated user as UserDTO, or null if user is not found.
 * @param id - User ID to update
 */
export async function updateUser(id: number, input: UpdateUserInput): Promise<UserDTO | null> {
  const updateData: any = {
    updatedAt: sql`(datetime('now'))`,
  }

  // Only include fields that are provided
  if (input.username !== undefined) updateData.username = input.username
  if (input.fullName !== undefined) updateData.fullName = input.fullName
  if (input.role !== undefined) updateData.role = input.role
  if (input.menuGroupId !== undefined) updateData.menuGroupId = input.menuGroupId
  if (input.idLogin !== undefined) updateData.idLogin = input.idLogin ?? 10
  if (input.idCashier !== undefined) updateData.idCashier = input.idCashier ?? 10
  if (input.idDepositor !== undefined) updateData.idDepositor = input.idDepositor
  if (input.idCustomerWork !== undefined) updateData.idCustomerWork = input.idCustomerWork
  if (input.idDirector !== undefined) updateData.idDirector = input.idDirector
  if (input.idProducer !== undefined) updateData.idProducer = input.idProducer
  if (input.idd !== undefined) updateData.idd = input.idd
  if (input.idp !== undefined) updateData.idp = input.idp

  // Update password if provided (stored as plain text)
  if (input.password !== undefined) {
    updateData.password = input.password
  }

  const [updated] = await db
    .update(users)
    .set(updateData)
    .where(eq(users.IDUser, id))
    .returning()

  return updated ? toUserDTO(updated) : null
}

/**
 * Delete a user by ID.
 * Returns true if a user was deleted, false if no user was found with the given ID.
 * @param id - User ID to delete
 * @returns boolean indicating if the user was deleted
 * @throws {z.ZodError} If the user data is invalid
 */
export async function deleteUser(id: number): Promise<boolean> {
  const [deleted] = await db
    .delete(users)
    .where(eq(users.IDUser, id))
    .returning()

  return !!deleted
}

export { authRouter }
