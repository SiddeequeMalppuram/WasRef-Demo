//#region apps/web/src/features/Exp/TabExp/shared/TabExpField.tsx
/**
 * TabExpField — touch-optimized form primitives for the Tab expense sheets.
 *
 * All controls are 36px tall (h-9) with text-base so mobile browsers do not
 * zoom on focus (zoom is font-size driven, not height driven). Sections and
 * gaps are compact (p-2.5 / space-y-2) so the sheets fit short desktop windows
 * without the footer clipping below the fold. Numeric inputs keep their raw text while focused (so "12.50"
 * can be typed) and format to 2 decimals on blur, matching the Work Tab sheets.
 */
//#endregion

import { useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { parseNum } from './utils'

// -- Label + control wrapper --------

interface TabFieldProps {
  label: string
  required?: boolean
  htmlFor?: string
  children: React.ReactNode
  className?: string
}

export function TabField({ label, required, htmlFor, children, className }: TabFieldProps) {
  return (
    <div className={className}>
      {/* Label for  {label} */}
      <label htmlFor={htmlFor} className="block text-sm font-medium text-gray-700">
        {label}
        {required ? <span className="text-red-600"> *</span> : null}
      </label>
      {children}
    </div>
  )
}

// -- Section card --------

interface TabSectionProps {
  title?: string
  children: React.ReactNode
  className?: string
}

export function TabSection({ title, children, className }: TabSectionProps) {
  return (
    /* Card for  {title ?? 'Section'} */
    <div className={`bg-white rounded-lg border border-gray-200 shadow-sm p-2.5 space-y-2 ${className ?? ''}`}>
      {title ? <div className="text-sm font-bold text-gray-900">{title}</div> : null}
      {children}
    </div>
  )
}

// -- Text input --------

interface TabInputProps {
  id?: string
  value: string
  onChange: (value: string) => void
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void
  placeholder?: string
  disabled?: boolean
  uppercase?: boolean
  inputMode?: 'text' | 'numeric' | 'decimal'
  className?: string
}

export function TabInput({ id, value, onChange, onKeyDown, placeholder, disabled, uppercase, inputMode, className }: TabInputProps) {
  return (
    /* Input for  field */
    <input
      id={id}
      type="text"
      inputMode={inputMode ?? 'text'}
      value={value}
      placeholder={placeholder}
      disabled={disabled}
      onChange={(e) => onChange(uppercase ? e.target.value.toUpperCase() : e.target.value)}
      onKeyDown={onKeyDown}
      className={cn(
        'w-full h-9 px-3 border border-gray-300 rounded-md text-base bg-white disabled:bg-gray-100 disabled:text-gray-500',
        className,
      )}
    />
  )
}

// -- Numeric input (raw while focused, 2 decimals on blur) --------

interface TabNumberInputProps {
  id?: string
  value: number
  onChange: (value: number) => void
  readOnly?: boolean
  disabled?: boolean
  className?: string
}

const NO_SPIN_CLASS =
  '[-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'

export function TabNumberInput({ id, value, onChange, readOnly, disabled, className }: TabNumberInputProps) {
  const [focused, setFocused] = useState(false)
  const [text, setText] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const shown = focused ? text : Number(value || 0).toFixed(2)

  return (
    /* Input for  numeric field */
    <input
      ref={inputRef}
      id={id}
      type="text"
      inputMode="decimal"
      value={shown}
      readOnly={readOnly}
      disabled={disabled}
      onFocus={() => {
        setText(value === 0 ? '' : String(value))
        setFocused(true)
        // Select the whole value so tapping a field (e.g. Qty) and typing replaces it
        requestAnimationFrame(() => inputRef.current?.select())
      }}
      onBlur={() => {
        setFocused(false)
        onChange(parseNum(text))
      }}
      onChange={(e) => {
        setText(e.target.value)
        onChange(parseNum(e.target.value))
      }}
      className={cn(
        'w-full h-9 px-3 border border-gray-300 rounded-md text-base bg-white text-right tabular-nums',
        NO_SPIN_CLASS,
        (readOnly || disabled) && 'bg-gray-100 text-gray-500',
        className,
      )}
    />
  )
}

// -- Select --------

interface TabSelectOption {
  value: number | string
  label: string
}

interface TabSelectProps {
  id?: string
  value: number | string
  onChange: (value: string) => void
  options: TabSelectOption[]
  placeholder?: string
  disabled?: boolean
  allowEmpty?: boolean
  className?: string
}

export function TabSelect({
  id,
  value,
  onChange,
  options,
  placeholder,
  disabled,
  allowEmpty,
  className,
}: TabSelectProps) {
  return (
    /* Select for  field */
    <select
      id={id}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        'w-full h-9 px-3 border border-gray-300 rounded-md text-base bg-white disabled:bg-gray-100',
        className,
      )}
    >
      {allowEmpty ? <option value="">{placeholder ?? '-'}</option> : null}
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  )
}

// -- Checkbox --------

interface TabCheckboxProps {
  id?: string
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
}

export function TabCheckbox({ id, checked, onChange, label }: TabCheckboxProps) {
  return (
    /* Label for  Checkbox */
    <label htmlFor={id} className="inline-flex items-center gap-2 min-h-9 text-base text-gray-800">
      {/* Checkbox for  {label} */}
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-5 h-5 rounded border-gray-300"
      />
      {label}
    </label>
  )
}

// -- Sheet footer buttons --------

interface TabSheetActionsProps {
  saving?: boolean
  saveLabel?: string
  onCancel: () => void
  onSave: () => void
  saveDisabled?: boolean
}

export function TabSheetActions({ saving, saveLabel, onCancel, onSave, saveDisabled }: TabSheetActionsProps) {
  return (
    <div className="flex gap-2 pt-2">
      {/* Button for  Cancel */}
      <button
        type="button"
        onClick={onCancel}
        disabled={saving}
        className="flex-1 h-11 px-4 border border-gray-300 rounded-md text-base text-gray-700 active:bg-gray-100 transition-colors disabled:opacity-50"
      >
        Cancel
      </button>
      {/* Button for  Save */}
      <button
        type="button"
        onClick={onSave}
        disabled={saving || saveDisabled}
        className="flex-1 h-11 px-4 bg-blue-600 text-white rounded-md text-base font-semibold shadow-sm active:bg-blue-700 transition-colors disabled:opacity-50"
      >
        {saving ? 'Saving...' : (saveLabel ?? 'Save')}
      </button>
    </div>
  )
}
