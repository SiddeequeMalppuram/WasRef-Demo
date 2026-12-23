import * as React from "react"
import { createPortal } from 'react-dom'
import { Check, ChevronsUpDown, X, Loader2, AlertCircle, Search, ChevronDown } from "lucide-react"
import { cn } from "@/core/lib/utils"
import { isNativePlatform } from '@/core/lib/Aib.env'
import { parseIDD, formatIDDDateShort } from '@/core/lib/Aib.utils'
/** export Aibfunctions
 *  AibCombobox - A flexible combobox component with search, multi-select, and custom options
 *  AibComboboxGroup - Groups related combobox options together
 *  AibComboboxSeparator - Visual separator between combobox options
 *  AibComboboxIDD - A specialized combobox for displaying paid dates in DD/MM/YYYY format
 *  AibComboCustomer - A specialized combobox for selecting customers with additional data display
 *  AibComboSupplier - A specialized combobox for selecting suppliers with additional data display

*/
// ============================================================================
// TYPES & INTERFACES
// ============================================================================

/** Represents a single option in the combobox */
export interface ComboboxOption<T = string> {
  /** The unique value of the option */
  value: T
  /** The display text for the option */
  label: string
  /** Optional additional data associated with the option */
  data?: Record<string, unknown>
  /** Whether this option is disabled */
  disabled?: boolean
  /** Optional icon to display next to the option */
  icon?: React.ReactNode
}

/** Props for the main AibCombobox component */
export interface AibComboboxProps<T = string> {
  /** Currently selected value(s) */
  value?: T | T[] | null
  /** Callback when selection changes */
  onChange: (value: T | T[] | null) => void
  /** Available options to select from */
  options: ComboboxOption<T>[]
  /** Whether multiple selections are allowed */
  multiple?: boolean
  /** Whether the combobox is disabled */
  disabled?: boolean
  /** Placeholder text for the input */
  placeholder?: string
  /** Whether to allow creating new values not in options */
  allowCreate?: boolean
  /** Enter creates a typed new name instead of auto-selecting a partial match */
  createOnEnter?: boolean
  /** Callback when a new value is created */
  onCreate?: (value: string) => T | Promise<T>
  /** Whether the combobox is in a loading state */
  loading?: boolean
  /** Whether the combobox is in an error state */
  error?: boolean
  /** Error message to display */
  errorMessage?: string
  /** Custom icon for the dropdown trigger */
  icon?: React.ReactNode
  /** Whether to hide the dropdown icon */
  hideIcon?: boolean
  /** Maximum height of the dropdown */
  maxHeight?: string
  /** Number of options to show before scrolling */
  maxVisibleOptions?: number
  /** Whether to show search icon in input */
  showSearchIcon?: boolean
  /** Custom class name for the container */
  className?: string
  /** Custom class name for the input */
  inputClassName?: string
  /** Custom class name for the dropdown */
  dropdownClassName?: string
  /** Whether to allow clearing the selection */
  allowClear?: boolean
  /** Custom clear button icon */
  clearIcon?: React.ReactNode
  /** Custom empty state content */
  emptyContent?: React.ReactNode
  /** Custom error state content */
  errorContent?: React.ReactNode
  /** Custom no results content */
  noResultsContent?: React.ReactNode
  /** Custom loading content */
  loadingContent?: React.ReactNode
  /** Custom create new option content */
  createNewContent?: (value: string) => React.ReactNode
  /** Custom render function for dropdown options
   * Receives the option, whether it's selected, and whether it's focused as arguments
   * Should return a React node to render for that option
   * If not provided, the default rendering will be used (option label with optional icon)
   */
  renderOption?: (option: ComboboxOption<T>, isSelected: boolean, isFocused: boolean) => React.ReactNode
  /** Whether to filter options client-side */
  filterOptions?: boolean
  /** Custom filter function */
  customFilter?: (option: ComboboxOption<T>, searchTerm: string) => boolean
  /** Debounce delay for search input (ms) */
  searchDebounce?: number
  /** Callback when search term changes (for server-side filtering) */
  onSearch?: (searchTerm: string) => void
  /** Initial open state */
  defaultOpen?: boolean
  /** Controlled open state */
  open?: boolean
  /** Callback when open state changes */
  onOpenChange?: (open: boolean) => void
  /** Callback for keyboard events on the input */
  onInputKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void
  /** Disable Enter key option selection (for custom navigation) */
  disableEnterSelect?: boolean
  /** Whether to auto-focus the input on mount */
  autoFocus?: boolean
  /** Whether to open the dropdown on focus. Defaults to true. Set false for keyboard-first grids. */
  openOnFocus?: boolean
  /** Whether to open the dropdown on click. Defaults to true. Set false to require ArrowDown. */
  openOnClick?: boolean
  /** Disable navigation on Enter when selecting an item. For multi-select: Enter stays in combobox. */
  disableEnterNavOnSelect?: boolean
  /** Tab index for the input */
  tabIndex?: number
  /**
   * Touch-friendly focus behaviour: never select the input text (the Android/iOS WebView raises
   * its Cut/Copy/Select-all toolbar on a programmatic selection) and open the list with an empty
   * search so every option is visible. Defaults to `isNativePlatform()`; pass `false` to force the
   * desktop select-and-overtype behaviour inside the native shell.
   */
  touchFriendlyFocus?: boolean
  /** Custom class name for dropdown options (improves spacing and readability) */
  optionClassName?: string
}

// ============================================================================
// ID PAID COMBOBOX TYPES
// ============================================================================

/** Represents a single option in the ID Paid combobox */
export interface AibComboboxIDDOption {
  value: number
  label: string
  data?: Record<string, unknown>
}

/** Props for the AibComboboxIDD component */
export interface AibComboboxIDDProps {
  value?: number
  onChange: (value: number) => void
  options: AibComboboxIDDOption[]
  placeholder?: string
  className?: string
  /** Extra classes applied to the trigger box (merged after the defaults) */
  inputClassName?: string
  disabled?: boolean
  onKeyDown?: (e: React.KeyboardEvent) => void
}

/** Represents a single option in the Customer combobox */
export interface AibComboCustomerOption {
  value: number
  label: string
  data: {
    idCustomer: number
    customerName: string
    phone1: string | null
    phone2: string | null
    city: string | null
    address: string | null
    idDirector: number | null
  }
}

/** Props for the AibComboCustomer component */
export interface AibComboCustomerProps {
  value?: number
  onChange: (value: number) => void
  options: AibComboCustomerOption[]
  placeholder?: string
  className?: string
  disabled?: boolean
  onCreateCustomer?: (searchTerm: string) => void
  onSelect?: (customerId: number) => void
  onKeyDown?: (e: React.KeyboardEvent) => void
  /** Whether to open the dropdown when the input is focused. Defaults to true. */
  openOnFocus?: boolean
  /** Whether to open the dropdown on click. Defaults to true. Set false to require ArrowDown / view-only. */
  openOnClick?: boolean
}

/** Represents a single option in the Supplier combobox */
export interface AibComboSupplierOption {
  value: number
  label: string
  data: {
    idSupplier: number
    supplierName: string
    firstName: string
    lastName: string | null
    phone1: string | null
    phone2: string | null
    city: string | null
    address: string | null
    trn: string | null
  }
}

/** Props for the AibComboSupplier component */
export interface AibComboSupplierProps {
  value?: number
  onChange: (value: number) => void
  options: AibComboSupplierOption[]
  placeholder?: string
  className?: string
  disabled?: boolean
  onCreateSupplier?: (searchTerm: string) => void
  onSelect?: (supplierId: number) => void
  onKeyDown?: (e: React.KeyboardEvent) => void
  /** Whether to open the dropdown when the input is focused. Defaults to true. */
  openOnFocus?: boolean
  /** Whether to open the dropdown on click. Defaults to true. Set false to require ArrowDown / view-only. */
  openOnClick?: boolean
}

/** Represents a single option in the Product combobox */
export interface AibComboProductOption {
  value: number
  label: string
  data: {
    idProduct: number
    idP: number
    barcode: string | null
    description: string | null
    mRate: number
    pRate: number
    sRate: number
  }
}

