//#region web/src/core/AibComponents/AibButton.tsx
/**
 * Reusable button components for common UI patterns.
 * - AibButton: Generic button component with loading state
 * - AibButtonSave: Save button with loading state indicator
 * - AibButtonRefresh: Refresh/reload button with loading state indicator
 * - AibButtonToggleW6: Toggle button for expand/collapse functionality
 * - AibButtonCheckW7: Check button for confirming edits
 * - AibButtonXW7: X button for canceling edits
 * - AibButtonTrash2W7: Trash button for deleting items
 * - AibButtonPlusSM: Plus button for adding items
 */
//#endregion

import { forwardRef } from 'react'
import { Save, Loader2, RefreshCw, ChevronDown, ChevronRight, Check, X, Trash2, Plus, Pencil } from 'lucide-react'
import { Button } from '../../components/ui/button'
import type { ButtonProps } from '../../components/ui/button'

/**
 * Props for AibButton component.
 */
export interface AibButtonProps extends Omit<ButtonProps, 'children'> {
  /** Text content for the button */
  children: React.ReactNode
  /** Whether the button is in a loading state */
  loading?: boolean
  /** Optional custom loading text */
  loadingText?: string
  /** Optional icon to display before the text */
  leftIcon?: React.ReactNode
  /** Optional icon to display after the text */
  rightIcon?: React.ReactNode
}

/**
 * A generic button component with loading state and icon support.
 *
 * Features:
 * - All features of the base Button component
 * - Loading state with spinner icon
 * - Optional left and right icons
 * - Configurable loading text
 *
 * @example Basic usage:
 * ```tsx
 * <AibButton onClick={handleClick}>Click me</AibButton>
 * ```
 *
 * @example With loading state:
 * ```tsx
 * <AibButton onClick={handleClick} loading={loading}>
 *   {loading ? 'Loading...' : 'Submit'}
 * </AibButton>
 * ```
 *
 * @example With icons:
 * ```tsx
 * <AibButton leftIcon={<Save />} rightIcon={<Check />}>
 *   Save Changes
 * </AibButton>
 * ```
 */
export function AibButton({
  children,
  loading = false,
  loadingText = 'Loading...',
  leftIcon,
  rightIcon,
  disabled,
  className,
  ...props
}: AibButtonProps) {
  return (
    <Button
      disabled={disabled || loading}
      className={className}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          {loadingText}
        </>
      ) : (
        <>
          {leftIcon && <span className="mr-2">{leftIcon}</span>}
          {children}
          {rightIcon && <span className="ml-2">{rightIcon}</span>}
        </>
      )}
    </Button>
  )
}

/**
 * Props for AibButtonSave component.
 */
export interface AibButtonSaveProps {
  /** Click handler for the save action */
  onClick: () => void
  /** Whether the save operation is in progress */
  saving: boolean
  /** Whether there are unsaved changes to save */
  hasUnsavedChanges: boolean
  /** Optional custom size for the button (default: 'lg') */
  size?: 'default' | 'sm' | 'lg' | 'icon'
  /** Optional custom text for the save button (default: 'Save Changes') */
  saveText?: string
  /** Optional custom text for the loading state (default: 'Saving...') */
  loadingText?: string
}

/**
 * A save button component that displays a loading state during save operations.
 * 
 * Features:
 * - Shows a spinning loader icon and "Saving..." text when saving is true
 * - Shows a save icon and "Save Changes" text when not saving
 * - Disabled when saving is true or when there are no unsaved changes
 * - Configurable size, save text, and loading text
 * 
 * @example
 * ```tsx
 * <AibButtonSave
 *   onClick={handleSaveChanges}
 *   saving={saving}
 *   hasUnsavedChanges={hasUnsavedChanges}
 * />
 * ```
 */
export const AibButtonSave = forwardRef<HTMLButtonElement, AibButtonSaveProps>(
  ({
    onClick,
    saving,
    hasUnsavedChanges,
    size = 'lg',
    saveText = 'Save Changes',
    loadingText = 'Saving...',
  }, ref) => (
    <Button
      ref={ref}
      onClick={onClick}
      disabled={saving || !hasUnsavedChanges}
      size={size}
      className='bg-[#00a4e6]'
    >
      {saving ? (
        <>
          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          {loadingText}
        </>
      ) : (
        <>
          <Save className="h-4 w-4 mr-2" />
          {saveText}
        </>
      )}
    </Button>
  )
)
AibButtonSave.displayName = 'AibButtonSave'

/**
 * Props for AibButtonRefresh component.
 */
export interface AibButtonRefreshProps {
  /** Click handler for the refresh action */
  onClick: () => void
  /** Whether the refresh operation is in progress */
  loading: boolean
  /** Optional additional disabled condition (e.g., during save operations) */
  additionalDisabled?: boolean
  /** Optional custom size for the button (default: 'lg') */
  size?: 'default' | 'sm' | 'lg' | 'icon'
  /** Optional custom text for the button (default: 'Reload Data') */
  text?: string
  /** Optional custom variant for the button (default: 'outline') */
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link'
}

