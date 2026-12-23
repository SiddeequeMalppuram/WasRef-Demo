//#region web/src/core/AibComponents/AibTooltip.tsx
/**
 * AibTooltip — small hint bubble for icon-only controls.
 *
 * Why not `title=`: a native tooltip never appears on a touch screen, which is
 * where most icon-only buttons in this app are used. This shows on:
 *   • hover (mouse)
 *   • focus (keyboard)
 *   • long-press ≈ 450 ms (touch) — and in that case the child's click is
 *     swallowed, so revealing the hint never fires the action.
 * A normal tap still performs the action untouched.
 *
 * The bubble opens BELOW the control by default: these hints wrap header
 * buttons that sit at the very top of a screen/sheet, where a bubble above
 * them was cut off by the screen edge. Pass `side="top"` for controls that sit
 * low on the page.
 *
 * Hierarchy:
 *   Input
 *     └─ AibTooltipProps → label, children, side, align, delay, className
 *   Render
 *     ├─ wrapper span → relative inline-flex + pointer/focus handlers
 *     ├─ children     → the actual control (button, chip, …)
 *     └─ bubble       → role="tooltip", absolute, below (or above)
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useEffect, useRef, useState, type ReactNode } from 'react'

// -------------------------------------------------------------------------------
// -- Types ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

export interface AibTooltipProps {
  /** Text (or node) shown in the bubble. */
  label: ReactNode
  /** The control the tooltip describes. */
  children: ReactNode
  /** Where the bubble sits relative to the control (default: below). */
  side?: 'top' | 'bottom'
  /**
   * Horizontal alignment against the control.
   * Use `end` for controls hugging the right screen edge so the bubble cannot
   * overflow the viewport.
   */
  align?: 'center' | 'start' | 'end'
  /** Long-press duration (ms) before the bubble appears on touch. */
  delay?: number
  /** Extra classes on the wrapper. */
  className?: string
  /** Skip the tooltip entirely (e.g. while the control is hidden). */
  disabled?: boolean
  /**
   * Show the bubble on a plain tap instead of a long-press.
   * Use this when the wrapped content is NOT a button (a status chip, a label),
   * so there is no action a tap could accidentally trigger.
   */
  tapToShow?: boolean
}

// -------------------------------------------------------------------------------
// -- Constants ------------------------------------------------------------------
// -------------------------------------------------------------------------------

/** Touch long-press duration before the bubble appears. */
const LONG_PRESS_MS = 450
/** How long the bubble stays up after a touch long-press. */
const TOUCH_VISIBLE_MS = 2500

// -------------------------------------------------------------------------------
// -- AibTooltip ------------------------------------------------------------------
// -------------------------------------------------------------------------------

export function AibTooltip({
  label,
  children,
  side = 'bottom',
  align = 'center',
  delay = LONG_PRESS_MS,
  className = '',
  disabled = false,
  tapToShow = false,
}: AibTooltipProps) {
  const [open, setOpen] = useState(false)
  // Set when a long-press opened the bubble, so the follow-up click is skipped
  const longPressRef = useRef(false)
  const pressTimerRef = useRef<number | null>(null)
  const hideTimerRef = useRef<number | null>(null)

  /** Clear both timers. */
  const clearTimers = () => {
    if (pressTimerRef.current !== null) {
      window.clearTimeout(pressTimerRef.current)
      pressTimerRef.current = null
    }
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current)
      hideTimerRef.current = null
    }
  }

  // Never leave a timer behind
  useEffect(() => clearTimers, [])

  if (disabled) return <>{children}</>

  /** Reveal the bubble and arm the auto-dismiss. */
  const showBubble = () => {
    setOpen(true)
    if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current)
    hideTimerRef.current = window.setTimeout(() => setOpen(false), TOUCH_VISIBLE_MS)
  }

  // -----------------------------------------------------------------------------
  // -- Handlers ------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  /** Touch / pen: hold to reveal, and swallow the click that ends the hold. */
  const handlePointerDown = (event: React.PointerEvent) => {
    if (event.pointerType === 'mouse' || tapToShow) return
    clearTimers()
    pressTimerRef.current = window.setTimeout(() => {
      longPressRef.current = true
      showBubble()
    }, delay)
  }

  /** Release before the delay → it was a normal tap, keep the action. */
  const handlePointerUp = () => {
    if (pressTimerRef.current !== null) {
      window.clearTimeout(pressTimerRef.current)
      pressTimerRef.current = null
    }
  }

  /**
   * Android's native long-press hook.
   * Chromium cancels the pointer stream as soon as it decides the gesture might
   * be a scroll, so the `pointerdown` timer above never fires on a real phone —
   * `contextmenu` does, and it is exactly the platform long-press signal.
   */
  const handleContextMenu = (event: React.MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    longPressRef.current = true
    clearTimers()
    showBubble()
  }

  /** A long-press must not also run the control's action. */
  const handleClickCapture = (event: React.MouseEvent) => {
    // Plain tap on non-interactive content → reveal the hint
    if (tapToShow && !longPressRef.current) {
      showBubble()
      return
    }
    if (!longPressRef.current) return
    event.preventDefault()
    event.stopPropagation()
    longPressRef.current = false
  }

  const handleMouseEnter = () => {
    clearTimers()
    setOpen(true)
  }

  const handleMouseLeave = () => {
    if (longPressRef.current) return
    setOpen(false)
  }

  // -----------------------------------------------------------------------------
  // -- Render --------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const vertical = side === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
  const horizontal =
    align === 'end' ? 'right-0' : align === 'start' ? 'left-0' : 'left-1/2 -translate-x-1/2'

  return (
    <span
      className={`relative inline-flex ${className}`}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onClickCapture={handleClickCapture}
      onContextMenu={handleContextMenu}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children}

      {/* Tooltip bubble */}
      {open && (
        <span
          role="tooltip"
          className={`pointer-events-none absolute z-50 w-max max-w-[65vw] whitespace-normal break-words rounded bg-gray-900 px-2 py-1 text-center text-[11px] font-medium leading-snug text-white shadow-lg ${vertical} ${horizontal}`}
        >
          {label}
        </span>
      )}
    </span>
  )
}
