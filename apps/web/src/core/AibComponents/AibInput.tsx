//#region web/src/core/AibComponents/AibInput.tsx
/**
 * Reusable input components for common UI patterns.
 * - AibInput: Enhanced input component with error, helper text, and icon support
 * - AibInputNoSpin: Specialized input for Paid amount fields
 * - AibInputFraction: Like AibInputNoSpin, but displays with 2 decimal places
 * - AibInputSpin: Specialized input for quantity fields with visible spin buttons
 * - AibInputProper: Text input that automatically converts value to proper case
 */
//#endregion

import * as React from "react"
import { cn } from "@/core/lib/utils"
import { Input } from "@/components/ui/input"
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, X } from "lucide-react"

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

/** Extended props for AibInput with additional customization options */
interface AibInputProps extends Omit<React.ComponentProps<typeof Input>, "ref"> {
  /** Error message to display below the input */
  error?: string
  /** Helper text to display below the input */
  helperText?: string
  /** Whether the input is in a success state */
  success?: boolean
  /** Icon to display on the left side of the input */
  leftIcon?: React.ReactNode
  /** Icon to display on the right side of the input */
  rightIcon?: React.ReactNode
  /** Loading state - shows a spinner on the right side */
  loading?: boolean
  /** Whether to show a clear button to reset the input */
  showClear?: boolean
  /** Callback when clear button is clicked */
  onClear?: () => void
  /** Whether the input is a password field with toggle visibility */
  passwordToggle?: boolean
}

/** Props for AibInputNoSpin component */
export interface AibInputNoSpinProps extends Omit<React.ComponentProps<typeof Input>, "type" | "onChange"> {
  /** Current paid value */
  value: number
  /** Callback when value changes */
  onChange: (value: number) => void
  /** Additional CSS classes for the input wrapper */
  wrapperClassName?: string
}

/** Props for AibInputFraction component */
export interface AibInputFractionProps extends Omit<React.ComponentProps<typeof Input>, "type" | "onChange"> {
  /** Current value */
  value: number
  /** Callback when value changes */
  onChange: (value: number) => void
  /** Additional CSS classes for the input wrapper */
  wrapperClassName?: string
}

/** Props for AibInputSpin component */
interface AibInputSpinProps extends Omit<React.ComponentProps<typeof Input>, "type" | "onChange"> {
  /** Current value */
  value: number
  /** Callback when value changes */
  onChange: (value: number) => void
  /** Additional CSS classes for the input wrapper */
  wrapperClassName?: string
}

/** Props for AibInputProper component */
interface AibInputProperProps extends React.ComponentProps<typeof Input> {
  /** Callback when value changes (receives proper-cased string) */
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void
}

// ============================================================================
// MAIN INPUT COMPONENT
// ============================================================================

/**
 * AibInput - Enhanced input component with error, helper text, and icon support
 * 
 * Features:
 * - Error state with visual feedback and error message
 * - Success state with visual indicator
 * - Helper text for additional context
 * - Left and right icon support
 * - Loading state with spinner
 * - Clear button functionality
 * - Password toggle visibility
 * 
 * @example Basic usage:
 * ```tsx
 * <AibInput placeholder="Enter your name" />
 * ```
 * 
 * @example With error state:
 * ```tsx
 * <AibInput error="This field is required" />
 * ```
 * 
 * @example With helper text:
 * ```tsx
 * <AibInput helperText="Enter your full name" />
 * ```
 * 
 * @example With icons:
 * ```tsx
 * <AibInput leftIcon={<Icon />} rightIcon={<X />} />
 * ```
 * 
 * @example With loading state:
 * ```tsx
 * <AibInput loading />
 * ```
 * 
 * @example With clear button:
 * ```tsx
 * <AibInput showClear onClear={() => setValue('')} />
 * ```
 * 
 * @example Password field with toggle:
 * ```tsx
 * <AibInput type="password" passwordToggle />
 * ```
 */