/**
 * A refresh/reload button component that displays a loading state during refresh operations.
 *
 * Features:
 * - Shows a spinning refresh icon when loading is true
 * - Shows a static refresh icon when not loading
 * - Disabled when loading is true or when additionalDisabled is true
 * - Configurable size, text, and variant
 *
 * @example
 * ```tsx
 * <AibButtonRefresh
 *   onClick={handleLoadData}
 *   loading={loading}
 *   additionalDisabled={saving}
 * />
 * ```
 */
export function AibButtonRefresh({
  onClick,
  loading,
  additionalDisabled = false,
  size = 'lg',
  text = 'Reload Data',
  variant = 'outline',
}: AibButtonRefreshProps) {
  return (
    <Button
      variant={variant}
      onClick={onClick}
      disabled={loading || additionalDisabled}
      size={size}
    >
      <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
      {text}
    </Button>
  )
}

/**
 * Props for AibButtonToggleW6 component.
 */
export interface AibButtonToggleW6Props {
  /** Click handler for the toggle action */
  onClick: () => void
  /** Whether the content is currently expanded */
  expanded: boolean
  /** Optional additional CSS classes */
  className?: string
}

/**
 * A toggle button component that displays expand/collapse state with directional icons.
 *
 * Features:
 * - Shows ChevronDown icon when expanded is true
 * - Shows ChevronRight icon when expanded is false
 * - Uses ghost variant and icon size for minimal styling
 * - Fixed size of h-6 w-6 for consistent button dimensions
 * - Icons are h-4 w-4 for proper scaling within the button
 *
 * @example
 * ```tsx
 * <AibButtonToggleW6
 *   onClick={() => handleToggleGroupExpansion(group.id)}
 *   expanded={expandedGroups.has(group.id)}
 * />
 * ```
 */
export function AibButtonToggleW6({
  onClick,
  expanded,
  className = '',
}: AibButtonToggleW6Props) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className={`h-6 w-6 ${className}`}
      onClick={onClick}
    >
      {expanded ? (
        <ChevronDown className="h-4 w-4" />
      ) : (
        <ChevronRight className="h-4 w-4" />
      )}
    </Button>
  )
}

/**
 * Props for AibButtonCheckW7 component.
 */
export interface AibButtonCheckW7Props {
  /** Click handler for the check action */
  onClick: () => void
  /** Optional additional CSS classes */
  className?: string
  /** Optional color variant for the check icon (default: 'green') */
  color?: 'green' | 'blue'
}

/**
 * A check button component for confirming edits or actions.
 *
 * Features:
 * - Shows a Check icon with configurable color (green or blue)
 * - Uses ghost variant and icon size for minimal styling
 * - Fixed size of h-7 w-7 for consistent button dimensions
 * - Icon is h-4 w-4 for proper scaling within the button
 *
 * @example
 * ```tsx
 * <AibButtonCheckW7
 *   onClick={() => handleToggleGroupEdit(group.id)}
 *   color="green"
 * />
 * ```
 */
export function AibButtonCheckW7({
  onClick,
  className = '',
  color = 'green',
}: AibButtonCheckW7Props) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className={`h-7 w-7 ${className}`}
      onClick={onClick}
    >
      <Check className={`h-4 w-4 ${color === 'green' ? 'text-success' : 'text-primary'}`} />
    </Button>
  )
}

/**
 * Props for AibButtonTrash2W7 component.
 */
export interface AibButtonTrash2W7Props {
  /** Click handler for the delete action */
  onClick: () => void
  /** Optional additional CSS classes */
  className?: string
}

/**
 * A trash button component for deleting items.
 *
 * Features:
 * - Shows a Trash2 icon with destructive color
 * - Uses ghost variant and icon size for minimal styling
 * - Fixed size of h-7 w-7 for consistent button dimensions
 * - Icon is h-4 w-4 for proper scaling within the button
 *
 * @example
 * ```tsx
 * <AibButtonTrash2W7
 *   onClick={() => handleDeleteGroup(group.id)}
 * />
 * ```
 */
export function AibButtonTrash2W7({
  onClick,
  className = '',
}: AibButtonTrash2W7Props) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className={`h-7 w-7 ${className}`}
      onClick={onClick}
    >
      <Trash2 className="h-4 w-4 text-destructive" />
    </Button>
  )
}

/**
 * Props for AibButtonXW7 component.
 */
export interface AibButtonXW7Props {
  /** Click handler for cancel action */
  onClick: () => void
  /** Optional additional CSS classes */
  className?: string
}

/**
 * An X (cancel) button component for canceling edits or actions.
 *
 * Features:
 * - Shows an X icon with destructive color
 * - Uses ghost variant and icon size for minimal styling
 * - Fixed size of h-7 w-7 for consistent button dimensions
 * - Icon is h-4 w-4 for proper scaling within button
 *
 * @example
 * ```tsx
 * <AibButtonXW7
 *   onClick={() => handleCancelGroupEdit(group.id)}
 * />
 * ```
 */
