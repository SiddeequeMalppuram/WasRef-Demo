//#region web/src/core/AibComponents/AibOutput.tsx
/**
 * AibOutput — Read-only numeric display matching AibInputNoSpin visual style.
 *
 * Same size (w-20 h-7), same text (text-xs text-right), same border/rounded
 * and same bg-white as AibInputNoSpin, but rendered as a non-interactive <span>.
 * Auto-formats value with 2 decimal places (en-US locale).
 * Optional label renders above the output.
 */
//#endregion

import * as React from "react"
import { cn } from "@/core/lib/utils"
import { Label } from "@/components/ui/label"

export interface AibOutputProps {
  /** Numeric value to display (auto-formatted with 2 decimal places) */
  value: number
  /** Optional label displayed above the output */
  label?: string
  /** Additional CSS classes for the span element */
  className?: string
  /** Additional CSS classes for the wrapper div */
  wrapperClassName?: string
}

export const AibOutput = React.forwardRef<HTMLSpanElement, AibOutputProps>(
  ({ className, wrapperClassName, value, label, ...props }, ref) => {
    const formatted = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value)

    const span = (
      <span
        ref={ref}
        className={cn(
          "flex items-center justify-end",
          "w-18 h-7 p-1.5 text-xs text-right ",
          "rounded-md border border-gray-300 bg-white",
          "px-2",
          className
        )}
        {...props}
      >
        {formatted}
      </span>
    )

    if (!label) {
      return <div className={cn("inline-block", wrapperClassName)}>{span}</div>
    }

    return (
      <div className={cn("space-y-2", wrapperClassName)}>
        <Label className="text-xs">{label}</Label>
        <div className="inline-block">{span}</div>
      </div>
    )
  }
)
AibOutput.displayName = "AibOutput"