/** Props for the AibComboProduct component */
export interface AibComboProductProps {
  value?: number
  onChange?: (value: number) => void
  options: AibComboProductOption[]
  placeholder?: string
  className?: string
  disabled?: boolean
  onProductSelect?: (product: AibComboProductOption['data']) => void
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

/**
 * Block wheel-event propagation on a body-portaled dropdown while it is open.
 *
 * Radix modal dialogs (Sheet/Dialog) install `react-remove-scroll`, which adds a
 * non-passive `document` wheel listener that calls `preventDefault()` on any wheel
 * event whose target is OUTSIDE the dialog content (with `noIsolation` defaulting to
 * `false`). Combobox dropdowns are portaled to `document.body`, so they are "outside"
 * and their internal scrolling would be blocked. Stopping propagation at the dropdown
 * (capture phase) prevents the event from ever reaching that document listener, so the
 * dropdown can scroll natively. Mouse click events are unaffected.
 */
function usePortalWheelBlock(ref: React.RefObject<HTMLElement | null>, active: boolean) {
  React.useEffect(() => {
    if (!active) return
    const el = ref.current
    if (!el) return
    const stopWheel = (e: WheelEvent) => e.stopPropagation()
    el.addEventListener('wheel', stopWheel, true)
    return () => el.removeEventListener('wheel', stopWheel, true)
  }, [active, ref])
}

// Viewport-aware dropdown positioning — flips above trigger when there is not enough
// space below (e.g. combobox near bottom of viewport / Windows taskbar).
const DROPDOWN_GAP = 4
const DROPDOWN_SAFE = 8
function parseMaxHeightPx(mh: string | undefined, fallback: number): number {
  if (!mh) return fallback
  const s = mh.trim().toLowerCase()
  if (s.endsWith('rem')) { const n = parseFloat(s); return Number.isFinite(n) ? n * 16 : fallback }
  if (s.endsWith('px')) { const n = parseFloat(s); return Number.isFinite(n) ? n : fallback }
  const n = parseFloat(s); return Number.isFinite(n) ? n : fallback
}
function getViewportAwarePosition(
  triggerRect: DOMRect,
  dropdownEl: HTMLElement | null,
  defaultMaxH: number,
): { top: number; left: number; width: number; maxHeight: number } {
  const viewportH = window.innerHeight
  const viewportW = window.innerWidth
  const width = triggerRect.width
  let left = triggerRect.left
  if (left + width > viewportW - DROPDOWN_SAFE) left = Math.max(DROPDOWN_SAFE, viewportW - width - DROPDOWN_SAFE)
  if (left < DROPDOWN_SAFE) left = DROPDOWN_SAFE
  const actualH = dropdownEl?.offsetHeight || defaultMaxH
  const height = Math.min(actualH, defaultMaxH)
  const spaceBelow = viewportH - triggerRect.bottom - DROPDOWN_GAP - DROPDOWN_SAFE
  const spaceAbove = triggerRect.top - DROPDOWN_GAP - DROPDOWN_SAFE
  // Prefer below when it fits or when more space below than above
  if (spaceBelow >= height || spaceBelow >= spaceAbove) {
    const effectiveMaxH = Math.min(defaultMaxH, Math.max(80, spaceBelow))
    return { top: triggerRect.bottom + DROPDOWN_GAP, left, width, maxHeight: effectiveMaxH }
  }
  const effectiveMaxH = Math.min(defaultMaxH, Math.max(80, spaceAbove))
  const clampedH = Math.min(height, effectiveMaxH)
  const top = Math.max(DROPDOWN_SAFE, triggerRect.top - clampedH - DROPDOWN_GAP)
  return { top, left, width, maxHeight: effectiveMaxH }
}

/**
 * AibCombobox - A flexible combobox component with search, multi-select, and custom options
 * 
 * @description A comprehensive combobox component that supports:
 * - Single and multiple selection modes
 * - Client-side and server-side filtering
 * - Custom option creation
 * - Loading and error states
 * - Keyboard navigation
 * - Accessibility features
 */
export function AibCombobox<T = string>({
  value,
  onChange,
  options,
  multiple = false,
  disabled = false,
  placeholder = "Select or type...",
  allowCreate = false,
  createOnEnter = false,
  onCreate,
  loading = false,
  error = false,
  errorMessage,
  icon,
  hideIcon = false,
  maxHeight = "15rem",
  maxVisibleOptions,
  showSearchIcon = false,
  className,
  inputClassName,
  dropdownClassName,
  optionClassName,
  allowClear = true,
  clearIcon,
  emptyContent,
  errorContent,
  noResultsContent,
  loadingContent,
  createNewContent,
  renderOption,
  filterOptions = true,
  customFilter,
  searchDebounce = 300,
  onSearch,
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  onInputKeyDown,
  disableEnterSelect = false,
  autoFocus = false,
  openOnFocus = true,
  openOnClick = true,
  disableEnterNavOnSelect = false,
  tabIndex,
  touchFriendlyFocus,
}: AibComboboxProps<T>) {
  // Inside the Capacitor shell, never select the input text on focus — the WebView shows the
  // native Cut/Copy/Select-all toolbar over the form. Browsers keep the desktop behaviour.
  const touchFocus = touchFriendlyFocus ?? isNativePlatform()
  // State management
  const [internalOpen, setInternalOpen] = React.useState(defaultOpen)
  const [searchTerm, setSearchTerm] = React.useState("")
  const [focusedIndex, setFocusedIndex] = React.useState(-1)
  const [isCreating, setIsCreating] = React.useState(false)
  const [dropdownPosition, setDropdownPosition] = React.useState({ top: 0, left: 0, width: 0, maxHeight: 240 })
  
  // Refs
  const inputRef = React.useRef<HTMLInputElement>(null)
  const dropdownRef = React.useRef<HTMLDivElement>(null)
  const optionsRef = React.useRef<HTMLDivElement>(null)

  // Controlled/uncontrolled open state
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen
  const setOpen = React.useCallback((newOpen: boolean) => {
    if (controlledOpen === undefined) {
      setInternalOpen(newOpen)
    }
    onOpenChange?.(newOpen)
  }, [controlledOpen, onOpenChange])

  const updatePosition = React.useCallback(() => {
    if (dropdownRef.current) {
      const rect = dropdownRef.current.getBoundingClientRect()
      const defaultMaxH = parseMaxHeightPx(maxHeight, 240)
      setDropdownPosition(getViewportAwarePosition(rect, optionsRef.current, defaultMaxH))
    }
  }, [maxHeight])

  React.useEffect(() => {
    if (open) {
      updatePosition()
      // Re-measure after portal mounts (offsetHeight is 0 on first tick)
      const raf = requestAnimationFrame(() => updatePosition())
      window.addEventListener('scroll', updatePosition, true)
      window.addEventListener('resize', updatePosition)
      return () => {
        cancelAnimationFrame(raf)
        window.removeEventListener('scroll', updatePosition, true)
        window.removeEventListener('resize', updatePosition)
      }
    }
  }, [open, updatePosition])

  // Let the body-portaled dropdown scroll while a Radix modal sheet/dialog is open
  usePortalWheelBlock(optionsRef, open)

  // Debounced search
  const debouncedSearchTerm = React.useMemo(() => {
    let timeout: ReturnType<typeof setTimeout>
    return (term: string) => {
      clearTimeout(timeout)
      timeout = setTimeout(() => {
        onSearch?.(term)
      }, searchDebounce)
    }
  }, [onSearch, searchDebounce])

  // Get current values as array
  const currentValues = React.useMemo(() => {
    if (value === null || value === undefined) return []
    return Array.isArray(value) ? value : [value]
  }, [value])

  // Filter options based on search term, sorted by relevance (starts-with first)
  const filteredOptions = React.useMemo(() => {
    if (!filterOptions || !searchTerm) return options

    const search = searchTerm.toLowerCase()
    const filtered = options.filter((option) => {
      if (customFilter) {
        return customFilter(option, search)
      }
      return option.label.toLowerCase().includes(search) ||
             String(option.value).toLowerCase().includes(search)
    })

    // Sort: label starts-with > label contains > rest
    return filtered.sort((a, b) => {
      const aLabel = a.label.toLowerCase()
      const bLabel = b.label.toLowerCase()
      const aStarts = aLabel.startsWith(search)
      const bStarts = bLabel.startsWith(search)
      if (aStarts && !bStarts) return -1
      if (!aStarts && bStarts) return 1
      return aLabel.localeCompare(bLabel)
    })
  }, [options, searchTerm, filterOptions, customFilter])

  // Check if search term matches any option
  const hasExactMatch = React.useMemo(() => {
    if (!searchTerm) return false
    return options.some(option => 
      option.label.toLowerCase() === searchTerm.toLowerCase() ||
      String(option.value).toLowerCase() === searchTerm.toLowerCase()
    )
  }, [options, searchTerm])

  // "Create" and "Cancel" rows are focusable extras rendered after the options.
  const visibleOptions = filteredOptions.length
  const createVisible = allowCreate && searchTerm && !hasExactMatch
  const navCount = visibleOptions + (createVisible ? 2 : 0)

  // Handle input change
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value
    setSearchTerm(newValue)
    debouncedSearchTerm(newValue)
    setFocusedIndex(-1)
    
    // Auto-open dropdown when typing
    if (!open && newValue) {
      setOpen(true)
    }
  }

  // Handle option selection
  const handleSelectOption = async (option: ComboboxOption<T>) => {
    if (option.disabled) return

    if (multiple) {
      const isSelected = currentValues.includes(option.value)
      const newValues = isSelected
        ? currentValues.filter(v => v !== option.value)
        : [...currentValues, option.value]
      onChange(newValues.length > 0 ? newValues : null)
    } else {
      onChange(option.value)
      setOpen(false)
    }
    setSearchTerm("")
  }

  // Handle creating new option
  const handleCreateNew = async () => {
    if (!allowCreate || !onCreate || !searchTerm || hasExactMatch) return

    setIsCreating(true)
    try {
      const newValue = await onCreate(searchTerm)
      if (multiple) {
        onChange([...currentValues, newValue])
      } else {
        onChange(newValue)
      }
      setSearchTerm("")
      setOpen(false)
    } catch (err) {
      console.error("Error creating new option:", err)
    } finally {
      setIsCreating(false)
    }
  }

