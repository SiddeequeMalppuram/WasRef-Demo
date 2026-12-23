//#region web/src/features/Auth/AuthUser/AuthUserModel.tsx
/**
 * This component serves as a user management editor with inline table editing.
 *
 * Admins can view, edit, and save changes to multiple users in a table format.
 * Key features:
 * - Inline editable table cells for all user fields
 * - Add new users with inline editing
 * - Delete users
 * - Real-time validation feedback
 * - Visual indicators for edited fields
 * - Bulk save functionality
 * - Password field (required for new users, optional for existing users)
 */
//#endregion

import { Fragment, useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, Pencil, Eye, EyeOff } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card'
import { Input } from '../../../components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select'
import { AibPageHeader } from '../../../core/AibComponents/AibPageHeader'
import { AibCardError, AibCardSuccess } from '../../../core/AibComponents/AibCard'
import { AibButton, AibButtonSave, AibButtonRefresh, AibButtonCheckW7, AibButtonXW7, AibButtonPlusSM } from '../../../core/AibComponents/AibButton'
import type { UserRow } from '../Auth.types'
import { USER_EDIT_STYLES } from '../Auth.types'
import {
  loadData,
  addNewUser,
  toggleUserEdit,
  handleUserFieldChange,
  cancelUserEdit,
  validateAll,
  saveChanges,
  hasUnsavedChanges,
} from '../Auth.utils'
import { getSwMenuGroups } from '../../Sw/Sw.api'
import { getComResources } from '../../Com/Resources/Resources.api'
import type { ComResourceDTO } from '../../Com/Resources/Resources.types'
import { getIDMain } from '../../Work/Work.api'

// ── Local types ────────────────────────────────────────────────────────────────
interface IDMainItem { IDDate: number; WDay: string; Month: string; SDate: string }

