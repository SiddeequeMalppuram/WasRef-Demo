//#region web/src/core/AibComponents/Aiblabel.tsx
/**
 * Reusable label components for common UI patterns.
 * - AibLabel: Enhanced label component with size, weight, and color variants
 */
//#endregion

import * as React from "react"
import * as LabelPrimitive from "@radix-ui/react-label"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/core/lib/utils"

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

/** Size variant for the label component 
 */
export type LabelSize = "xs" | "sm" | "default" | "lg" | "xl"

/** Font weight variant for the label component 
 */
export type LabelWeight = "normal" | "medium" | "semibold" | "bold"

/** Color variant for the label component
 */
export type LabelColor = "default" | "primary" | "secondary" | "destructive" | "muted" | "foreground"

/** Extended props for AibLabel with variant options
 */
export interface AibLabelProps
  extends React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root>,
    VariantProps<typeof labelVariants> {
  /** Size variant for the label text */
  size?: LabelSize
  /** Font weight variant for the label text */
  weight?: LabelWeight
  /** Color variant for the label text */
  color?: LabelColor
}

// ============================================================================
// LABEL VARIANTS
// ============================================================================

/** Class variants for the AibLabel component using class-variance-authority
 *
 * Variants:
 * - size: xs (text-xs), sm (text-sm), default (text-base), lg (text-lg), xl (text-xl)
 * - weight: normal (font-normal), medium (font-medium), semibold (font-semibold), bold (font-bold)
 * - color: default (muted-foreground), primary, secondary, destructive, muted, foreground
 *
 * Defaults: size="sm", weight="medium", color="default"
 */
const labelVariants = cva(
  "font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
  {
    variants: {
      size: {
        xs: "text-xs",
        sm: "text-sm",
        default: "text-base",
        lg: "text-lg",
        xl: "text-xl",
      },
      weight: {
        normal: "font-normal",
        medium: "font-medium",
        semibold: "font-semibold",
        bold: "font-bold",
      },
      color: {
        default: "text-muted-foreground",
        primary: "text-primary",
        secondary: "text-secondary-foreground",
        destructive: "text-destructive",
        muted: "text-muted",
        foreground: "text-foreground",
      },
    },
    defaultVariants: {
      size: "sm",
      weight: "medium",
      color: "default",
    },
  }
)

// ============================================================================
// MAIN LABEL COMPONENT
// ============================================================================

/**
 * AibLabel - Enhanced label component with size, weight, and color variants
 *
 * Features:
 * - Multiple size options (xs, sm, default, lg, xl)
 * - Font weight variants (normal, medium, semibold, bold)
 * - Color variants (default, primary, secondary, destructive, muted, foreground)
 * - Full Radix UI Label primitive support
 * - Disabled state styling
 * - Accessible with proper ref forwarding
 *
 * @example Basic usage:
 * ```tsx
 * <AibLabel>Username</AibLabel>
 * ```
 *
 * @example With size variant:
 * ```tsx
 * <AibLabel size="lg">Large Label</AibLabel>
 * ```
 *
 * @example With weight variant:
 * ```tsx
 * <AibLabel weight="bold">Bold Label</AibLabel>
 * ```
 *
 * @example With color variant:
 * ```tsx
 * <AibLabel color="primary">Primary Label</AibLabel>
 * ```
 *
 * @example With all variants:
 * ```tsx
 * <AibLabel size="xl" weight="bold" color="destructive">Error Label</AibLabel>
 * ```
 *
 * @example With htmlFor attribute:
 * ```tsx
 * <AibLabel htmlFor="username">Username</AibLabel>
 * <input id="username" type="text" />
 * ```
 *
 * @example With custom className:
 * ```tsx
 * <AibLabel className="uppercase">Uppercase Label</AibLabel>
 * ```
 */
const AibLabel = React.forwardRef<
  React.ElementRef<typeof LabelPrimitive.Root>,
  AibLabelProps
>(({ className, size, weight, color, ...props }, ref) => (
  <LabelPrimitive.Root
    ref={ref}
    className={cn(labelVariants({ size, weight, color }), className)}
    {...props}
  />
))
AibLabel.displayName = LabelPrimitive.Root.displayName

// ============================================================================
// EXPORTS
// ============================================================================

export { AibLabel, labelVariants }