  // Cancel the create-new flow: clear search and close the dropdown
  const handleCancelCreate = () => {
    setSearchTerm("")
    setOpen(false)
    setFocusedIndex(-1)
    if (inputRef.current) {
      inputRef.current.focus()
    }
  }

  // Handle clear selection
  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    onChange(null)
    setSearchTerm("")
    if (inputRef.current) {
      inputRef.current.focus()
    }
  }

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // --- Priority: Handle Enter selection BEFORE external handlers ---
    // When Enter is pressed and an item is focused in the dropdown,
    // select it first, then allow external handlers for navigation.
    // This prevents the issue where onInputKeyDown moves focus away
    // before the selection can occur (when disableEnterSelect is true).
    if (e.key === 'Enter' && focusedIndex >= 0 && focusedIndex < navCount) {
      e.preventDefault()
      if (focusedIndex < visibleOptions) {
        // An actual option is highlighted - select it
        handleSelectOption(filteredOptions[focusedIndex])
      } else if (createVisible && focusedIndex === visibleOptions) {
        // "Create" row highlighted
        handleCreateNew()
        return
      } else if (createVisible && focusedIndex === visibleOptions + 1) {
        // "Cancel" row highlighted
        handleCancelCreate()
        return
      }
      // After selection, call external handler for navigation (e.g. move to next field)
      // Skip if disableEnterNavOnSelect (for multi-select: stay in combobox)
      if (onInputKeyDown && !disableEnterNavOnSelect) {
        onInputKeyDown(e)
      }
      return
    }

    // Call onInputKeyDown first to allow external handlers to intercept keys
    if (onInputKeyDown) {
      onInputKeyDown(e)
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault()
        if (!open) setOpen(true)
        setFocusedIndex(prev => (prev < navCount - 1 ? prev + 1 : prev))
        break
      case "ArrowUp":
        e.preventDefault()
        setFocusedIndex(prev => (prev > 0 ? prev - 1 : -1))
        break
      case "Enter":
        if (disableEnterSelect) {
          return
        }
        e.preventDefault()
        if (focusedIndex >= 0 && focusedIndex < visibleOptions) {
          // Option highlighted via Arrow keys - select it
          handleSelectOption(filteredOptions[focusedIndex])
        } else if (createVisible && focusedIndex === visibleOptions) {
          // "Create" row highlighted
          handleCreateNew()
        } else if (createVisible && focusedIndex === visibleOptions + 1) {
          // "Cancel" row highlighted
          handleCancelCreate()
        } else if (createOnEnter && allowCreate && !hasExactMatch && searchTerm) {
          // Typed text is a new name - create it instead of picking a partial match
          handleCreateNew()
        } else if (visibleOptions === 1) {
          // Exactly one option matches - auto-select it
          handleSelectOption(filteredOptions[0])
        } else if (visibleOptions > 1 && searchTerm) {
          // Multiple options match while typing - select the first one
          handleSelectOption(filteredOptions[0])
        } else {
          // No match / no options — close dropdown only (keep searchTerm for display)
          setOpen(false)
          setFocusedIndex(-1)
        }
        break
      case "Escape":
        setSearchTerm("")
        setOpen(false)
        setFocusedIndex(-1)
        break
      case "Tab":
        setOpen(false)
        break
      case "Backspace":
        if (!searchTerm && currentValues.length > 0 && multiple) {
          onChange(currentValues.slice(0, -1).length > 0 ? currentValues.slice(0, -1) : null)
        }
        break
    }
  }

  // Handle focus and blur
  const handleFocus = () => {
    if (!disabled) {
      if (openOnFocus) {
        setOpen(true)
      }
      // Touch: keep the field text untouched — a programmatic selection raises the OS
      // Cut/Copy toolbar and the selection handles inside the Android WebView.
      if (touchFocus) return
      if (!multiple && currentValues.length > 0) {
        const option = options.find(opt => opt.value === currentValues[0])
        setSearchTerm(option?.label || "")
      }
      // Select after the searchTerm-driven re-render commits, so a click/typing
      // replaces the current text instead of appending to it.
      requestAnimationFrame(() => {
        if (inputRef.current) {
          inputRef.current.select()
        }
      })
    }
  }

  // Click-to-open when openOnFocus is disabled (replaces focus-open for mouse users)
  const handleInputClick = () => {
    if (!disabled && !open && openOnClick) {
      if (!multiple && currentValues.length > 0) {
        if (touchFocus) {
          // Touch: open with an empty search so the whole list is visible and tap-to-pick works
          setSearchTerm("")
        } else {
          // Reopening with a selection: reset any stale search text and show the
          // selected label so typing filters from a clean slate (no append).
          const option = options.find(opt => opt.value === currentValues[0])
          setSearchTerm(option?.label || "")
          requestAnimationFrame(() => {
            if (inputRef.current) inputRef.current.select()
          })
        }
      }
      setOpen(true)
    }
  }

  // Handle clicking outside
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node
      const isInsideTrigger = dropdownRef.current && dropdownRef.current.contains(target)
      const isInsideDropdown = optionsRef.current && optionsRef.current.contains(target)
      if (!isInsideTrigger && !isInsideDropdown) {
        setOpen(false)
        setSearchTerm("")
      }
    }

    if (open) {
      document.addEventListener("mousedown", handleClickOutside)
      return () => document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [open])

  // Scroll focused option into view
  React.useEffect(() => {
    if (focusedIndex >= 0 && optionsRef.current) {
      const optionElements = optionsRef.current.querySelectorAll("[data-option-index]")
      const focusedElement = optionElements[focusedIndex] as HTMLElement
      if (focusedElement) {
        focusedElement.scrollIntoView({ block: "nearest" })
      }
    }
  }, [focusedIndex])

  // Get display text for input
  const getDisplayText = () => {
    if (multiple) {
      return currentValues.length > 0 ? `${currentValues.length} selected` : ""
    }
    if (open) {
      return searchTerm
    }
    if (currentValues.length > 0) {
      const option = options.find(opt => opt.value === currentValues[0])
      return option?.label || String(currentValues[0])
    }
    return searchTerm
  }

  // Render selected items for multi-select
  const renderSelectedItems = () => {
    if (!multiple || currentValues.length === 0) return null

    return (
      <div className="flex flex-wrap gap-1">
        {currentValues.map((val) => {
          const option = options.find(opt => opt.value === val)
          return (
            <span
              key={String(val)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-secondary text-secondary-foreground text-xs"
            >
              {option?.label || String(val)}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onChange(currentValues.filter(v => v !== val).length > 0 ? currentValues.filter(v => v !== val) : null)
                }}
                className="hover:text-destructive"
                disabled={disabled}
                aria-label={`Remove ${option?.label || String(val)}`}
                title={`Remove ${option?.label || String(val)}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )
        })}
      </div>
    )
  }

  return (
    <div className={cn("relative w-full", className)} ref={dropdownRef}>
      {/* Input trigger */}
      <div
        className={cn(
          "flex h-9 w-full items-center justify-between whitespace-nowrap rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background",
          "focus-within:outline-none focus-within:ring-1 focus-within:ring-ring focus-within:ring-offset-2",
          "disabled:cursor-not-allowed disabled:opacity-50",
          error && "border-destructive focus-within:ring-destructive",
          inputClassName
        )}
      >
        <div className="flex flex-1 items-center gap-2 min-w-0">
          {showSearchIcon && <Search className="h-4 w-4 text-muted-foreground flex-shrink-0" />}
          {multiple ? (
            <div className="flex-1 min-w-0">
              {renderSelectedItems()}
              <input
                ref={inputRef}
                type="text"
                value={searchTerm}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                onFocus={handleFocus}
                onClick={handleInputClick}
                placeholder={currentValues.length === 0 ? placeholder : ""}
                disabled={disabled}
                autoFocus={autoFocus}
                tabIndex={tabIndex}
                className={cn(
                  "flex-1 min-w-0 bg-transparent border-none outline-none text-sm",
                  "placeholder:text-muted-foreground",
                  "disabled:cursor-not-allowed disabled:opacity-50"
                )}
              />
            </div>
          ) : (
            <input
              ref={inputRef}
              type="text"
              value={getDisplayText()}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              onFocus={handleFocus}
              onClick={handleInputClick}
              placeholder={placeholder}
              disabled={disabled}
              autoFocus={autoFocus}
              tabIndex={tabIndex}
              className={cn(
                "flex-1 min-w-0 bg-transparent border-none outline-none text-sm",
                "placeholder:text-muted-foreground",
                "disabled:cursor-not-allowed disabled:opacity-50"
              )}
            />
          )}
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-1 flex-shrink-0">
          {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
          {allowClear && currentValues.length > 0 && !loading && (
            <button
              type="button"
              onClick={handleClear}
              className="h-5 w-5 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
              disabled={disabled}
            >
              {clearIcon || <X className="h-4 w-4" />}
            </button>
          )}
          {!hideIcon && !loading && (
            <button
              type="button"
              onClick={() => setOpen(!open)}
              className="h-5 w-5 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
              disabled={disabled}
            >
              {icon || <ChevronsUpDown className={cn("h-4 w-4", open && "rotate-180 transition-transform")} />}
            </button>
          )}
        </div>
      </div>

      {/* Error message */}
      {error && errorMessage && (
        <p className="mt-1 text-xs text-destructive">{errorMessage}</p>
      )}

      {/* Dropdown */}
      {open && createPortal(
        <div
          className={cn(
            "fixed z-[100] pointer-events-auto overflow-y-auto rounded-md border bg-popover text-popover-foreground shadow-md",
            dropdownClassName
          )}
          style={{
            top: dropdownPosition.top,
            left: dropdownPosition.left,
            width: dropdownPosition.width,
            maxHeight: dropdownPosition.maxHeight,
          }}
          ref={optionsRef}
        >
          {loading ? (
            <div className="flex flex-col items-center justify-center py-8 text-sm text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin mb-2" />
              {loadingContent || "Loading options..."}
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-8 text-sm text-muted-foreground">
              <AlertCircle className="h-8 w-8 text-destructive mb-2" />
              {errorContent || errorMessage || "An error occurred loading options"}
            </div>
          ) : options.length === 0 ? (
            <div className="py-1">
              <div className="px-3 py-8 text-sm text-muted-foreground text-center">
                {emptyContent || "No options available"}
              </div>
              {allowCreate && searchTerm && !hasExactMatch && (
                <div
                  data-option-index={0}
                  onClick={handleCreateNew}
                  className={cn(
                    "relative flex cursor-pointer select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none transition-colors",
                    "hover:bg-accent hover:text-accent-foreground border-t mt-1 pt-2",
                    focusedIndex === 0 && "bg-accent",
                    isCreating && "opacity-50 cursor-wait"
                  )}
                >
                  <span className="mr-2 text-muted-foreground">
                    <Check className="h-4 w-4" />
                  </span>
                  <span className="flex-1">
                    {createNewContent ? createNewContent(searchTerm) : (
                      <>Create "{searchTerm}"</>
                    )}
                  </span>
                </div>
              )}
              {allowCreate && searchTerm && !hasExactMatch && (
                <div
                  data-option-index={1}
                  onClick={handleCancelCreate}
                  className={cn(
                    "relative flex cursor-pointer select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none transition-colors",
                    "hover:bg-destructive/10 hover:text-destructive",
                    focusedIndex === 1 && "bg-destructive/10 text-destructive"
                  )}
                >
                  <span className="mr-2 text-muted-foreground">
                    <X className="h-4 w-4" />
                  </span>
                  <span className="flex-1">Cancel</span>
                </div>
              )}
            </div>
          ) : filteredOptions.length === 0 ? (
            <div className="py-1">
              <div className="px-3 py-8 text-sm text-muted-foreground text-center">
                {noResultsContent || "No results found"}
              </div>
              {allowCreate && searchTerm && !hasExactMatch && (
                <div
                  data-option-index={0}
                  onClick={handleCreateNew}
                  className={cn(
                    "relative flex cursor-pointer select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none transition-colors",
                    "hover:bg-accent hover:text-accent-foreground border-t mt-1 pt-2",
                    focusedIndex === 0 && "bg-accent",
                    isCreating && "opacity-50 cursor-wait"
                  )}
                >
                  <span className="mr-2 text-muted-foreground">
                    <Check className="h-4 w-4" />
                  </span>
                  <span className="flex-1">
                    {createNewContent ? createNewContent(searchTerm) : (
                      <>Create "{searchTerm}"</>
                    )}
                  </span>
                </div>
              )}
              {allowCreate && searchTerm && !hasExactMatch && (
                <div
                  data-option-index={1}
                  onClick={handleCancelCreate}
                  className={cn(
                    "relative flex cursor-pointer select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none transition-colors",
                    "hover:bg-destructive/10 hover:text-destructive",
                    focusedIndex === 1 && "bg-destructive/10 text-destructive"
                  )}
                >
                  <span className="mr-2 text-muted-foreground">
                    <X className="h-4 w-4" />
                  </span>
                  <span className="flex-1">Cancel</span>
                </div>
              )}
            </div>
          ) : (
            <div className="py-1">
              {filteredOptions.slice(0, maxVisibleOptions).map((option, index) => {
                const isSelected = currentValues.includes(option.value)
                const isFocused = focusedIndex === index

                if (renderOption) {
                  return (
                    <div
                      key={`${option.value}-${index}`}
                      data-option-index={index}
                      onClick={() => !option.disabled && handleSelectOption(option)}
                      className={cn(
                        "relative flex cursor-pointer select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none transition-colors",
                        "hover:bg-accent hover:text-accent-foreground",
                        isSelected && "bg-accent text-accent-foreground",
                        isFocused && "bg-accent",
                        option.disabled && "opacity-50 cursor-not-allowed hover:bg-transparent"
                      )}
                    >
                      {renderOption(option, isSelected, isFocused)}
                      {isSelected && (
                        <span className="absolute right-2 flex h-3.5 w-3.5 items-center justify-center">
                          <Check className="h-4 w-4" />
                        </span>
                      )}
                    </div>
                  )
                }

                return (
                  <div
                    key={`${option.value}-${index}`}
                    data-option-index={index}
                    onClick={() => !option.disabled && handleSelectOption(option)}
                    className={cn(
                      "relative flex cursor-pointer select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none transition-colors",
                      "hover:bg-accent hover:text-accent-foreground",
                      isSelected && "bg-accent text-accent-foreground",
                      isFocused && "bg-accent",
                      option.disabled && "opacity-50 cursor-not-allowed hover:bg-transparent",
                      optionClassName
                    )}
                  >
                    {option.icon && <span className="mr-2 flex-shrink-0">{option.icon}</span>}
                    <span className="flex-1 truncate">{option.label}</span>
                    {isSelected && (
                      <span className="absolute right-2 flex h-3.5 w-3.5 items-center justify-center">
                        <Check className="h-4 w-4" />
                      </span>
                    )}
                  </div>
                )
              })}
              {allowCreate && searchTerm && !hasExactMatch && (
                <div
                  data-option-index={visibleOptions}
                  onClick={handleCreateNew}
                  className={cn(
                    "relative flex cursor-pointer select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none transition-colors",
                    "hover:bg-accent hover:text-accent-foreground border-t mt-1 pt-2",
                    focusedIndex === visibleOptions && "bg-accent",
                    isCreating && "opacity-50 cursor-wait"
                  )}
                >
                  <span className="mr-2 text-muted-foreground">
                    <Check className="h-4 w-4" />
                  </span>
                  <span className="flex-1">
                    {createNewContent ? createNewContent(searchTerm) : (
                      <>Create "{searchTerm}"</>
                    )}
                  </span>
                </div>
              )}
              {allowCreate && searchTerm && !hasExactMatch && (
                <div
                  data-option-index={visibleOptions + 1}
                  onClick={handleCancelCreate}
                  className={cn(
                    "relative flex cursor-pointer select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none transition-colors",
                    "hover:bg-destructive/10 hover:text-destructive",
                    focusedIndex === visibleOptions + 1 && "bg-destructive/10 text-destructive"
                  )}
                >
                  <span className="mr-2 text-muted-foreground">
                    <X className="h-4 w-4" />
                  </span>
                  <span className="flex-1">Cancel</span>
                </div>
              )}
            </div>
          )}
        </div>,
        document.body
      )}
    </div>
  )
}

// ============================================================================
// HELPER COMPONENTS
// ============================================================================

/**
 * AibComboboxGroup - Groups related combobox options together
 */
export interface AibComboboxGroupProps {
  label: string
  children: React.ReactNode
  className?: string
}

export function AibComboboxGroup({ label, children, className }: AibComboboxGroupProps) {
  return (
    <div className={cn("py-1", className)}>
      <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
        {label}
      </div>
      {children}
    </div>
  )
}

/**
 * AibComboboxSeparator - Visual separator between combobox options
 */
export interface AibComboboxSeparatorProps {
  className?: string
}

export function AibComboboxSeparator({ className }: AibComboboxSeparatorProps) {
  return (
    <div className={cn("my-1 h-px bg-border", className)} />
  )
}

// ============================================================================
// ID PAID COMBOBOX
// ============================================================================



/**
 * AibComboboxIDD - A specialized combobox for displaying paid dates in DD/MM/YYYY format
 * Uses portal-based dropdown positioning for better z-index handling
 */
export function AibComboboxIDD({
  value,
  onChange,
  options,
  placeholder = 'Paid Date',
  className,
  inputClassName,
  disabled = false,
  onKeyDown,
}: AibComboboxIDDProps) {
  const currentValue = value !== undefined && value !== null ? Number(value) : undefined
  const optionsWithCurrent = options.some(opt => opt.value === currentValue)
    ? options
    : currentValue !== undefined
      ? [...options, { value: currentValue, label: formatIDDDateShort(currentValue), data: { IDDate: currentValue, WDay: '' } }]
      : options

  const selectedOption = optionsWithCurrent.find(opt => opt.value === currentValue)
  const [dropdownOpen, setDropdownOpen] = React.useState(false)
  const [focusedIndex, setFocusedIndex] = React.useState(-1)
  const [dropdownPosition, setDropdownPosition] = React.useState({ top: 0, left: 0, width: 0, maxHeight: 240 })
  const triggerRef = React.useRef<HTMLDivElement>(null)
  const dropdownRef = React.useRef<HTMLDivElement>(null)
  const optionsListRef = React.useRef<HTMLDivElement>(null)

  const handleSelectOption = (optionValue: number) => {
    onChange(optionValue)
    setDropdownOpen(false)
    setFocusedIndex(-1)
  }

  const updatePosition = React.useCallback(() => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      setDropdownPosition(getViewportAwarePosition(rect, dropdownRef.current, 240))
    }
  }, [])

  React.useEffect(() => {
    if (dropdownOpen) {
      updatePosition()
      const raf = requestAnimationFrame(() => updatePosition())
      window.addEventListener('scroll', updatePosition, true)
      window.addEventListener('resize', updatePosition)
      const handleClickOutside = (e: MouseEvent) => {
        const target = e.target as Node
        const isInsideTrigger = triggerRef.current && triggerRef.current.contains(target)
        const isInsideDropdown = dropdownRef.current && dropdownRef.current.contains(target)
        if (!isInsideTrigger && !isInsideDropdown) {
          setDropdownOpen(false)
          setFocusedIndex(-1)
        }
      }
      document.addEventListener('mousedown', handleClickOutside)
      return () => {
        cancelAnimationFrame(raf)
        window.removeEventListener('scroll', updatePosition, true)
        window.removeEventListener('resize', updatePosition)
        document.removeEventListener('mousedown', handleClickOutside)
      }
    } else {
      setFocusedIndex(-1)
    }
  }, [dropdownOpen, updatePosition])

  // Let the body-portaled dropdown scroll while a Radix modal sheet/dialog is open
  usePortalWheelBlock(dropdownRef, dropdownOpen)

  // Scroll focused option into view
  React.useEffect(() => {
    if (focusedIndex >= 0 && optionsListRef.current) {
      const optionElements = optionsListRef.current.querySelectorAll('[data-option-index]')
      const focusedElement = optionElements[focusedIndex] as HTMLElement
      if (focusedElement) {
        focusedElement.scrollIntoView({ block: 'nearest' })
      }
    }
  }, [focusedIndex])

  return (
    <>
      <div ref={triggerRef} className={cn('w-36', className)}>
        <div
          tabIndex={0}
          onKeyDown={(e) => {
            const visibleOptions = optionsWithCurrent.length
            if (e.key === 'Enter') {
              e.preventDefault()
              if (dropdownOpen && focusedIndex >= 0 && focusedIndex < visibleOptions) {
                // Select the highlighted option when dropdown is open
                handleSelectOption(optionsWithCurrent[focusedIndex].value)
                return
              }
              // Dropdown closed (or no highlight) → forward to external handler (advance to next field)
              setDropdownOpen(false)
              setFocusedIndex(-1)
              onKeyDown?.(e)
              return
            }
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              if (!dropdownOpen) {
                setDropdownOpen(true)
              } else {
                setFocusedIndex(prev => (prev < visibleOptions - 1 ? prev + 1 : prev))
              }
              return
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault()
              if (dropdownOpen) {
                setFocusedIndex(prev => (prev > 0 ? prev - 1 : -1))
              }
              return
            }
            if (e.key === 'Escape') {
              e.preventDefault()
              setDropdownOpen(false)
              setFocusedIndex(-1)
              return
            }
            onKeyDown?.(e)
          }}
          className={cn(
            'flex h-7 w-full items-center justify-between whitespace-nowrap rounded-md border border-input bg-transparent px-2 py-0.5 text-xs shadow-sm cursor-pointer transition-colors',
            disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-accent/50',
            inputClassName
          )}
          onClick={() => !disabled && setDropdownOpen(!dropdownOpen)}
        >
          <span className="flex-1 truncate">{selectedOption?.label || placeholder}</span>
          <ChevronDown className="h-3 w-3 text-muted-foreground" />
        </div>
      </div>
      {dropdownOpen && createPortal(
        <div
          ref={dropdownRef}
          className="fixed z-[100] pointer-events-auto overflow-y-auto rounded-md border bg-popover text-popover-foreground shadow-md text-xs"
          style={{
            top: dropdownPosition.top,
            left: dropdownPosition.left,
            width: dropdownPosition.width,
            maxHeight: dropdownPosition.maxHeight,
          }}
        >
          <div ref={optionsListRef} className="py-1">
            {optionsWithCurrent.map((option, index) => {
              const isSelected = option.value === currentValue
              return (
                <div
                  key={`${option.value}-${index}`}
                  data-option-index={index}
                  onMouseDown={(e) => {
                    e.preventDefault()
                    handleSelectOption(option.value)
                  }}
                  onMouseEnter={() => setFocusedIndex(index)}
                  className={cn(
                    'relative flex cursor-pointer select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground',
                    isSelected && 'bg-accent text-accent-foreground',
                    focusedIndex === index && 'bg-accent/50 text-accent-foreground'
                  )}
                >
                  <span className="flex-1">{option.label}</span>
                  {isSelected && (
                    <span className="absolute right-2 flex h-3.5 w-3.5 items-center justify-center">
                      <Check className="h-4 w-4" />
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        </div>,
        document.body
      )}
    </>
  )
}

// ============================================================================
// CUSTOMER COMBOBOX
// ============================================================================

/**
 * AibComboCustomer - A specialized combobox for selecting customers with search by name, ID, phone, and city
 * Uses portal-based dropdown positioning for better z-index handling
 */
export function AibComboCustomer({
  value,
  onChange,
  options,
  placeholder = 'Search customer...',
  className,
  disabled = false,
  onCreateCustomer,
  onSelect,
  onKeyDown,
  openOnFocus = true,
  openOnClick = true,
}: AibComboCustomerProps) {
  // Native WebView only: selecting text programmatically raises Android's Cut/Copy toolbar.
  // In a browser (even a narrow Tab layout) keep the desktop select-and-overtype behaviour.
  const touchFriendlyFocus = isNativePlatform()
  const currentValue = value !== undefined && value !== null ? Number(value) : undefined
  const optionsWithCurrent = options.some(opt => opt.value === currentValue)
    ? options
    : currentValue !== undefined
      ? [...options, { value: currentValue, label: 'Unknown', data: { idCustomer: currentValue, customerName: 'Unknown', phone1: null, phone2: null, city: null, address: null, idDirector: null } }]
      : options

  const selectedOption = optionsWithCurrent.find(opt => opt.value === currentValue)
  const [dropdownOpen, setDropdownOpen] = React.useState(false)
  const [searchTerm, setSearchTerm] = React.useState('')
  const [focusedIndex, setFocusedIndex] = React.useState(-1)
  const [dropdownPosition, setDropdownPosition] = React.useState({ top: 0, left: 0, width: 0, maxHeight: 240 })
  const triggerRef = React.useRef<HTMLDivElement>(null)
  const dropdownRef = React.useRef<HTMLDivElement>(null)
  const optionsListRef = React.useRef<HTMLDivElement>(null)

  const filteredOptions = React.useMemo(() => {
    if (!searchTerm.trim()) return optionsWithCurrent
    const searchLower = searchTerm.toLowerCase().trim()
    return optionsWithCurrent
      .filter((option) => {
        const customer = option.data
        if (!customer) return false
        const matchesName = customer.customerName ? customer.customerName.toLowerCase().includes(searchLower) : false
        const matchesId = String(customer.idCustomer).includes(searchLower)
        const matchesPhone1 = customer.phone1 ? customer.phone1.toLowerCase().includes(searchLower) : false
        const matchesPhone2 = customer.phone2 ? customer.phone2.toLowerCase().includes(searchLower) : false
        const matchesCity = customer.city ? customer.city.toLowerCase().includes(searchLower) : false
        const matchesAddress = customer.address ? customer.address.toLowerCase().includes(searchLower) : false
        return matchesName || matchesId || matchesPhone1 || matchesPhone2 || matchesCity || matchesAddress
      })
      .sort((a, b) => {
        const aName = a.data?.customerName?.toLowerCase() || ''
        const bName = b.data?.customerName?.toLowerCase() || ''
        const aStarts = aName.startsWith(searchLower)
        const bStarts = bName.startsWith(searchLower)
        if (aStarts && !bStarts) return -1
        if (!aStarts && bStarts) return 1
        return aName.localeCompare(bName)
      })
  }, [optionsWithCurrent, searchTerm])

  const updatePosition = React.useCallback(() => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      setDropdownPosition(getViewportAwarePosition(rect, dropdownRef.current, 240))
    }
  }, [])

  React.useEffect(() => {
    if (dropdownOpen) {
      updatePosition()
      const raf = requestAnimationFrame(() => updatePosition())
      window.addEventListener('scroll', updatePosition, true)
      window.addEventListener('resize', updatePosition)
      const handleClickOutside = (e: MouseEvent) => {
        const target = e.target as Node
        const isInsideTrigger = triggerRef.current && triggerRef.current.contains(target)
        const isInsideDropdown = dropdownRef.current && dropdownRef.current.contains(target)
        if (!isInsideTrigger && !isInsideDropdown) {
          setDropdownOpen(false)
          setSearchTerm('')
          setFocusedIndex(-1)
        }
      }
      document.addEventListener('mousedown', handleClickOutside)
      return () => {
        cancelAnimationFrame(raf)
        window.removeEventListener('scroll', updatePosition, true)
        window.removeEventListener('resize', updatePosition)
        document.removeEventListener('mousedown', handleClickOutside)
      }
    }
  }, [dropdownOpen, updatePosition])

  // Let the body-portaled dropdown scroll while a Radix modal sheet/dialog is open
  usePortalWheelBlock(dropdownRef, dropdownOpen)

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const visibleOptions = filteredOptions.length

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        if (!dropdownOpen) {
          setDropdownOpen(true)
        }
        setFocusedIndex(prev => (prev < visibleOptions - 1 ? prev + 1 : prev))
        break
      case 'ArrowUp':
        e.preventDefault()
        setFocusedIndex(prev => (prev > 0 ? prev - 1 : -1))
        break
      case 'Enter':
        e.preventDefault()
        if (focusedIndex >= 0 && focusedIndex < visibleOptions) {
          handleSelect(filteredOptions[focusedIndex])
        } else if (visibleOptions > 0) {
          // No option highlighted — select the first one
          handleSelect(filteredOptions[0])
        } else if (onCreateCustomer && searchTerm.trim()) {
          // No match found - open customer sheet
          onCreateCustomer(searchTerm.trim())
          setDropdownOpen(false)
          setSearchTerm('')
        }
        break
      case 'Escape':
        setDropdownOpen(false)
        setSearchTerm('')
        setFocusedIndex(-1)
        break
      case 'Tab':
        setDropdownOpen(false)
        setFocusedIndex(-1)
        break
    }
  }

  React.useEffect(() => {
    if (focusedIndex >= 0 && optionsListRef.current) {
      const optionElements = optionsListRef.current.querySelectorAll('[data-option-index]')
      const focusedElement = optionElements[focusedIndex] as HTMLElement
      if (focusedElement) {
        focusedElement.scrollIntoView({ block: 'nearest' })
      }
    }
  }, [focusedIndex])

  const handleSelect = (option: AibComboCustomerOption) => {
    onChange(option.value)
    onSelect?.(option.value)
    setDropdownOpen(false)
    setSearchTerm('')
    setFocusedIndex(-1)
  }

  // Click-to-open when openOnFocus is disabled (replaces focus-open for mouse users)
  const handleInputClick = () => {
    if (!disabled && !dropdownOpen && openOnClick) {
      setDropdownOpen(true)
    }
  }

  const selectedCustomerName = selectedOption?.data?.customerName?.trim()
  const selectedDisplayLabel = selectedCustomerName
    ? `${selectedCustomerName} - ${selectedOption.value}`
    : selectedOption
      ? `Customer #${selectedOption.value}`
      : undefined
  const displayText = dropdownOpen ? searchTerm : (selectedDisplayLabel || placeholder)

  return (
    <>
      <div ref={triggerRef} className={cn('w-full', className)}>
        <div className="relative">
          <input
            type="text"
            value={displayText}
            onChange={(e) => {
              setSearchTerm(e.target.value)
              if (!dropdownOpen) setDropdownOpen(true)
              setFocusedIndex(-1)
            }}
            onFocus={(e) => {
              if (disabled) return
              if (openOnFocus) {
                setDropdownOpen(true)
              }
              if (touchFriendlyFocus) return
              setSearchTerm(selectedDisplayLabel || '')
              // Select all text after React updates the DOM value
              setTimeout(() => {
                e.target.select()
              }, 0)
            }}
            onClick={handleInputClick}
            onKeyDown={(e) => { handleKeyDown(e); onKeyDown?.(e) }}
            placeholder={placeholder}
            disabled={disabled}
            className={cn(
              'flex h-8 w-full items-center justify-between whitespace-nowrap rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm cursor-default transition-colors',
              disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-accent/50'
            )}
          />
          <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        </div>
      </div>
      {dropdownOpen && createPortal(
        <div
          ref={dropdownRef}
          className="fixed z-[100] pointer-events-auto overflow-y-auto rounded-md border bg-popover text-popover-foreground shadow-md"
          style={{
            top: dropdownPosition.top,
            left: dropdownPosition.left,
            width: dropdownPosition.width,
            maxHeight: dropdownPosition.maxHeight,
          }}
        >
          <div ref={optionsListRef} className="py-1">
            {filteredOptions.length === 0 ? (
              <div className="py-1">
                {searchTerm.trim() && onCreateCustomer ? (
                  <div
                    data-option-index={0}
                    onClick={() => {
                      onCreateCustomer(searchTerm.trim())
                      setDropdownOpen(false)
                      setSearchTerm('')
                    }}
                    className="relative flex cursor-pointer select-none items-center rounded-sm py-2 pl-3 pr-8 text-sm outline-none transition-colors hover:bg-green-50 text-green-700 font-medium border-t"
                  >
                    <span>+ Add &quot;{searchTerm.trim()}&quot; as new customer</span>
                  </div>
                ) : (
                  <div className="px-3 py-6 text-sm text-muted-foreground text-center">No customers found</div>
                )}
              </div>
            ) : (
              filteredOptions.map((option, index) => {
                const isSelected = option.value === currentValue
                const customer = option.data
                return (
                  <div
                    key={`${option.value}-${index}`}
                    data-option-index={index}
                    onClick={() => handleSelect(option)}
                    className={cn(
                      'relative flex cursor-pointer select-none items-center rounded-sm py-2 pl-3 pr-8 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground',
                      isSelected && 'bg-accent text-accent-foreground',
                      focusedIndex === index && 'bg-accent/50 text-accent-foreground'
                    )}
                  >
                    <div className="flex flex-col">
                      <span className="font-medium">
                        {(customer?.customerName?.trim() || option.label) || `Customer #${option.value}`}
                        {customer?.address ? ` ${customer.address}` : ''}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        ID: {customer?.idCustomer ?? '-'} | Phone: {customer?.phone1 || '-'} | City: {customer?.city || '-'}
                      </span>
                    </div>
                    {isSelected && (
                      <span className="absolute right-2 flex h-3.5 w-3.5 items-center justify-center">
                        <Check className="h-4 w-4" />
                      </span>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  )
}

// ============================================================================
// SUPPLIER COMBOBOX
// ============================================================================

/**
 * AibComboSupplier - A specialized combobox for selecting suppliers with search
 * by name (supplierName / firstName / lastName), ID, phone, city, address, and TRN.
 * Uses portal-based dropdown positioning for better z-index handling.
 * Mirrors AibComboCustomer.
 */
export function AibComboSupplier({
  value,
  onChange,
  options,
  placeholder = 'Search supplier...',
  className,
  disabled = false,
  onCreateSupplier,
  onSelect,
  onKeyDown,
  openOnFocus = true,
  openOnClick = true,
}: AibComboSupplierProps) {
  // Native WebView only: selecting text programmatically raises Android's Cut/Copy toolbar.
  // In a browser (even a narrow Tab layout) keep the desktop select-and-overtype behaviour.
  const touchFriendlyFocus = isNativePlatform()
  const currentValue = value !== undefined && value !== null ? Number(value) : undefined
  const optionsWithCurrent = options.some(opt => opt.value === currentValue)
    ? options
    : currentValue !== undefined
      ? [...options, { value: currentValue, label: 'Unknown', data: { idSupplier: currentValue, supplierName: 'Unknown', firstName: '', lastName: null, phone1: null, phone2: null, city: null, address: null, trn: null } }]
      : options

  const selectedOption = optionsWithCurrent.find(opt => opt.value === currentValue)
  const [dropdownOpen, setDropdownOpen] = React.useState(false)
  const [searchTerm, setSearchTerm] = React.useState('')
  const [focusedIndex, setFocusedIndex] = React.useState(-1)
  const [dropdownPosition, setDropdownPosition] = React.useState({ top: 0, left: 0, width: 0, maxHeight: 240 })
  const triggerRef = React.useRef<HTMLDivElement>(null)
  const dropdownRef = React.useRef<HTMLDivElement>(null)
  const optionsListRef = React.useRef<HTMLDivElement>(null)
  const touchTapRef = React.useRef<{ x: number; y: number; t: number } | null>(null)

  // Touch tap handling — on Android the first tap over a focused input hides the keyboard and
  // swallows the synthetic click, so select on a clean touchend instead (mouse still uses onClick).
  const handleOptionTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0]
    if (!touch) return
    touchTapRef.current = { x: touch.clientX, y: touch.clientY, t: Date.now() }
  }

  const handleOptionTouchEnd = (e: React.TouchEvent, action: () => void) => {
    const start = touchTapRef.current
    const touch = e.changedTouches[0]
    touchTapRef.current = null
    if (!start || !touch) return
    const moved = Math.abs(touch.clientX - start.x) > 10 || Math.abs(touch.clientY - start.y) > 10
    if (moved || Date.now() - start.t > 400) return
    e.preventDefault()
    action()
  }

  const filteredOptions = React.useMemo(() => {
    if (!searchTerm.trim()) return optionsWithCurrent
    const searchLower = searchTerm.trim().toLowerCase()
    return optionsWithCurrent
      .filter((option) => {
        const supplier = option.data
        if (!supplier) return false
        const matchesName = supplier.supplierName ? supplier.supplierName.toLowerCase().includes(searchLower) : false
        const matchesFirst = supplier.firstName ? supplier.firstName.toLowerCase().includes(searchLower) : false
        const matchesLast = supplier.lastName ? supplier.lastName.toLowerCase().includes(searchLower) : false
        const matchesId = String(supplier.idSupplier).includes(searchLower)
        const matchesPhone1 = supplier.phone1 ? supplier.phone1.toLowerCase().includes(searchLower) : false
        const matchesPhone2 = supplier.phone2 ? supplier.phone2.toLowerCase().includes(searchLower) : false
        const matchesCity = supplier.city ? supplier.city.toLowerCase().includes(searchLower) : false
        const matchesAddress = supplier.address ? supplier.address.toLowerCase().includes(searchLower) : false
        const matchesTrn = supplier.trn ? supplier.trn.toLowerCase().includes(searchLower) : false
        return matchesName || matchesFirst || matchesLast || matchesId || matchesPhone1 || matchesPhone2 || matchesCity || matchesAddress || matchesTrn
      })
      .sort((a, b) => {
        const aName = (a.data?.supplierName || `${a.data?.firstName ?? ''} ${a.data?.lastName ?? ''}`).toLowerCase().trim()
        const bName = (b.data?.supplierName || `${b.data?.firstName ?? ''} ${b.data?.lastName ?? ''}`).toLowerCase().trim()
        const aStarts = aName.startsWith(searchLower)
        const bStarts = bName.startsWith(searchLower)
        if (aStarts && !bStarts) return -1
        if (!aStarts && bStarts) return 1
        return aName.localeCompare(bName)
      })
  }, [optionsWithCurrent, searchTerm])

  const updatePosition = React.useCallback(() => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      setDropdownPosition(getViewportAwarePosition(rect, dropdownRef.current, 240))
    }
  }, [])

  React.useEffect(() => {
    if (dropdownOpen) {
      updatePosition()
      const raf = requestAnimationFrame(() => updatePosition())
      window.addEventListener('scroll', updatePosition, true)
      window.addEventListener('resize', updatePosition)
      const handleClickOutside = (e: MouseEvent) => {
        const target = e.target as Node
        const isInsideTrigger = triggerRef.current && triggerRef.current.contains(target)
        const isInsideDropdown = dropdownRef.current && dropdownRef.current.contains(target)
        if (!isInsideTrigger && !isInsideDropdown) {
          setDropdownOpen(false)
          setSearchTerm('')
          setFocusedIndex(-1)
        }
      }
      document.addEventListener('mousedown', handleClickOutside)
      return () => {
        cancelAnimationFrame(raf)
        window.removeEventListener('scroll', updatePosition, true)
        window.removeEventListener('resize', updatePosition)
        document.removeEventListener('mousedown', handleClickOutside)
      }
    }
  }, [dropdownOpen, updatePosition])

  // Let the body-portaled dropdown scroll while a Radix modal sheet/dialog is open
  usePortalWheelBlock(dropdownRef, dropdownOpen)

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const visibleOptions = filteredOptions.length

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        if (!dropdownOpen) {
          setDropdownOpen(true)
        }
        setFocusedIndex(prev => (prev < visibleOptions - 1 ? prev + 1 : prev))
        break
      case 'ArrowUp':
        e.preventDefault()
        setFocusedIndex(prev => (prev > 0 ? prev - 1 : -1))
        break
      case 'Enter':
        e.preventDefault()
        if (focusedIndex >= 0 && focusedIndex < visibleOptions) {
          handleSelect(filteredOptions[focusedIndex])
        } else if (visibleOptions > 0) {
          // No option highlighted — select the first one
          handleSelect(filteredOptions[0])
        } else if (onCreateSupplier && searchTerm.trim()) {
          // No match found - open supplier sheet
          onCreateSupplier(searchTerm.trim())
          setDropdownOpen(false)
          setSearchTerm('')
        }
        break
      case 'Escape':
        setDropdownOpen(false)
        setSearchTerm('')
        setFocusedIndex(-1)
        break
      case 'Tab':
        setDropdownOpen(false)
        setFocusedIndex(-1)
        break
    }
  }

  React.useEffect(() => {
    if (focusedIndex >= 0 && optionsListRef.current) {
      const optionElements = optionsListRef.current.querySelectorAll('[data-option-index]')
      const focusedElement = optionElements[focusedIndex] as HTMLElement
      if (focusedElement) {
        focusedElement.scrollIntoView({ block: 'nearest' })
      }
    }
  }, [focusedIndex])

  const handleSelect = (option: AibComboSupplierOption) => {
    onChange(option.value)
    onSelect?.(option.value)
    setDropdownOpen(false)
    setSearchTerm('')
    setFocusedIndex(-1)
  }

  // Click-to-open when openOnFocus is disabled (replaces focus-open for mouse users)
  const handleInputClick = () => {
    if (!disabled && !dropdownOpen && openOnClick) {
      setDropdownOpen(true)
    }
  }

  const selectedSupplierName = (selectedOption?.data?.supplierName || `${selectedOption?.data?.firstName ?? ''} ${selectedOption?.data?.lastName ?? ''}`).trim()
  const selectedDisplayLabel = selectedSupplierName
    ? selectedSupplierName
    : selectedOption
      ? `Supplier #${selectedOption.value}`
      : undefined
  const displayText = dropdownOpen ? searchTerm : (selectedDisplayLabel || placeholder)

  return (
    <>
      <div ref={triggerRef} className={cn('w-full', className)}>
        <div className="relative">
          <input
            type="text"
            value={displayText}
            onChange={(e) => {
              setSearchTerm(e.target.value)
              if (!dropdownOpen) setDropdownOpen(true)
              setFocusedIndex(-1)
            }}
            onFocus={(e) => {
              if (disabled) return
              if (openOnFocus) {
                setDropdownOpen(true)
              }
              if (touchFriendlyFocus) return
              setSearchTerm(selectedDisplayLabel || '')
              // Select all text after React updates the DOM value
              setTimeout(() => {
                e.target.select()
              }, 0)
            }}
            onClick={handleInputClick}
            onKeyDown={(e) => { handleKeyDown(e); onKeyDown?.(e) }}
            placeholder={placeholder}
            disabled={disabled}
            className={cn(
              'flex h-8 w-full items-center justify-between whitespace-nowrap rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm cursor-default transition-colors',
              disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-accent/50'
            )}
          />
          <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        </div>
      </div>
      {dropdownOpen && createPortal(
        <div
          ref={dropdownRef}
          className="fixed z-[100] pointer-events-auto overflow-y-auto rounded-md border bg-popover text-popover-foreground shadow-md"
          style={{
            top: dropdownPosition.top,
            left: dropdownPosition.left,
            width: dropdownPosition.width,
            maxHeight: dropdownPosition.maxHeight,
          }}
        >
          <div ref={optionsListRef} className="py-1">
            {filteredOptions.length === 0 ? (
              <div className="py-1">
                {searchTerm.trim() && onCreateSupplier ? (
                  <div
                    data-option-index={0}
                    onClick={() => {
                      onCreateSupplier(searchTerm.trim())
                      setDropdownOpen(false)
                      setSearchTerm('')
                    }}
                    onTouchStart={handleOptionTouchStart}
                    onTouchEnd={(e) =>
                      handleOptionTouchEnd(e, () => {
                        onCreateSupplier(searchTerm.trim())
                        setDropdownOpen(false)
                        setSearchTerm('')
                      })
                    }
                    className="relative flex cursor-pointer select-none items-center rounded-sm py-2 pl-3 pr-8 text-sm outline-none transition-colors hover:bg-green-50 text-green-700 font-medium border-t"
                  >
                    <span>+ Add &quot;{searchTerm.trim()}&quot; as new supplier</span>
                  </div>
                ) : (
                  <div className="px-3 py-6 text-sm text-muted-foreground text-center">No suppliers found</div>
                )}
              </div>
            ) : (
              filteredOptions.map((option, index) => {
                const isSelected = option.value === currentValue
                const supplier = option.data
                return (
                  <div
                    key={`${option.value}-${index}`}
                    data-option-index={index}
                    onClick={() => handleSelect(option)}
                    onTouchStart={handleOptionTouchStart}
                    onTouchEnd={(e) => handleOptionTouchEnd(e, () => handleSelect(option))}
                    className={cn(
                      'relative flex cursor-pointer select-none items-center rounded-sm py-2 pl-3 pr-8 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground',
                      isSelected && 'bg-accent text-accent-foreground',
                      focusedIndex === index && 'bg-accent/50 text-accent-foreground'
                    )}
                  >
                    <div className="flex flex-col">
                      <span className="font-medium">
                        {(supplier?.supplierName?.trim() || `${supplier?.firstName ?? ''} ${supplier?.lastName ?? ''}`.trim() || option.label) || `Supplier #${option.value}`}
                        {supplier?.address ? ` ${supplier.address}` : ''}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        ID: {supplier?.idSupplier ?? '-'} | Phone: {supplier?.phone1 || '-'} | City: {supplier?.city || '-'}
                      </span>
                    </div>
                    {isSelected && (
                      <span className="absolute right-2 flex h-3.5 w-3.5 items-center justify-center">
                        <Check className="h-4 w-4" />
                      </span>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  )
}

// ============================================================================
// PRODUCT COMBOBOX
// ============================================================================

/**
 * AibComboProduct - A specialized combobox for selecting products with search by IDP, Barcode, Description
 * Uses portal-based dropdown positioning for better z-index handling
 * Supports server-side search via onSearch callback
 */
export function AibComboProduct({
  value,
  onChange,
  options,
  placeholder = 'Search products...',
  className,
  disabled = false,
  onProductSelect,
  onSearch,
  onSelectEnter,
  inputRef: externalInputRef,
}: AibComboProductProps & { onSearch?: (searchTerm: string) => void; onSelectEnter?: () => void; inputRef?: React.RefObject<HTMLInputElement | null> }) {
  const currentValue = value !== undefined && value !== null ? Number(value) : undefined
  const optionsWithCurrent = options.some(opt => opt.value === currentValue)
    ? options
    : currentValue !== undefined
      ? [...options, { value: currentValue, label: `#${currentValue}`, data: { idProduct: currentValue, idP: currentValue, barcode: null, description: null, mRate: 0, pRate: 0, sRate: 0 } }]
      : options

  const selectedOption = optionsWithCurrent.find(opt => opt.value === currentValue || opt.data?.idProduct === currentValue)
  const [dropdownOpen, setDropdownOpen] = React.useState(false)
  const [searchTerm, setSearchTerm] = React.useState('')
  const [focusedIndex, setFocusedIndex] = React.useState(-1)
  const [dropdownPosition, setDropdownPosition] = React.useState({ top: 0, left: 0, width: 0, maxHeight: 320 })
  const triggerRef = React.useRef<HTMLDivElement>(null)
  const dropdownRef = React.useRef<HTMLDivElement>(null)
  const searchTimeoutRef = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const optionsListRef = React.useRef<HTMLDivElement>(null)

  const handleSearchChange = React.useCallback((term: string) => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }
    searchTimeoutRef.current = setTimeout(() => {
      onSearch?.(term)
    }, 300)
  }, [onSearch])

  const filteredOptions = React.useMemo(() => {
    if (!searchTerm.trim()) return optionsWithCurrent
    const searchLower = searchTerm.toLowerCase().trim()
    return optionsWithCurrent.filter((option) => {
      const product = option.data
      if (!product) return false
      const matchesDescription = product.description ? product.description.toLowerCase().includes(searchLower) : false
      const matchesIdP = String(product.idP).includes(searchLower)
      const matchesBarcode = product.barcode ? product.barcode.toLowerCase().includes(searchLower) : false
      return matchesDescription || matchesIdP || matchesBarcode
    })
  }, [optionsWithCurrent, searchTerm])

  const updatePosition = React.useCallback(() => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      setDropdownPosition(getViewportAwarePosition(rect, dropdownRef.current, 320))
    }
  }, [])

  React.useEffect(() => {
    if (dropdownOpen && filteredOptions.length > 0 && focusedIndex === -1) {
      setFocusedIndex(0)
    }
  }, [dropdownOpen, filteredOptions.length])

  React.useEffect(() => {
    if (dropdownOpen) {
      updatePosition()
      const raf = requestAnimationFrame(() => updatePosition())
      window.addEventListener('scroll', updatePosition, true)
      window.addEventListener('resize', updatePosition)
      const handleClickOutside = (e: MouseEvent) => {
        const target = e.target as Node
        const isInsideTrigger = triggerRef.current && triggerRef.current.contains(target)
        const isInsideDropdown = dropdownRef.current && dropdownRef.current.contains(target)
        if (!isInsideTrigger && !isInsideDropdown) {
          setDropdownOpen(false)
          setSearchTerm('')
        }
      }
      document.addEventListener('click', handleClickOutside)
      return () => {
        cancelAnimationFrame(raf)
        window.removeEventListener('scroll', updatePosition, true)
        window.removeEventListener('resize', updatePosition)
        document.removeEventListener('click', handleClickOutside)
      }
    }
  }, [dropdownOpen, updatePosition])

  // Let the body-portaled dropdown scroll while a Radix modal sheet/dialog is open
  usePortalWheelBlock(dropdownRef, dropdownOpen)

  const handleSelect = (option: AibComboProductOption) => {
    onChange?.(option.value)
    onProductSelect?.(option.data)
    setDropdownOpen(false)
    setSearchTerm('')
    setFocusedIndex(-1)
    onSelectEnter?.()
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const visibleOptions = filteredOptions.length

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        if (!dropdownOpen) {
          setDropdownOpen(true)
        }
        setFocusedIndex(prev => (prev < visibleOptions - 1 ? prev + 1 : prev))
        break
      case 'ArrowUp':
        e.preventDefault()
        setFocusedIndex(prev => (prev > 0 ? prev - 1 : -1))
        break
      case 'Enter':
        e.preventDefault()
        if (focusedIndex >= 0 && focusedIndex < visibleOptions) {
          handleSelect(filteredOptions[focusedIndex])
        }
        break
      case 'Escape':
        setDropdownOpen(false)
        setSearchTerm('')
        setFocusedIndex(-1)
        break
      case 'Tab':
        setDropdownOpen(false)
        setFocusedIndex(-1)
        break
    }
  }

  React.useEffect(() => {
    if (focusedIndex >= 0 && optionsListRef.current) {
      const optionElements = optionsListRef.current.querySelectorAll('[data-option-index]')
      const focusedElement = optionElements[focusedIndex] as HTMLElement
      if (focusedElement) {
        focusedElement.scrollIntoView({ block: 'nearest' })
      }
    }
  }, [focusedIndex])

  const displayText = dropdownOpen ? searchTerm : (selectedOption?.data?.description || placeholder)

  return (
    <>
      <div ref={triggerRef} className={cn('w-full', className)}>
        <div className="relative">
          <input
            ref={externalInputRef}
            type="text"
            value={displayText}
            onChange={(e) => {
              setSearchTerm(e.target.value)
              if (!dropdownOpen) setDropdownOpen(true)
              setFocusedIndex(-1)
              handleSearchChange(e.target.value)
            }}
            onFocus={() => {
              if (!disabled) {
                setDropdownOpen(true)
                handleSearchChange('')
              }
            }}
            onKeyDown={handleKeyDown}
            placeholder={selectedOption ? '' : placeholder}
            disabled={disabled}
            className={cn(
              'flex h-8 w-full items-center justify-between whitespace-nowrap rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm cursor-default transition-colors',
              disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-accent/50'
            )}
          />
          <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        </div>
      </div>
      {dropdownOpen && createPortal(
        <div
          ref={dropdownRef}
          className="fixed z-[100] pointer-events-auto overflow-y-auto rounded-md border bg-popover text-popover-foreground shadow-md"
          style={{
            top: dropdownPosition.top,
            left: dropdownPosition.left,
            width: dropdownPosition.width,
            maxHeight: dropdownPosition.maxHeight,
          }}
        >
          <div className="py-1" ref={optionsListRef}>
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-6 text-sm text-muted-foreground text-center">
                {searchTerm ? 'No products found' : 'Type to search products...'}
              </div>
            ) : (
              filteredOptions.map((option, index) => {
                const isSelected = option.value === currentValue
                const isFocused = focusedIndex === index
                const product = option.data
                return (
                  <div
                    key={`${option.value}-${index}`}
                    data-option-index={index}
                    onClick={(e) => {
                      e.stopPropagation()
                      handleSelect(option)
                    }}
                    onMouseEnter={() => setFocusedIndex(index)}
                    className={cn(
                      'relative flex cursor-pointer select-none items-center rounded-sm py-2 pl-3 pr-8 text-xs outline-none transition-colors hover:bg-accent hover:text-accent-foreground',
                      isSelected && 'bg-accent text-accent-foreground',
                      isFocused && 'bg-accent'
                    )}
                  >
                    <div className="flex gap-2 items-center w-full">
                      <span className="font-mono text-gray-400 w-10 text-right shrink-0">#{String(product.idP ?? '-')}</span>
                      <span className="text-blue-600 w-16 truncate shrink-0">{String(product.barcode ?? '-')}</span>
                      <span className="flex-1 truncate font-semibold">{String(product.description ?? '-')}</span>
                      <span className="w-16 text-right shrink-0 text-green-700">M:{(product.mRate ?? 0).toFixed(2)}</span>
                      <span className="w-16 text-right shrink-0 text-orange-700">P:{(product.pRate ?? 0).toFixed(2)}</span>
                      <span className="w-16 text-right shrink-0 text-blue-700">S:{(product.sRate ?? 0).toFixed(2)}</span>
                    </div>
                    {isSelected && (
                      <span className="absolute right-2 flex h-3.5 w-3.5 items-center justify-center">
                        <Check className="h-4 w-4" />
                      </span>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  )
}

// ============================================================================
// EXPORTS
// ============================================================================

export default AibCombobox