export function AibButtonXW7({
  onClick,
  className = '',
}: AibButtonXW7Props) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className={`h-7 w-7 ${className}`}
      onClick={onClick}
    >
      <X className="h-4 w-4 text-destructive" />
    </Button>
  )
}

/**
 * Props for AibButtonPlusSM component.
 */
export interface AibButtonPlusSMProps {
  /** Click handler for the add action */
  onClick: () => void
  /** Optional custom text for the button (default: 'Add Item') */
  text?: string
  /** Optional additional CSS classes */
  className?: string
  /** Optional custom size for the button (default: 'sm') */
  size?: 'default' | 'sm' | 'lg' | 'icon'
}

/**
 * A plus button component for adding items.
 *
 * Features:
 * - Shows a Plus icon with text
 * - Uses ghost variant for minimal styling
 * - Text color transitions from muted-foreground to foreground on hover
 * - Icon is h-4 w-4 for proper scaling
 *
 * @example
 * ```tsx
 * <AibButtonPlusSM
 *   onClick={() => handleAddNewItem(group.id, section.id)}
 *   text="Add Item"
 * />
 * ```
 */
export function AibButtonPlusSM({
  onClick,
  text = 'Add Item',
  className = '',
  size = 'lg',
}: AibButtonPlusSMProps) {
  return (
    <Button
      size={size}
      onClick={onClick}
      className={` !text-White hover:!text-white hover:!bg-[#9f357a] !bg-[#ca489f] ${className}`}
    >
      <Plus className="h-4 w-4 mr-1" />
      {text}
    </Button>
  )
}

export type AibButtonCheckSMProps = React.ButtonHTMLAttributes<HTMLButtonElement>

export const AibButtonCheckSM = forwardRef<HTMLButtonElement, AibButtonCheckSMProps>(
  ({ className = '', ...props }, ref) => (
    <Button
      ref={ref}
      variant="ghost"
      size="icon"
      className={`h-6 w-6 ${className}`}
      {...props}
    >
      <Check className="h-3.5 w-3.5 text-green-600" />
    </Button>
  )
)
AibButtonCheckSM.displayName = 'AibButtonCheckSM'

export type AibButtonXSMProps = React.ButtonHTMLAttributes<HTMLButtonElement>

export const AibButtonXSM = forwardRef<HTMLButtonElement, AibButtonXSMProps>(
  ({ className = '', ...props }, ref) => (
    <Button
      ref={ref}
      variant="ghost"
      size="icon"
      className={`h-6 w-6 ${className}`}
      {...props}
    >
      <X className="h-3.5 w-3.5 text-red-600" />
    </Button>
  )
)
AibButtonXSM.displayName = 'AibButtonXSM'

export type AibButtonTrash2SMProps = React.ButtonHTMLAttributes<HTMLButtonElement>

export const AibButtonTrash2SM = forwardRef<HTMLButtonElement, AibButtonTrash2SMProps>(
  ({ className = '', ...props }, ref) => (
    <Button
      ref={ref}
      variant="ghost"
      size="icon"
      className={`h-6 w-6 ${className}`}
      {...props}
    >
      <Trash2 className="h-3.5 w-3.5 text-red-600" />
    </Button>
  )
)
AibButtonTrash2SM.displayName = 'AibButtonTrash2SM'

export type AibButtonEditSMProps = React.ButtonHTMLAttributes<HTMLButtonElement>

export const AibButtonEditSM = forwardRef<HTMLButtonElement, AibButtonEditSMProps>(
  ({ className = '', ...props }, ref) => (
    <Button
      ref={ref}
      variant="ghost"
      size="icon"
      className={`h-6 w-6 ${className}`}
      {...props}
    >
      <Pencil className="h-3.5 w-3.5 text-blue-600" />
    </Button>
  )
)
AibButtonEditSM.displayName = 'AibButtonEditSM'

export interface AibButtonAddOutlineSMProps {
  /** Click handler for the add action */
  onClick: () => void
  /** Optional custom text for the button (default: '+ Add') */
  text?: string
  /** Optional additional CSS classes */
  className?: string
}

/**
 * A small outlined "+ Add" button for use inside sub-tables.
 *
 * Features:
 * - Outline variant, small size, h-6 height
 * - Defaults to "+ Add" text
 *
 * @example
 * ```tsx
 * <AibButtonAddOutlineSM onClick={handleAddProduct} text="+ Add Product" />
 * ```
 */
export function AibButtonAddOutlineSM({
  onClick,
  text = '+ Add',
  className = '',
}: AibButtonAddOutlineSMProps) {
  return (
    <Button
      variant="outline"
      size="sm"
      className={`h-6 text-xs ${className}`}
      onClick={onClick}
    >
      {text}
    </Button>
  )
}
