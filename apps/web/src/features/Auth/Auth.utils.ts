//#region web/src/features/Auth/Auth.utils.ts
/**
 * This file provides helper functions for user management operations, including:
 * - Data loading and change detection
 * - CRUD operations (add, delete, update, cancel)
 * - Validation functions for username and password
 * - Save operations with error handling
 */
//#endregion

import { getUsers, createUser, updateUser } from './Auth.api'
import type { UserRow, UserEditSetters, UserEditState } from './Auth.types'

// ── Change Detection ─────────────────────────────────────────────────────────────

/**
 * Check if there are any unsaved changes across all users.
 * This checks the hasChanges flag for users to enable/disable "Save Changes" button.
 */
export function hasUnsavedChanges(users: UserRow[]): boolean {
  return users.some((u) => u.hasChanges)
}

// ── Data Loading ────────────────────────────────────────────────────────────────

/**
 * Load all users from the API on mount and after saving changes.
 * Transforms API response into UserRow format with editing state and original values.
 */
export async function loadData(
  setLoading: UserEditSetters['setLoading'],
  setError: UserEditSetters['setError'],
  setUsers: UserEditSetters['setUsers']
) {
  try {
    setLoading(true)
    setError(null)
    const usersData = await getUsers()

    // Transform to UserRow format with editing state and original values
    setUsers(
      usersData.map((user) => ({
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        menuGroupId: user.menuGroupId,
        idLogin: user.idLogin,
        idCashier: user.idCashier,
        idDepositor: user.idDepositor,
        idCustomerWork: user.idCustomerWork,
        idDirector: user.idDirector,
        idProducer: user.idProducer,
        idd: user.idd,
        idp: user.idp,
        password: null, // Password is never loaded from API
        isEditing: false,
        hasChanges: false,
        isNew: false,
        originalUsername: user.username,
        originalFullName: user.fullName,
        originalMenuGroupId: user.menuGroupId,
        originalIdLogin: user.idLogin,
        originalIdCashier: user.idCashier,
        originalIdDepositor: user.idDepositor,
        originalIdCustomerWork: user.idCustomerWork,
        originalIdDirector: user.idDirector,
        originalIdProducer: user.idProducer,
        originalIdd: user.idd,
        originalIdp: user.idp,
        originalPassword: null,
      }))
    )
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Failed to load users')
  } finally {
    setLoading(false)
  }
}

// ── CRUD Operations ──────────────────────────────────────────────────────────────

/**
 * Add a new user row to the table with default values.
 * The new user will be marked as isNew and isEditing for immediate editing.
 */
export function addNewUser(users: UserRow[], setUsers: UserEditSetters['setUsers']) {
  const newId = Math.max(0, ...users.map((u) => u.id)) + 1
  const newUser: UserRow = {
    id: newId,
    username: '',
    fullName: '',
    menuGroupId: 1,
    idLogin: null,
    idCashier: null,
    idDepositor: null,
    idCustomerWork: null,
    idDirector: null,
    idProducer: null,
    idd: null,
    idp: null,
    password: '', // Required for new users
    isEditing: true,
    hasChanges: true,
    isNew: true,
    originalUsername: '',
    originalFullName: '',
    originalMenuGroupId: 1,
    originalIdLogin: null,
    originalIdCashier: null,
    originalIdDepositor: null,
    originalIdCustomerWork: null,
    originalIdDirector: null,
    originalIdProducer: null,
    originalIdd: null,
    originalIdp: null,
    originalPassword: '',
  }
  setUsers([...users, newUser])
}

/**
 * Delete a user by ID.
 * Removes the user from the users array.
 * Note: Actual deletion from the API would be done in saveChanges if needed
 */
export function deleteUser(id: number, setUsers: UserEditSetters['setUsers'], setValidationErrors: UserEditSetters['setValidationErrors']) {
  setUsers((prev) => prev.filter((u) => u.id !== id))
  // Clear validation errors for this user
  setValidationErrors((prev) => {
    const newErrors = { ...prev }
    delete newErrors[`user-${id}`]
    return newErrors
  })
}

/**
 * Toggle edit mode for a user.
 * When entering edit mode, sets isEditing to true.
 * When exiting edit mode without saving, cancels changes.
 */
export function toggleUserEdit(id: number, setUsers: UserEditSetters['setUsers']) {
  setUsers((prev) =>
    prev.map((u) => {
      if (u.id === id) {
        return { ...u, isEditing: !u.isEditing }
      }
      return u
    })
  )
}

/**
 * Handle field value changes for a user with validation.
 * Updates the field value and marks the user as having changes.
 * Also validates the field and updates validation errors.
 */
export function handleUserFieldChange(
  id: number,
  field: keyof UserRow,
  value: string | number | null,
  users: UserRow[],
  setUsers: UserEditSetters['setUsers'],
  setValidationErrors: UserEditSetters['setValidationErrors']
) {
  setUsers((prev) =>
    prev.map((u) => {
      if (u.id === id) {
        const newValue = value as string | number | null
        const hasChanges =
          field === 'password'
            ? newValue !== u.originalPassword
            : newValue !== u[`original${field.charAt(0).toUpperCase() + field.slice(1)}` as keyof UserRow]

        return { ...u, [field]: newValue, hasChanges: u.hasChanges || hasChanges }
      }
      return u
    })
  )

  // Validate the field and update validation errors
  const user = users.find((u) => u.id === id)
  if (!user) return

  let error: string | undefined

  if (field === 'username') {
    error = validateUsername(value as string)
  } else if (field === 'password') {
    error = validatePassword(value as string, user.isNew)
  }

  setValidationErrors((prev) => {
    const newErrors = { ...prev }
    const userErrors = { ...newErrors[`user-${id}`] }

    if (error) {
      userErrors[field as keyof typeof userErrors] = error
    } else {
      delete userErrors[field as keyof typeof userErrors]
    }

    if (Object.keys(userErrors).length === 0) {
      delete newErrors[`user-${id}`]
    } else {
      newErrors[`user-${id}`] = userErrors
    }

    return newErrors
  })
}