export const AibInput = React.forwardRef<HTMLInputElement, AibInputProps>(
  (
    {
      className,
      error,
      helperText,
      success,
      leftIcon,
      rightIcon,
      loading,
      showClear,
      onClear,
      passwordToggle,
      type = "text",
      value,
      ...props
    },
    ref
  ) => {
    const [showPassword, setShowPassword] = React.useState(false)
    const inputType = passwordToggle && type === "password" ? (showPassword ? "text" : "password") : type

    const hasValue = value !== "" && value !== undefined && value !== null

    return (
      <div className="w-full">
        <div className="relative">
          {leftIcon && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none">
              {leftIcon}
            </div>
          )}
          
          <Input
            ref={ref}
            type={inputType}
            value={value}
            className={cn(
              leftIcon && "pl-10",
              (rightIcon || loading || showClear || passwordToggle) && "pr-10",
              error && "border-destructive focus-visible:ring-destructive/50",
              success && "border-green-500 focus-visible:ring-green-500/50",
              className
            )}
            {...props}
          />
          
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {loading && (
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            )}
            
            {!loading && showClear && hasValue && (
              <button
                type="button"
                onClick={onClear}
                className="text-muted-foreground hover:text-foreground transition-colors"
                tabIndex={-1}
                aria-label="Clear input"
                title="Clear"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            
            {!loading && passwordToggle && type === "password" && (
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-muted-foreground hover:text-foreground transition-colors"
                tabIndex={-1}
                aria-label={showPassword ? "Hide password" : "Show password"}
                title={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            )}
            
            {!loading && rightIcon && !showClear && !passwordToggle && (
              <div className="text-muted-foreground pointer-events-none">
                {rightIcon}
              </div>
            )}
          </div>
        </div>
        
        {/* Error message */}
        {error && (
          <div className="flex items-center gap-1 mt-1.5 text-sm text-destructive">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
        
        {/* Helper text */}
        {!error && helperText && (
          <div className="flex items-center gap-1 mt-1.5 text-sm text-muted-foreground">
            {success && <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-green-500" />}
            <span>{helperText}</span>
          </div>
        )}
      </div>
    )
  }
)
AibInput.displayName = "AibInput"

// ============================================================================
// SPECIALIZED INPUT VARIANTS
// ============================================================================

/**
 * AibInputNoSpin - Specialized input for Paid amount fields.
 *
 * Features:
 * - Number input with right-aligned text
 * - Styled for table cell usage (compact height, small text)
 * - Supports ref forwarding for focus management
 * - Keyboard navigation support via onKeyDown
 * - Hides browser number spinner buttons
 *
 * @example Basic usage:
 * ```tsx
 * <AibInputNoSpin value={paid} onChange={(val) => setPaid(val)} />
 * ```
 */
export const AibInputNoSpin = React.forwardRef<HTMLInputElement, AibInputNoSpinProps>(
  ({ className, wrapperClassName, value, onChange, onKeyDown, ...props }, ref) => {
    return (
      <div className={cn("inline-block", wrapperClassName)}>
        <Input
          ref={ref}
          type="number"
          spellCheck={false}
          className={cn(
            "w-18 h-7 text-xs text-right",
            "[appearance:textfield]",
            "[&::-webkit-outer-spin-button]:appearance-none",
            "[&::-webkit-inner-spin-button]:appearance-none",
            className
          )}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          onKeyDown={onKeyDown}
          {...props}
        />
      </div>
    )
  }
)
AibInputNoSpin.displayName = "AibInputNoSpin"

/**
 * AibInputFraction - Like AibInputNoSpin, but displays value with 2 decimal places.
 *
 * Features:
 * - Number input with right-aligned text (same size as AibInputNoSpin)
 * - Displays formatted value (1,234.50) when not focused
 * - Shows raw value for editing on focus
 * - Rounds to 2 decimal places on blur
 * - Supports ref forwarding, keyboard navigation
 *
 * @example Basic usage:
 * ```tsx
 * <AibInputFraction value={amount} onChange={(val) => setAmount(val)} />
 * ```
 */
export const AibInputFraction = React.forwardRef<HTMLInputElement, AibInputFractionProps>(
  ({ className, wrapperClassName, value, onChange, onKeyDown, onFocus, onBlur, ...props }, ref) => {
    const [focused, setFocused] = React.useState(false)

    const formatted = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value)

    return (
      <div className={cn("inline-block", wrapperClassName)}>
        <Input
          ref={ref}
          type="text"
          inputMode="decimal"
          spellCheck={false}
          className={cn(
            "w-18 h-7 p-1 text-xs text-right",
            className
          )}
          value={focused ? String(value) : formatted}
          onChange={(e) => {
            const raw = e.target.value.replace(/,/g, '')
            const val = parseFloat(raw)
            if (!isNaN(val)) onChange(val)
          }}
          onKeyDown={onKeyDown}
          onFocus={(e) => {
            setFocused(true)
            onFocus?.(e)
          }}
          onBlur={(e) => {
            setFocused(false)
            const rounded = Math.round(value * 100) / 100
            if (rounded !== value) onChange(rounded)
            onBlur?.(e)
          }}
          {...props}
        />
      </div>
    )
  }
)
AibInputFraction.displayName = "AibInputFraction"

/**
 * AibInputSpin - Specialized input for quantity fields with visible spin buttons.
 *
 * Features:
 * - Number input with right-aligned text
 * - Styled for table cell usage (compact height, small text)
 * - Supports ref forwarding for focus management
 * - Keyboard navigation support via onKeyDown
 * - Shows browser number spinner buttons
 *
 * @example Basic usage:
 * ```tsx
 * <AibInputSpin value={qty} onChange={(val) => setQty(val)} />
 * ```
 */
export const AibInputSpin = React.forwardRef<HTMLInputElement, AibInputSpinProps>(
  ({ className, wrapperClassName, value, onChange, onKeyDown, ...props }, ref) => {
    return (
      <div className={cn("inline-block", wrapperClassName)}>
        <Input
          ref={ref}
          type="number"
          spellCheck={false}
          className={cn(
            "w-16 h-7 text-xs text-right",
            className
          )}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          onKeyDown={onKeyDown}
          {...props}
        />
      </div>
    )
  }
)
AibInputSpin.displayName = "AibInputSpin"

/**
 * AibInputProper - Text input that automatically converts value to proper case.
 *
 * Features:
 * - Converts text to proper case on change (e.g., "hello world" → "Hello World")
 * - Useful for description, name, and title fields
 * - Supports all standard Input props
 *
 * @example Basic usage:
 * ```tsx
 * <AibInputProper value={description} onChange={(e) => setDescription(e.target.value)} />
 * ```
 */
export const AibInputProper = React.forwardRef<HTMLInputElement, AibInputProperProps>(
  ({ className, value, onChange, ...props }, ref) => {
    const toProperCase = (str: string) =>
      str.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase())

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const properCased = toProperCase(e.target.value)
      e.target.value = properCased
      onChange?.(e)
    }

    return (
      <Input
        ref={ref}
        type="text"
        className={className}
        value={value}
        onChange={handleChange}
        {...props}
      />
    )
  }
)
AibInputProper.displayName = "AibInputProper"

// ============================================================================
// EXPORTS
// ============================================================================