// Main component: Renders user management editor with inline table editing
// Handles all state management, data loading, validation, and saving logic for user management
export function UserEdit() {
  // State for users
  const [users, setUsers] = useState<UserRow[]>([])
  // Loading state for initial data fetch and during save operation
  const [loading, setLoading] = useState(true)
  // Saving state to indicate when save operation is in progress and disable inputs accordingly
  const [saving, setSaving] = useState(false)
  // Error state to capture and display any errors that occur during data loading or saving operations
  const [error, setError] = useState<string | null>(null)
  // Success state to indicate when changes have been successfully saved, allowing for user feedback such as a success message or visual confirmation
  const [success, setSuccess] = useState(false)
  // Menu groups for dropdown selection
  const [menuGroups, setMenuGroups] = useState<Array<{ id: number; name: string; sortOrder: number; href: string | null }>>([])
  // Resources for role-based dropdown selections
  const [loginResources, setLoginResources] = useState<ComResourceDTO[]>([])
  const [cashierResources, setCashierResources] = useState<ComResourceDTO[]>([])
  const [depositorResources, setDepositorResources] = useState<ComResourceDTO[]>([])
  const [directorResources, setDirectorResources] = useState<ComResourceDTO[]>([])
  const [producerResources, setProducerResources] = useState<ComResourceDTO[]>([])
  // IDMain data for IDD/IDP dropdowns (from Work_IDMainFinal view)
  const [idMainData, setIdMainData] = useState<IDMainItem[]>([])
  // Validation errors state to store validation error messages for users
  const [validationErrors, setValidationErrors] = useState<{
    [key: string]: {
      username?: string
      menuGroupId?: string
      password?: string
    }
  }>({})
  // Track which user rows have their password visible
  const [visiblePasswords, setVisiblePasswords] = useState<Set<number | string>>(new Set())
  // Toggle password visibility for all rows currently in edit mode
  const toggleAllPasswords = () => {
    setVisiblePasswords((prev) => {
      const editingIds = users.filter((u) => u.isEditing).map((u) => u.id)
      const allVisible = editingIds.length > 0 && editingIds.every((id) => prev.has(id))
      const next = new Set(prev)
      if (allVisible) {
        editingIds.forEach((id) => next.delete(id))
      } else {
        editingIds.forEach((id) => next.add(id))
      }
      return next
    })
  }

  // Load users, menu groups, and all resources on mount
  useEffect(() => {
    loadData(setLoading, setError, setUsers)
    loadMenuGroups()
    loadAllResources()
    loadIdMainData()
  }, [])

  // Load menu groups from API
  const loadMenuGroups = async () => {
    try {
      const groups = await getSwMenuGroups()
      setMenuGroups(groups)
    } catch (err) {
      console.error('Failed to load menu groups:', err)
    }
  }

  // Load all resources from API and derive filtered lists for role-based lookups
  const loadAllResources = async () => {
    try {
      const resources = await getComResources()
      const sorted = [...resources].sort((a, b) => a.resourceName.localeCompare(b.resourceName))
      setLoginResources(sorted.filter((resource) => resource.Login === 1))
      setCashierResources(sorted.filter((resource) => resource.Cashier === 1))
      setDepositorResources(sorted.filter((resource) => resource.Depositor === 1))
      setDirectorResources(sorted.filter((resource) => resource.Director === 1))
      setProducerResources(sorted.filter((resource) => resource.Producer === 1))
    } catch (err) {
      console.error('Failed to load resources:', err)
    }
  }

  // Load IDMain data (dates with SDate display) from API for IDD/IDP lookups
  const loadIdMainData = async () => {
    try {
      const data = await getIDMain()
      // Convert IDDate string to number (API returns string, but IDD/IDP columns are INTEGER)
      setIdMainData(data.map((item) => ({ ...item, IDDate: Number(item.IDDate) })) as IDMainItem[])
    } catch (err) {
      console.error('Failed to load IDMain data:', err)
    }
  }

  // Wrapper functions that connect imported helper functions with component state

  // Load data from server
  const handleLoadData = () => loadData(setLoading, setError, setUsers)

  // Add new user
  const handleAddNewUser = () => addNewUser(users, setUsers)

  // Toggle edit mode for user
  const handleToggleUserEdit = (id: number) => toggleUserEdit(id, setUsers)

  // Handle field value changes for user with validation
  const handleUserFieldChangeWrapper = (id: number, field: keyof UserRow, value: string | number | null) =>
    handleUserFieldChange(id, field, value, users, setUsers, setValidationErrors)

  // Cancel edit mode for user and revert changes
  const handleCancelUserEdit = (id: number) => cancelUserEdit(id, setUsers)

  // Navigation hook for routing to other pages
  const navigate = useNavigate()

  // Validation and save functions that are called when user clicks "Save Changes". They validate all users and then save if validation passes.
  const handleValidateAll = () => validateAll(users, setValidationErrors)
  const handleSaveChanges = () => saveChanges(users, setSaving, setError, setSuccess, handleValidateAll, handleLoadData)

  // Computed property: Check if there are any unsaved changes across all users to enable/disable "Save Changes" button and show a warning message if there are unsaved changes.
  const unsavedChanges = hasUnsavedChanges(users)

  // Render loading state with a spinner while data is being fetched from server
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        {/* Icon for Loading */}
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  // Main render: Header, messages, table, and footer actions for managing users
  return (
    // Container with max width, centered, and padding with vertical spacing between sections
    <div className="max-w-7xl mx-auto p-6 space-y-6 bg-blue-950">
      <AibPageHeader
        title="Edit Users"
        description="Manage all users in one place with inline editing"
      />

      {/* AibCard for  Error */}
      {error && <AibCardError error={error} />}

      {/* AibCard for  Success */}
      {success && <AibCardSuccess />}

      {/* Main editable table */}
      {/* Card for All Users */}
      <Card className="bg-white rounded-2xl shadow-sm mx-3">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>All Users ({users.length})</CardTitle>
            <div className="flex items-center gap-1">
              {/* AibButton for  Save */}
              <AibButtonSave
                onClick={handleSaveChanges}
                saving={saving}
                hasUnsavedChanges={unsavedChanges}
              />
              {/* AibButton for  Refresh */}
              <AibButtonRefresh onClick={handleLoadData} loading={loading} />
              {/* AibButton for  Edit Resources */}
              <AibButton onClick={() => navigate('/dashboard/resources-edit')} leftIcon={<Pencil className="h-4 w-4" />}>
                Edit Resources
              </AibButton>
              {/* AibButton for  Add */}
              <AibButtonPlusSM onClick={handleAddNewUser} />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Table with inline editing */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b bg-muted/50">
                  {/* Table Headers */}
                  <th className="text-left px-2 py-1.5 font-semibold text-sm">Actions</th>
                  <th className="text-left px-2 py-1.5 font-semibold text-sm">Username</th>
                  <th className="text-left px-2 py-1.5 font-semibold text-sm">Full Name</th>
                  {/* Table Header for  Password */}
                  <th
                    className="text-left px-2 py-1.5 font-semibold text-sm cursor-pointer select-none min-w-[140px]"
                    onDoubleClick={toggleAllPasswords}
                    title="Double-click to show/hide passwords for all rows in edit mode"
                  >
                    Password
                  </th>
                  <th className="text-left px-2 py-1.5 font-semibold text-sm">Menu Group</th>
                  <th className="text-left px-2 py-1.5 font-semibold text-sm">IDLogin</th>
                  <th className="text-left px-2 py-1.5 font-semibold text-sm">IDCashier</th>
                  <th className="text-left px-2 py-1.5 font-semibold text-sm">IDDepositor</th>
                  <th className="text-left px-2 py-1.5 font-semibold text-sm">IDD</th>
                  <th className="text-left px-2 py-1.5 font-semibold text-sm">IDP</th>
                  <th className="text-left px-2 py-1.5 font-semibold text-sm">IDDirector</th>
                  <th className="text-left px-2 py-1.5 font-semibold text-sm">IDProducer</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => {
                  const userErrors = validationErrors[`user-${user.id}`] || {}
                  const isEdited = user.hasChanges && !user.isEditing

                  return (
                    <Fragment key={user.id}>
                      <tr className="border-b hover:bg-muted/30">
                        {/* Actions */}
                        <td className="px-2 py-1.5">
                          <div className="flex items-center gap-2">
                            {user.isEditing ? (
                              <>
                                {/* AibButton for  Confirm */}
                                <AibButtonCheckW7 onClick={() => handleToggleUserEdit(user.id)} />
                                {/* AibButton for  Cancel */}
                                <AibButtonXW7 onClick={() => handleCancelUserEdit(user.id)} />
                              </>
                            ) : (
                              <>
                                {/* AibButton for Edit Toggle */}
                                <AibButtonCheckW7 onClick={() => handleToggleUserEdit(user.id)} />
                              </>
                            )}
                          </div>
                        </td>

                        {/* Username */}
                        <td className={`px-2 py-1.5 ${isEdited ? USER_EDIT_STYLES.editedCell : ''}`}>
                          {user.isEditing ? (
                            // Input for  Enter username
                                                        <Input
                              type="text"
                              value={user.username}
                              onChange={(e) => handleUserFieldChangeWrapper(user.id, 'username', e.target.value)}
                              placeholder="Enter username"
                              disabled={saving}
                              className={userErrors.username ? 'border-red-500' : ''}
                            />
                          ) : (
                            <span>{user.username}</span>
                          )}
                          {userErrors.username && (
                            <div className="text-red-500 text-xs mt-1">{userErrors.username}</div>
                          )}
                        </td>

                        {/* Full Name */}
                        <td className={`px-2 py-1.5 ${isEdited ? USER_EDIT_STYLES.editedCell : ''}`}>
                          {user.isEditing ? (
                            // Input for  Enter full name
                                                        <Input
                              type="text"
                              value={user.fullName || ''}
                              onChange={(e) => handleUserFieldChangeWrapper(user.id, 'fullName', e.target.value || null)}
                              placeholder="Enter full name"
                              disabled={saving}
                            />
                          ) : (
                            <span>{user.fullName || '-'}</span>
                          )}
                        </td>

                        {/* Password */}
                        <td className={`px-2 py-1.5 min-w-[140px] ${isEdited ? USER_EDIT_STYLES.editedCell : ''}`}>
                          {user.isEditing ? (
                            <div className="relative min-w-[120px]">
                              {/* Input for  current */}
                              <Input
                                type={visiblePasswords.has(user.id) ? 'text' : 'password'}
                                value={user.password || ''}
                                onChange={(e) => handleUserFieldChangeWrapper(user.id, 'password', e.target.value || null)}
                                placeholder={user.isNew ? 'Enter password (required)' : 'Leave blank to keep current'}
                                disabled={saving}
                                className={userErrors.password ? 'border-red-500 pr-10' : 'pr-10'}
                              />
                              {/* Button for  Toggle password visibility */}
                              <button
                                type="button"
                                onClick={() =>
                                  setVisiblePasswords((prev) => {
                                    const next = new Set(prev)
                                    if (next.has(user.id)) {
                                      next.delete(user.id)
                                    } else {
                                      next.add(user.id)
                                    }
                                    return next
                                  })
                                }
                                className={`absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded-md transition-colors ${
                                  visiblePasswords.has(user.id)
                                    ? 'text-primary bg-primary/10 hover:bg-primary/20'
                                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                                }`}
                                tabIndex={-1}
                                aria-label={visiblePasswords.has(user.id) ? 'Hide password' : 'Show password'}
                              >
                                {visiblePasswords.has(user.id) ? <Eye size={18} /> : <EyeOff size={18} />}
                              </button>
                            </div>
                          ) : (
                            <span className="text-muted-foreground text-sm">••••••••</span>
                          )}
                          {userErrors.password && (
                            <div className="text-red-500 text-xs mt-1">{userErrors.password}</div>
                          )}
                        </td>

                        {/* Menu Group */}
                        <td className={`px-2 py-1.5 ${isEdited ? USER_EDIT_STYLES.editedCell : ''}`}>
                          {user.isEditing ? (
                            // Select for Menu Group
                            <Select
                              value={user.menuGroupId.toString()}
                              onValueChange={(value) => handleUserFieldChangeWrapper(user.id, 'menuGroupId', Number(value))}
                              disabled={saving}
                            >
                              <SelectTrigger className={userErrors.menuGroupId ? 'border-red-500' : ''}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {menuGroups.map((group) => (
                                  <SelectItem key={group.id} value={group.id.toString()}>
                                    {group.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <span>{menuGroups.find((g) => g.id === user.menuGroupId)?.name || '-'}</span>
                          )}
                          {userErrors.menuGroupId && (
                            <div className="text-red-500 text-xs mt-1">{userErrors.menuGroupId}</div>
                          )}
                        </td>

                        {/* IDLogin */}
                        <td className={`px-2 py-1.5 ${isEdited ? USER_EDIT_STYLES.editedCell : ''}`}>
                          {user.isEditing ? (
                            // Select for Login
                            <Select
                              value={user.idLogin?.toString() ?? '0'}
                              onValueChange={(value) => handleUserFieldChangeWrapper(user.id, 'idLogin', value === '0' ? null : Number(value))}
                              disabled={saving}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select login resource" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="0">— None —</SelectItem>
                                {loginResources.map((resource) => (
                                  <SelectItem key={resource.idResources} value={resource.idResources.toString()}>
                                    {resource.resourceName}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <span>{loginResources.find((resource) => resource.idResources === user.idLogin)?.resourceName || '-'}</span>
                          )}
                        </td>

                        {/* IDCashier */}
                        <td className={`px-2 py-1.5 ${isEdited ? USER_EDIT_STYLES.editedCell : ''}`}>
                          {user.isEditing ? (
                            // Select for Cashier
                            <Select
                              value={user.idCashier?.toString() ?? '0'}
                              onValueChange={(value) => handleUserFieldChangeWrapper(user.id, 'idCashier', value === '0' ? null : Number(value))}
                              disabled={saving}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select cashier resource" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="0">— None —</SelectItem>
                                {cashierResources.map((resource) => (
                                  <SelectItem key={resource.idResources} value={resource.idResources.toString()}>
                                    {resource.resourceName}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <span>{cashierResources.find((resource) => resource.idResources === user.idCashier)?.resourceName || '-'}</span>
                          )}
                        </td>

                        {/* IDDepositor */}
                        <td className={`px-2 py-1.5 ${isEdited ? USER_EDIT_STYLES.editedCell : ''}`}>
                          {user.isEditing ? (
                            // Select for Depositor
                            <Select
                              value={user.idDepositor?.toString() ?? '0'}
                              onValueChange={(value) => handleUserFieldChangeWrapper(user.id, 'idDepositor', value === '0' ? null : Number(value))}
                              disabled={saving}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select depositor resource" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="0">— None —</SelectItem>
                                {depositorResources.map((resource) => (
                                  <SelectItem key={resource.idResources} value={resource.idResources.toString()}>
                                    {resource.resourceName}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <span>{depositorResources.find((resource) => resource.idResources === user.idDepositor)?.resourceName || '-'}</span>
                          )}
                        </td>

                        {/* IDD */}
                        <td className={`px-2 py-1.5 ${isEdited ? USER_EDIT_STYLES.editedCell : ''}`}>
                          {user.isEditing ? (
                            // Select for IDD
                            <Select
                              value={user.idd?.toString() ?? '0'}
                              onValueChange={(value) => handleUserFieldChangeWrapper(user.id, 'idd', value === '0' ? null : Number(value))}
                              disabled={saving}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select date" />
                              </SelectTrigger>
                              <SelectContent className="max-h-72">
                                <SelectItem value="0">— None —</SelectItem>
                                {idMainData.map((item) => (
                                  <SelectItem key={item.IDDate} value={item.IDDate.toString()}>
                                    {item.SDate}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <span>{idMainData.find((item) => item.IDDate === user.idd)?.SDate || '-'}</span>
                          )}
                        </td>

                        {/* IDP */}
                        <td className={`px-2 py-1.5 ${isEdited ? USER_EDIT_STYLES.editedCell : ''}`}>
                          {user.isEditing ? (
                            // Select for IDP
                            <Select
                              value={user.idp?.toString() ?? '0'}
                              onValueChange={(value) => handleUserFieldChangeWrapper(user.id, 'idp', value === '0' ? null : Number(value))}
                              disabled={saving}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select date" />
                              </SelectTrigger>
                              <SelectContent className="max-h-72">
                                <SelectItem value="0">— None —</SelectItem>
                                {idMainData.map((item) => (
                                  <SelectItem key={item.IDDate} value={item.IDDate.toString()}>
                                    {item.SDate}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <span>{idMainData.find((item) => item.IDDate === user.idp)?.SDate || '-'}</span>
                          )}
                        </td>

                        {/* IDDirector */}
                        <td className={`px-2 py-1.5 ${isEdited ? USER_EDIT_STYLES.editedCell : ''}`}>
                          {user.isEditing ? (
                            // Select for Director
                            <Select
                              value={user.idDirector?.toString() ?? '0'}
                              onValueChange={(value) => handleUserFieldChangeWrapper(user.id, 'idDirector', value === '0' ? null : Number(value))}
                              disabled={saving}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select director resource" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="0">— None —</SelectItem>
                                {directorResources.map((resource) => (
                                  <SelectItem key={resource.idResources} value={resource.idResources.toString()}>
                                    {resource.resourceName}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <span>{directorResources.find((resource) => resource.idResources === user.idDirector)?.resourceName || '-'}</span>
                          )}
                        </td>

                        {/* IDProducer */}
                        <td className={`px-2 py-1.5 ${isEdited ? USER_EDIT_STYLES.editedCell : ''}`}>
                          {user.isEditing ? (
                            // Select for Producer
                            <Select
                              value={user.idProducer?.toString() ?? '0'}
                              onValueChange={(value) => handleUserFieldChangeWrapper(user.id, 'idProducer', value === '0' ? null : Number(value))}
                              disabled={saving}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select producer resource" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="0">— None —</SelectItem>
                                {producerResources.map((resource) => (
                                  <SelectItem key={resource.idResources} value={resource.idResources.toString()}>
                                    {resource.resourceName}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <span>{producerResources.find((resource) => resource.idResources === user.idProducer)?.resourceName || '-'}</span>
                          )}
                        </td>
                      </tr>
                    </Fragment>
                  )
                })}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={12} className="p-8 text-center text-muted-foreground">
                      No users found. Click the + button to add a new user.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Unsaved changes warning */}
      {unsavedChanges && !success && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-yellow-800 text-sm">
          You have unsaved changes. Click "Save Changes" to persist them.
        </div>
      )}
    </div>
  )
}
