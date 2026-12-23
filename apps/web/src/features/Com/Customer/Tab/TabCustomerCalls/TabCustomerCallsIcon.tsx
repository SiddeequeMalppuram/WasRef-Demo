import type { ComponentType } from 'react'

/**
 * TabCustomerCallsIcon — the toolbar glyph for the Calls sheet.
 *
 * A call handset with two diagonal arrows (↗ outgoing, ↙ incoming) beside it —
 * the "call history / all calls" silhouette, readable without a tooltip.
 * Drawn inline instead of importing a Lucide glyph because no Lucide icon
 * combines the handset with two opposing arrows; keeping it local also lets the
 * shapes be tuned for the 20 px toolbar (bold strokes, no fine detail).
 *
 * Hierarchy:
 *   Props
 *     └─ TabCustomerCallsIconProps → size, className
 *   Render
 *     └─ svg → handset (scaled, bottom-left) + up-right + down-left arrows
 */
export interface TabCustomerCallsIconProps {
  /** Square edge in px (default 24 — the glyph carries two arrows, so it needs a little more room than a plain handset). */
  size?: number
  className?: string
}

export const TabCustomerCallsIcon: ComponentType<TabCustomerCallsIconProps> = ({
  size = 24,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
    focusable="false"
  >
    {/* Handset — Lucide's receiver, scaled to 0.70 and anchored bottom-left so the arrows get the free right side */}
    <g transform="translate(-1.2 4.6) scale(0.7)">
      <path
        vector-effect="non-scaling-stroke"
        d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
      />
    </g>
    {/* Arrow pointing up-right — outgoing call (filled head so it survives a 24px render) */}
    <path d="M13.8 10.6 18.2 6.2" />
    <path d="M20.4 4 19.48 7.6 16.8 4.92z" fill="currentColor" stroke="none" />
    {/* Arrow pointing down-left — incoming call */}
    <path d="M21 10 18.2 12.8" />
    <path d="M15.6 15.4 19.2 14.48 16.52 11.8z" fill="currentColor" stroke="none" />
  </svg>
)

export default TabCustomerCallsIcon