/**
 * Cancel edit mode for a user and revert changes.
 * Resets all fields to their original values and exits edit mode.
 */
export function cancelUserEdit(id: number, setUsers: UserEditSetters['setUsers']) {
  setUsers((prev) =>
    prev.map((u) => {
      if (u.id === id) {
        return {
          ...u,
          username: u.originalUsername,
          fullName: u.originalFullName,
          menuGroupId: u.originalMenuGroupId,
          idLogin: u.originalIdLogin,
          idCashier: u.originalIdCashier,
          idDepositor: u.originalIdDepositor,
          idCustomerWork: u.originalIdCustomerWork,
          idDirector: u.originalIdDirector,
          idProducer: u.originalIdProducer,
          idd: u.originalIdd,
          idp: u.originalIdp,
          password: u.originalPassword,
          isEditing: false,
          hasChanges: false,
        }
      }
      return u
    })
  )
}

// ── Validation Functions ─────────────────────────────────────────────────────────

/**
 * Validate username field.
 * Returns error message if invalid, undefined if valid.
 */
export function validateUsername(username: string): string | undefined {
  if (!username?.trim()) {
    return 'Username is required'
  }
  if (username.length < 3) {
    return 'Username must be at least 3 characters'
  }
  return undefined
}

/**
 * Validate password field.
 * Returns error message if invalid, undefined if valid.
 * For new users, password is required. For existing users, it's optional.
 */
export function validatePassword(password: string | null, isNew: boolean): string | undefined {
  if (isNew && (!password || password.trim() === '')) {
    return 'Password is required for new users'
  }
  if (password && password.length > 0 && password.length < 6) {
    return 'Password must be at least 6 characters'
  }
  return undefined
}

// ── Save Operations ─────────────────────────────────────────────────────────────

/**
 * Validate all users.
 * Checks all users for validation errors and updates the validationErrors state.
 * Returns true if all users are valid, false otherwise.
 */
export function validateAll(
  users: UserRow[],
  setValidationErrors: UserEditSetters['setValidationErrors']
): boolean {
  const errors: UserEditState['validationErrors'] = {}

  for (const user of users) {
    const userErrors: { username?: string; menuGroupId?: string; password?: string } = {}

    const usernameError = validateUsername(user.username)
    if (usernameError) userErrors.username = usernameError

    const passwordError = validatePassword(user.password, user.isNew)
    if (passwordError) userErrors.password = passwordError

    if (!user.menuGroupId || user.menuGroupId < 1) {
      userErrors.menuGroupId = 'Menu group is required'
    }

    if (Object.keys(userErrors).length > 0) {
      errors[`user-${user.id}`] = userErrors
    }
  }

  setValidationErrors(errors)
  return Object.keys(errors).length === 0
}

/**
 * Save all changes to the API.
 * Creates new users, updates existing users, and deletes users marked for deletion.
 * Handles loading, error, and success states.
 */
export async function saveChanges(
  users: UserRow[],
  setSaving: UserEditSetters['setSaving'],
  setError: UserEditSetters['setError'],
  setSuccess: UserEditSetters['setSuccess'],
  handleValidateAll: () => boolean,
  handleLoadData: () => void
) {
  // Validate all users before saving
  if (!handleValidateAll()) {
    setError('Please fix validation errors before saving')
    return
  }

  try {
    setSaving(true)
    setError(null)
    setSuccess(false)

    // Save each user with changes
    for (const user of users) {
      if (user.isNew) {
        // Create new user
        await createUser({
          username: user.username,
          password: user.password || '',
          fullName: user.fullName || undefined,
          menuGroupId: user.menuGroupId,
          idLogin: user.idLogin || undefined,
          idCashier: user.idCashier || undefined,
          idDepositor: user.idDepositor || undefined,
          idCustomerWork: user.idCustomerWork || undefined,
          idDirector: user.idDirector || undefined,
          idProducer: user.idProducer || undefined,
          idd: user.idd || undefined,
          idp: user.idp || undefined,
        })
      } else if (user.hasChanges) {
        // Update existing user
        const updateData: any = {
          username: user.username,
          fullName: user.fullName,
          menuGroupId: user.menuGroupId,
          idLogin: user.idLogin,
          idCashier: user.idCashier,
          idDepositor: user.idDepositor,
          idCustomerWork: user.idCustomerWork,
          idDirector: user.idDirector,
          idProducer: user.idProducer,
          idd: user.idd,
          idp: user.idp,
        }

        // Only include password if it has a value
        if (user.password && user.password.trim() !== '') {
          updateData.password = user.password
        }

        await updateUser(user.id, updateData)
      }
    }

    setSuccess(true)
    // Reload data to get the updated users
    handleLoadData()
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Failed to save changes')
  } finally {
    setSaving(false)
  }
}
