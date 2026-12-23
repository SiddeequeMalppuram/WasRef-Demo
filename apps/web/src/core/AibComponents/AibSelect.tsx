import * as React from "react"
import * as SelectPrimitive from "@radix-ui/react-select"
import { Check, ChevronDown, ChevronUp, Loader2, AlertCircle } from "lucide-react"
import { cn } from "@/core/lib/utils"

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

/** Extended props for AibSelectTrigger with additional customization options */
interface AibSelectTriggerProps extends React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger> {
  /** Custom icon to display instead of default ChevronDown */
  icon?: React.ReactNode
  /** Size of the icon */
  iconSize?: number
  /** Whether to hide the dropdown icon */
  hideIcon?: boolean
  /** Loading state - shows a spinner instead of the icon */
  loading?: boolean
}

/** Extended props for AibSelectContent with additional customization options */
interface AibSelectContentProps extends React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content> {
  /** Content to display when no items are available */
  emptyContent?: React.ReactNode
  /** Content to display when in error state */
  errorContent?: React.ReactNode
  /** Whether the select is in an error state */
  error?: boolean
  /** Maximum height of the dropdown */
  maxHeight?: string
}

/** Extended props for AibSelectItem with additional customization options */
interface AibSelectItemProps extends React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item> {
  /** Custom icon to display when this item is selected */
  selectedIcon?: React.ReactNode
  /** Hide the default checkmark when selected */
  hideCheckmark?: boolean
}

// ============================================================================
// ROOT COMPONENTS
// ============================================================================

/** AibSelect - Root component wrapper for Radix UI Select
 * @description Manages the entire select's state including open/closed state,
 * selected value, and accessibility features.
 */
const AibSelect = SelectPrimitive.Root

/** AibSelectGroup - Groups multiple select items together
 * @description Wraps multiple AibSelectItem components for logical organization.
 */
const AibSelectGroup = SelectPrimitive.Group

/** AibSelectValue - Displays the currently selected value
 * @description Renders inside AibSelectTrigger and updates automatically on selection.
 */
const AibSelectValue = SelectPrimitive.Value

// ============================================================================
// TRIGGER COMPONENT
// ============================================================================

/** AibSelectTrigger - The visible button that opens the dropdown
 * @description Clickable button displaying the selected value with optional
 * loading state and custom icons.
 */
const AibSelectTrigger = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Trigger>,
  AibSelectTriggerProps
>(({ className, children, icon, iconSize = 16, hideIcon = false, loading = false, ...props }, ref) => (
  <SelectPrimitive.Trigger
    ref={ref}
    className={cn(
      "flex h-9 w-full items-center justify-between whitespace-nowrap rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background",
      "data-placeholder:text-muted-foreground",
      "focus:outline-none focus:ring-1 focus:ring-ring focus:ring-offset-2",
      "disabled:cursor-not-allowed disabled:opacity-50",
      "[&>span]:line-clamp-1",
      className
    )}
    {...props}
  >
    {children}
    {!hideIcon && (
      <SelectPrimitive.Icon asChild>
        {loading ? (
          <Loader2 className={`h-${iconSize/4} w-${iconSize/4} animate-spin opacity-50`} />
        ) : icon ? (
          <span className={`h-${iconSize/4} w-${iconSize/4} opacity-50`}>{icon}</span>
        ) : (
          <ChevronDown className={`h-${iconSize/4} w-${iconSize/4} opacity-50`} />
        )}
      </SelectPrimitive.Icon>
    )}
  </SelectPrimitive.Trigger>
))
AibSelectTrigger.displayName = SelectPrimitive.Trigger.displayName

// ============================================================================
// SCROLL BUTTONS
// ============================================================================

/** AibSelectScrollUpButton - Scroll up button for long lists
 * @description Appears automatically when content is scrollable and not at top.
 */
const AibSelectScrollUpButton = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.ScrollUpButton>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollUpButton>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.ScrollUpButton
    ref={ref}
    className={cn("flex cursor-default items-center justify-center py-1", className)}
    {...props}
  >
    <ChevronUp className="h-4 w-4" />
  </SelectPrimitive.ScrollUpButton>
))
AibSelectScrollUpButton.displayName = SelectPrimitive.ScrollUpButton.displayName

/** AibSelectScrollDownButton - Scroll down button for long lists
 * @description Appears automatically when content is scrollable and not at bottom.
 */
const AibSelectScrollDownButton = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.ScrollDownButton>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollDownButton>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.ScrollDownButton
    ref={ref}
    className={cn("flex cursor-default items-center justify-center py-1", className)}
    {...props}
  >
    <ChevronDown className="h-4 w-4" />
  </SelectPrimitive.ScrollDownButton>
))
AibSelectScrollDownButton.displayName = SelectPrimitive.ScrollDownButton.displayName

// ============================================================================
// CONTENT COMPONENT
// ============================================================================

/** AibSelectContent - The dropdown menu container
 * @description Contains all selectable items with support for empty and error states.
 */
const AibSelectContent = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Content>,
  AibSelectContentProps
