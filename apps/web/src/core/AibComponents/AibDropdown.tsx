//#region web/src/core/AibComponents/AibDropdown.tsx
/**
 * Reusable dropdown components for common UI patterns.
 * - AibDropdown: Comprehensive dropdown with extended features
 * - AibDropdownIcon: Icon selector dropdown with validation support
 * - AibDropdownMenu: Context menu-style dropdown
 */
//#endregion

import * as React from "react"
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu"
import { Check, ChevronRight, Circle, Loader2, AlertCircle, MoreHorizontal, MoreVertical } from "lucide-react"
import { cn } from "@/core/lib/utils"
/** export Aibfunctions
 * AibDropdownIcon - Icon selector dropdown with validation support
 * AibDropdownMenuWrapper - Pre-configured dropdown with common menu items pattern
 * AibDropdownActionMenuWrapper - Pre-configured action menu with common actions
 */
// ============================================================================
// LEGACY COMPONENT (Backward Compatibility)
// ============================================================================

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

/**
 * Props for AibDropdownIcon component.
 */
export interface AibDropdownIconProps {
  /** Currently selected icon value */
  value: string | undefined
  /** Handler called when an icon is selected */
  onValueChange: (value: string) => void
  /** Array of available icon options to display */
  options: readonly string[]
  /** Optional placeholder text when no value is selected (default: 'Select icon') */
  placeholder?: string
  /** Optional CSS class to apply to the select trigger */
  className?: string
  /** Whether to show a destructive border (for validation errors) */
  hasError?: boolean
  /** Whether the dropdown is disabled */
  disabled?: boolean
}

/**
 * An icon selector dropdown component with validation support.
 *
 * Features:
 * - Displays a dropdown of icon options
 * - Shows placeholder text when no value is selected
 * - Supports validation error styling
 * - Can be disabled
 * - Configurable placeholder and custom classes
 *
 * @example
 * ```tsx
 * <AibDropdownIcon
 *   value={subItem.icon}
 *   onValueChange={(value) => handleIconChange(value)}
 *   options={Switchboard_Icon}
 *   hasError={!!validationErrors[`subitem-${subItem.id}`]?.icon}
 * />
 * ```
 */
