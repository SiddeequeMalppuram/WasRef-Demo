import * as React from "react"
import { cn } from "@/core/lib/utils"
import { useIsTab } from "@/core/hooks/useIsTab"
import AibCombobox, { type AibComboboxProps } from "./AibCombobox"

// Touch-sized combobox for Tab (mobile/tablet) layouts. Desktop renders AibCombobox unchanged.
// Tab-only sizing: taller trigger and option rows, 16px text so the browser does not zoom on focus.
// (Inside the native shell AibCombobox itself skips the focus text-selection — see
// `touchFriendlyFocus` — so the Android Cut/Copy toolbar never covers a form.)
const TAB_INPUT_CLASS = "min-h-11 text-base"
const TAB_OPTION_CLASS = "min-h-11 py-2.5 text-base"

export function AibTabCombo<T = unknown>({
  className,
  inputClassName,
  optionClassName,
  ...props
}: AibComboboxProps<T>) {
  const isTab = useIsTab()

  if (!isTab) {
    return (
      <AibCombobox<T>
        {...props}
        className={className}
        inputClassName={inputClassName}
        optionClassName={optionClassName}
      />
    )
  }

  return (
    <AibCombobox<T>
      {...props}
      className={className}
      inputClassName={cn(TAB_INPUT_CLASS, inputClassName)}
      optionClassName={cn(TAB_OPTION_CLASS, optionClassName)}
    />
  )
}

export default AibTabCombo