>(
  (
    {
      className,
      children,
      position = "popper",
      emptyContent,
      errorContent,
      error = false,
      maxHeight = "--radix-select-content-available-height",
      ...props
    },
    ref
  ) => (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        ref={ref}
        className={cn(
          "relative z-50 max-h-[var(--radix-select-content-available-height)] min-w-[8rem]",
          "overflow-y-auto overflow-x-hidden rounded-md border bg-popover text-popover-foreground shadow-md",
          "data-[state=open]:animate-in data-[state=closed]:animate-out",
          "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
          "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
          "data-[side=bottom]:slide-in-from-top-2",
          "data-[side=left]:slide-in-from-right-2",
          "data-[side=right]:slide-in-from-left-2",
          "data-[side=top]:slide-in-from-bottom-2",
          "origin-[--radix-select-content-transform-origin]",
          position === "popper" &&
            "data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1",
          error && "border-destructive",
          className
        )}
        position={position}
        style={{ maxHeight: maxHeight.startsWith("--") ? `var(${maxHeight})` : maxHeight }}
        {...props}
      >
        <AibSelectScrollUpButton />
        <SelectPrimitive.Viewport
          className={cn(
            "p-1",
            position === "popper" &&
              "h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)]"
          )}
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
        </SelectPrimitive.Viewport>
        <AibSelectScrollDownButton />
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  )
)
AibSelectContent.displayName = SelectPrimitive.Content.displayName

// ============================================================================
// LABEL COMPONENT
// ============================================================================

/** AibSelectLabel - Section label for grouping
 * @description Non-selectable label for categorizing options within the dropdown.
 */
const AibSelectLabel = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Label>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.Label
    ref={ref}
    className={cn("px-2 py-1.5 text-sm font-semibold", className)}
    {...props}
  />
))
AibSelectLabel.displayName = SelectPrimitive.Label.displayName

// ============================================================================
// ITEM COMPONENT
// ============================================================================

/** AibSelectItem - Individual selectable option
 * @description Represents a single option with checkmark indicator when selected.
 */
const AibSelectItem = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Item>,
  AibSelectItemProps
>(({ className, children, selectedIcon, hideCheckmark = false, ...props }, ref) => (
  <SelectPrimitive.Item
    ref={ref}
    className={cn(
      "relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none",
      "focus:bg-accent focus:text-accent-foreground",
      "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className
    )}
    {...props}
  >
    {!hideCheckmark && (
      <span className="absolute right-2 flex h-3.5 w-3.5 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          {selectedIcon || <Check className="h-4 w-4" />}
        </SelectPrimitive.ItemIndicator>
      </span>
    )}
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
  </SelectPrimitive.Item>
))
AibSelectItem.displayName = SelectPrimitive.Item.displayName

// ============================================================================
// SEPARATOR COMPONENT
// ============================================================================

/** AibSelectSeparator - Visual divider between sections
 * @description Creates a horizontal line to visually separate groups or sections.
 */
const AibSelectSeparator = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.Separator
    ref={ref}
    className={cn("-mx-1 my-1 h-px bg-muted", className)}
    {...props}
  />
))
AibSelectSeparator.displayName = SelectPrimitive.Separator.displayName

// ============================================================================
// HELPER COMPONENTS
// ============================================================================

/** AibSelectEmpty - Empty state component
 * @description A pre-styled empty state for use in AibSelectContent.
 */
export const AibSelectEmpty = ({ message = "No options available" }: { message?: string }) => (
  <div className="flex flex-col items-center justify-center py-8 text-sm text-muted-foreground">
    <span>{message}</span>
  </div>
)

/** AibSelectError - Error state component
 * @description A pre-styled error state for use in AibSelectContent.
 */
export const AibSelectError = ({ message = "An error occurred loading options" }: { message?: string }) => (
  <div className="flex flex-col items-center justify-center py-8 text-sm text-destructive">
    <AlertCircle className="mb-2 h-8 w-8" />
    <span>{message}</span>
  </div>
)

// ============================================================================
// EXPORTS
// ============================================================================


/** AibSelect Component Library
 * 
 * @example Basic usage:
 * ```tsx
 * <AibSelect defaultValue="option1">
 *   <AibSelectTrigger>
 *     <AibSelectValue placeholder="Select an option" />
 *   </AibSelectTrigger>
 *   <AibSelectContent>
 *     <AibSelectItem value="option1">Option 1</AibSelectItem>
 *     <AibSelectItem value="option2">Option 2</AibSelectItem>
 *   </AibSelectContent>
 * </AibSelect>
 * ```
 * 
 * @example With loading state:
 * ```tsx
 * <AibSelectTrigger loading>
 *   <AibSelectValue placeholder="Loading..." />
 * </AibSelectTrigger>
 * ```
 * 
 * @example With empty state:
 * ```tsx
 * <AibSelectContent emptyContent={<AibSelectEmpty message="No items found" />}>
 *   {/* items *\/}
 * </AibSelectContent>
 * ```
 * 
 * @example With error state:
 * ```tsx
 * <AibSelectContent error errorContent={<AibSelectError message="Failed to load" />}>
 *   {/* items *\/}
 * </AibSelectContent>
 * ```
 */
export {
  AibSelect,
  AibSelectGroup,
  AibSelectValue,
  AibSelectTrigger,
  AibSelectContent,
  AibSelectLabel,
  AibSelectItem,
  AibSelectSeparator,
  AibSelectScrollUpButton,
  AibSelectScrollDownButton,
}

export type {
  AibSelectTriggerProps,
  AibSelectContentProps,
  AibSelectItemProps,
}