export function AibDropdownIcon({
  value,
  onValueChange,
  options,
  placeholder = 'Select icon',
  className = '',
  hasError = false,
  disabled = false,
}: AibDropdownIconProps) {
  return (
    <Select value={value} onValueChange={onValueChange} disabled={disabled}>
      <SelectTrigger className={`${hasError ? 'border-destructive' : ''} ${className}`}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      {/* Viewport-aware SelectContent: caps height to available viewport (Windows taskbar-safe), scrolls overflow, flips above trigger when needed */}
      <SelectContent
        position="popper"
        side="bottom"
        align="start"
        sideOffset={4}
        collisionPadding={8}
        avoidCollisions={true}
        className="max-h-[min(50vh,320px)] overflow-y-auto data-[side=top]:max-h-[min(45vh,300px)]"
      >
        {options.map((option) => (
          <SelectItem key={option} value={option}>  
            {option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

// ============================================================================
// NEW COMPREHENSIVE DROPDOWN COMPONENTS
// ============================================================================

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

/** Represents a single dropdown option */
export interface DropdownOption<T = string> {
  /** The unique value of the option */
  value: T
  /** The display text for the option */
  label: string
  /** Optional description text */
  description?: string
  /** Optional icon to display next to the option */
  icon?: React.ReactNode
  /** Whether this option is disabled */
  disabled?: boolean
  /** Whether this option is a separator */
  separator?: boolean
  /** Optional keyboard shortcut to display */
  shortcut?: string
  /** Whether this option is destructive (red color) */
  destructive?: boolean
  /** Optional badge text */
  badge?: string
  /** Optional additional data */
  data?: Record<string, unknown>
}

/** Props for AibDropdownTrigger component */
export interface AibDropdownTriggerProps extends React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Trigger> {
  /** Custom trigger content */
  children?: React.ReactNode
  /** Variant of the trigger */
  variant?: "default" | "ghost" | "outline" | "secondary"
  /** Size of the trigger */
  size?: "sm" | "md" | "lg" | "icon"
  /** Loading state */
  loading?: boolean
  /** Custom icon for the dropdown arrow */
  icon?: React.ReactNode
  /** Whether to hide the dropdown arrow */
  hideArrow?: boolean
}

/** Props for AibDropdownContent component */
export interface AibDropdownContentProps extends Omit<React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Content>, 'children'> {
  /** Content to display when no items are available */
  emptyContent?: React.ReactNode
  /** Content to display when in error state */
  errorContent?: React.ReactNode
  /** Whether the dropdown is in an error state */
  error?: boolean
  /** Maximum width of the dropdown */
  maxWidth?: string
  /** Minimum width of the dropdown */
  minWidth?: string
  /** Whether to show arrow */
  showArrow?: boolean
  children?: React.ReactNode
}

/** Props for AibDropdownItem component */
export interface AibDropdownItemProps extends Omit<React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Item>, 'children' | 'inset'> {
  /** Custom icon to display */
  icon?: React.ReactNode
  /** Whether this item is selected */
  selected?: boolean
  /** Whether this item is destructive */
  destructive?: boolean
  /** Optional badge text */
  badge?: string
  /** Optional keyboard shortcut */
  shortcut?: string
  children?: React.ReactNode
  inset?: boolean
}

/** Props for AibDropdownCheckboxItem component */
export interface AibDropdownCheckboxItemProps extends Omit<React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.CheckboxItem>, 'children'> {
  /** Custom icon to display */
  icon?: React.ReactNode
  /** Optional badge text */
  badge?: string
  children?: React.ReactNode
}

/** Props for AibDropdownRadioGroup component */
export interface AibDropdownRadioGroupProps extends Omit<React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.RadioGroup>, 'children'> {
  /** Currently selected value */
  value: string
  /** Handler when value changes */
  onValueChange: (value: string) => void
  children?: React.ReactNode
}

/** Props for AibDropdownRadioItem component */
export interface AibDropdownRadioItemProps extends Omit<React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.RadioItem>, 'children'> {
  /** Custom icon to display */
  icon?: React.ReactNode
  /** Optional badge text */
  badge?: string
  children?: React.ReactNode
}

/** Props for AibDropdownSub component */
export interface AibDropdownSubProps extends React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Sub> {
  /** Label for the submenu trigger */
  label: string
  /** Optional icon for the submenu trigger */
  icon?: React.ReactNode
  children?: React.ReactNode
}

/** Props for AibDropdownLabel component */
export interface AibDropdownLabelProps extends Omit<React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Label>, 'children'> {
  /** Whether this is an inset label */
  inset?: boolean
  children?: React.ReactNode
}

/** Props for AibDropdownSeparator component */
export interface AibDropdownSeparatorProps extends React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Separator> {
  /** Whether this is an inset separator */
  inset?: boolean
}

/** Props for AibDropdownGroup component */
export interface AibDropdownGroupProps extends Omit<React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Group>, 'children'> {
  /** Optional label for the group */
  label?: string
  children?: React.ReactNode
}

/** Props for AibDropdownShortcut component */
export interface AibDropdownShortcutProps extends React.ComponentProps<"span"> {
  /** Shortcut text to display */
  shortcut: string
}

// ============================================================================
// ROOT COMPONENT
// ============================================================================

/**
 * AibDropdown - Root component for dropdown menus
 * 
 * @description Manages the entire dropdown's state including open/closed state,
 * positioning, and accessibility features.
 */
const AibDropdown = DropdownMenuPrimitive.Root
const AibDropdownTrigger = DropdownMenuPrimitive.Trigger
const AibDropdownPortal = DropdownMenuPrimitive.Portal

// ============================================================================
// CONTENT COMPONENT
// ============================================================================

/**
 * AibDropdownContent - The dropdown menu container
 * 
 * @description Contains all menu items with support for empty and error states.
 */
const AibDropdownContent = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Content>,
  AibDropdownContentProps
>(
  (
    {
      className,
      sideOffset = 4,
      emptyContent,
      errorContent,
      error = false,
      maxWidth,
      minWidth,
      showArrow = false,
      children,
      ...props
    },
    ref
  ) => (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        ref={ref}
        sideOffset={sideOffset}
        className={cn(
          "relative z-50 min-w-[8rem] overflow-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-md",
          "data-[state=open]:animate-in data-[state=closed]:animate-out",
          "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
          "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
          "data-[side=bottom]:slide-in-from-top-2",
          "data-[side=left]:slide-in-from-right-2",
          "data-[side=right]:slide-in-from-left-2",
          "data-[side=top]:slide-in-from-bottom-2",
          error && "border-destructive",
          className
        )}
        style={{ maxWidth, minWidth }}
        {...props}
      >
        {React.Children.count(children) === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-sm text-muted-foreground">
            {error ? (
              <>
                <AlertCircle className="mb-2 h-8 w-8 text-destructive" />
                {errorContent || "An error occurred loading options"}
              </>
            ) : (
              emptyContent || "No options available"
            )}
          </div>
        ) : (
          children
        )}
        {showArrow && (
          <DropdownMenuPrimitive.Arrow className="fill-popover" />
        )}
      </DropdownMenuPrimitive.Content>
    </DropdownMenuPrimitive.Portal>
  )
)
AibDropdownContent.displayName = DropdownMenuPrimitive.Content.displayName

// ============================================================================
// ITEM COMPONENTS
// ============================================================================

/**
 * AibDropdownItem - A single dropdown menu item
 * 
 * @description Clickable menu item with optional icon, badge, and shortcut.
 */
const AibDropdownItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Item>,
  AibDropdownItemProps
>(
  (
    {
      className,
      inset,
      icon,
      selected,
      destructive = false,
      badge,
      shortcut,
      children,
      ...props
    },
    ref
  ) => (
    <DropdownMenuPrimitive.Item
      ref={ref}
      className={cn(
        "relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none",
        "transition-colors",
        "focus:bg-accent focus:text-accent-foreground",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
        inset && "pl-8",
        destructive && "text-destructive focus:text-destructive",
        className
      )}
      {...props}
    >
      {icon && <span className="mr-2 h-4 w-4 flex-shrink-0">{icon}</span>}
      <span className="flex-1">{children}</span>
      {selected && (
        <span className="ml-2 h-4 w-4 flex-shrink-0">
          <Check className="h-4 w-4" />
        </span>
      )}
      {badge && (
        <span className="ml-2 flex-shrink-0 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-medium text-primary-foreground">
          {badge}
        </span>
      )}
      {shortcut && (
        <span className="ml-auto pl-4 text-xs tracking-widest text-muted-foreground">
          {shortcut}
        </span>
      )}
    </DropdownMenuPrimitive.Item>
  )
)
AibDropdownItem.displayName = DropdownMenuPrimitive.Item.displayName

/**
 * AibDropdownCheckboxItem - A checkbox dropdown item
 * 
 * @description Toggleable menu item with checkbox state.
 */
const AibDropdownCheckboxItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.CheckboxItem>,
  AibDropdownCheckboxItemProps
>(
  (
    {
      className,
      children,
      checked,
      icon,
      badge,
      onCheckedChange,
      ...props
    },
    ref
  ) => (
    <DropdownMenuPrimitive.CheckboxItem
      ref={ref}
      className={cn(
        "relative flex cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none",
        "transition-colors",
        "focus:bg-accent focus:text-accent-foreground",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
        className
      )}
      checked={checked}
      onCheckedChange={onCheckedChange}
      {...props}
    >
      <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
        <DropdownMenuPrimitive.ItemIndicator>
          <Check className="h-4 w-4" />
        </DropdownMenuPrimitive.ItemIndicator>
      </span>
      {icon && <span className="mr-2 h-4 w-4 flex-shrink-0">{icon}</span>}
      <span className="flex-1">{children}</span>
      {badge && (
        <span className="ml-2 flex-shrink-0 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-medium text-primary-foreground">
          {badge}
        </span>
      )}
    </DropdownMenuPrimitive.CheckboxItem>
  )
)
AibDropdownCheckboxItem.displayName = DropdownMenuPrimitive.CheckboxItem.displayName

/**
 * AibDropdownRadioGroup - A radio group for dropdown items
 * 
 * @description Groups radio items together for single selection.
 */
const AibDropdownRadioGroup = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.RadioGroup>,
  AibDropdownRadioGroupProps
>(({ className, children, ...props }, ref) => (
  <DropdownMenuPrimitive.RadioGroup
    ref={ref}
    className={cn("space-y-1", className)}
    {...props}
  >
    {children}
  </DropdownMenuPrimitive.RadioGroup>
))
AibDropdownRadioGroup.displayName = DropdownMenuPrimitive.RadioGroup.displayName

/**
 * AibDropdownRadioItem - A radio dropdown item
 * 
 * @description Radio-style menu item for single selection.
 */
const AibDropdownRadioItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.RadioItem>,
  AibDropdownRadioItemProps
>(
  (
    {
      className,
      children,
      icon,
      badge,
      ...props
    },
    ref
  ) => (
    <DropdownMenuPrimitive.RadioItem
      ref={ref}
      className={cn(
        "relative flex cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none",
        "transition-colors",
        "focus:bg-accent focus:text-accent-foreground",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
        className
      )}
      {...props}
    >
      <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
        <DropdownMenuPrimitive.ItemIndicator>
          <Circle className="h-2 w-2 fill-current" />
        </DropdownMenuPrimitive.ItemIndicator>
      </span>
      {icon && <span className="mr-2 h-4 w-4 flex-shrink-0">{icon}</span>}
      <span className="flex-1">{children}</span>
      {badge && (
        <span className="ml-2 flex-shrink-0 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-medium text-primary-foreground">
          {badge}
        </span>
      )}
    </DropdownMenuPrimitive.RadioItem>
  )
)
AibDropdownRadioItem.displayName = DropdownMenuPrimitive.RadioItem.displayName

// ============================================================================
// SUBMENU COMPONENTS
// ============================================================================

/**
 * AibDropdownSub - A nested submenu
 * 
 * @description Creates a submenu within a dropdown.
 */
const AibDropdownSub = DropdownMenuPrimitive.Sub

/**
 * AibDropdownSubTrigger - Trigger for a submenu
 *
 * @description Clickable item that opens a nested submenu.
 */
const AibDropdownSubTrigger = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.SubTrigger>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubTrigger> & {
    icon?: React.ReactNode
  }
>(
  (
    {
      className,
      children,
      icon,
      ...props
    },
    ref
  ) => (
    <DropdownMenuPrimitive.SubTrigger
      ref={ref}
      className={cn(
        "flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none",
        "focus:bg-accent focus:text-accent-foreground",
        "data-[state=open]:bg-accent",
        className
      )}
      {...props}
    >
      {icon && <span className="mr-2 h-4 w-4 flex-shrink-0">{icon}</span>}
      <span className="flex-1">{children}</span>
      <ChevronRight className="ml-auto h-4 w-4" />
    </DropdownMenuPrimitive.SubTrigger>
  )
)
AibDropdownSubTrigger.displayName = DropdownMenuPrimitive.SubTrigger.displayName

/**
 * AibDropdownSubContent - Content for a submenu
 * 
 * @description Container for submenu items.
 */
const AibDropdownSubContent = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.SubContent>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubContent>
>(({ className, ...props }, ref) => (
  <DropdownMenuPrimitive.SubContent
    ref={ref}
    className={cn(
      "z-50 min-w-[8rem] overflow-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-lg",
      "data-[state=open]:animate-in data-[state=closed]:animate-out",
      "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
      "data-[side=left]:slide-in-from-right-2",
      "data-[side=right]:slide-in-from-left-2",
      "data-[side=top]:slide-in-from-bottom-2",
      "data-[side=bottom]:slide-in-from-top-2",
      className
    )}
    {...props}
  />
))
AibDropdownSubContent.displayName = DropdownMenuPrimitive.SubContent.displayName

// ============================================================================
// HELPER COMPONENTS
// ============================================================================

/**
 * AibDropdownLabel - A label for dropdown sections
 * 
 * @description Non-interactive label text for organizing dropdown content.
 */
const AibDropdownLabel = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Label>,
  AibDropdownLabelProps
>(
  (
    {
      className,
      inset,
      ...props
    },
    ref
  ) => (
    <DropdownMenuPrimitive.Label
      ref={ref}
      className={cn(
        "px-2 py-1.5 text-sm font-semibold",
        inset && "pl-8",
        className
      )}
      {...props}
    />
  )
)
AibDropdownLabel.displayName = DropdownMenuPrimitive.Label.displayName

/**
 * AibDropdownSeparator - Visual separator between items
 * 
 * @description Horizontal line for visual separation.
 */
const AibDropdownSeparator = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Separator>,
  AibDropdownSeparatorProps
>(
  (
    {
      className,
      inset,
      ...props
    },
    ref
  ) => (
    <DropdownMenuPrimitive.Separator
      ref={ref}
      className={cn(
        "-mx-1 my-1 h-px bg-border",
        inset && "mx-0",
        className
      )}
      {...props}
    />
  )
)
AibDropdownSeparator.displayName = DropdownMenuPrimitive.Separator.displayName

/**
 * AibDropdownGroup - Groups related items together
 * 
 * @description Logical grouping of dropdown items.
 */
const AibDropdownGroup = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Group>,
  AibDropdownGroupProps
>(
  (
    {
      className,
      label,
      children,
      ...props
    },
    ref
  ) => (
    <DropdownMenuPrimitive.Group
      ref={ref}
      className={cn(className)}
      {...props}
    >
      {label && <AibDropdownLabel>{label}</AibDropdownLabel>}
      {children}
    </DropdownMenuPrimitive.Group>
  )
)
AibDropdownGroup.displayName = DropdownMenuPrimitive.Group.displayName

/**
 * AibDropdownShortcut - Keyboard shortcut display
 * 
 * @description Displays keyboard shortcuts in a formatted way.
 */
const AibDropdownShortcut = React.forwardRef<
  HTMLSpanElement,
  AibDropdownShortcutProps
>(
  (
    {
      className,
      shortcut,
      ...props
    },
    ref
  ) => (
    <span
      ref={ref}
      className={cn("ml-auto text-xs tracking-widest text-muted-foreground", className)}
      {...props}
    >
      {shortcut}
    </span>
  )
)
AibDropdownShortcut.displayName = "AibDropdownShortcut"

// ============================================================================
// CONVENIENCE COMPONENTS
// ============================================================================

/**
 * AibDropdownMenuWrapper - A complete dropdown menu with trigger and content
 *
 * @description Pre-configured dropdown with common menu items pattern.
 */
export interface AibDropdownMenuWrapperProps {
  /** Trigger button content */
  trigger?: React.ReactNode
  /** Trigger variant */
  triggerVariant?: "ghost" | "outline" | "default" | "secondary"
  /** Trigger size */
  triggerSize?: "sm" | "md" | "lg" | "icon"
  /** Whether to use vertical menu icon */
  vertical?: boolean
  /** Menu items to render */
  children: React.ReactNode
  /** Whether the menu is open */
  open?: boolean
  /** Callback when open state changes */
  onOpenChange?: (open: boolean) => void
  /** Custom class name */
  className?: string
}

export function AibDropdownMenuWrapper({
  trigger,
  triggerVariant = "ghost",
  triggerSize = "icon",
  vertical = true,
  children,
  open,
  onOpenChange,
  className,
}: AibDropdownMenuWrapperProps) {
  const defaultTrigger = (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-md text-sm font-medium",
        "transition-colors",
        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
        "disabled:pointer-events-none disabled:opacity-50",
        "h-8 w-8",
        triggerVariant === "ghost" && "hover:bg-accent hover:text-accent-foreground",
        triggerVariant === "outline" && "border border-input bg-transparent hover:bg-accent hover:text-accent-foreground",
        triggerVariant === "default" && "bg-primary text-primary-foreground hover:bg-primary/90",
        triggerVariant === "secondary" && "bg-secondary text-secondary-foreground hover:bg-secondary/80"
      )}
    >
      {vertical ? <MoreVertical className="h-4 w-4" /> : <MoreHorizontal className="h-4 w-4" />}
      <span className="sr-only">Open menu</span>
    </button>
  )

  return (
    <AibDropdown open={open} onOpenChange={onOpenChange}>
      <AibDropdownTrigger asChild>
        {trigger || defaultTrigger}
      </AibDropdownTrigger>
      <AibDropdownContent className={className}>
        {children}
      </AibDropdownContent>
    </AibDropdown>
  )
}

/**
 * AibDropdownActionMenuWrapper - Pre-configured action menu with common actions
 *
 * @description Quick setup for common action menu patterns.
 */
export interface AibDropdownActionMenuWrapperProps {
  /** Actions to display in the menu */
  actions: Array<{
    label: string
    onClick: () => void
    icon?: React.ReactNode
    destructive?: boolean
    disabled?: boolean
    shortcut?: string
  }>
  /** Whether to use vertical menu icon */
  vertical?: boolean
  /** Whether the menu is open */
  open?: boolean
  /** Callback when open state changes */
  onOpenChange?: (open: boolean) => void
  /** Custom class name */
  className?: string
}

export function AibDropdownActionMenuWrapper({
  actions,
  vertical = true,
  open,
  onOpenChange,
  className,
}: AibDropdownActionMenuWrapperProps) {
  return (
    <AibDropdownMenuWrapper vertical={vertical} open={open} onOpenChange={onOpenChange} className={className}>
      {actions.map((action, index) => (
        <AibDropdownItem
          key={index}
          onClick={action.onClick}
          icon={action.icon}
          destructive={action.destructive}
          disabled={action.disabled}
          shortcut={action.shortcut}
        >
          {action.label}
        </AibDropdownItem>
      ))}
    </AibDropdownMenuWrapper>
  )
}

// ============================================================================
// EXPORTS
// ============================================================================

export {
  AibDropdown,
  AibDropdownTrigger,
  AibDropdownPortal,
  AibDropdownContent,
  AibDropdownItem,
  AibDropdownCheckboxItem,
  AibDropdownRadioGroup,
  AibDropdownRadioItem,
  AibDropdownSub,
  AibDropdownSubTrigger,
  AibDropdownSubContent,
  AibDropdownLabel,
  AibDropdownSeparator,
  AibDropdownGroup,
  AibDropdownShortcut,
  AibDropdownMenuWrapper as AibDropdownMenu,
  AibDropdownActionMenuWrapper as AibDropdownActionMenu,
}

export default AibDropdown
