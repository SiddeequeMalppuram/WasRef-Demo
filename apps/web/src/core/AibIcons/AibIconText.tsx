import type { ComponentType, ReactNode } from 'react'

interface AibIconTextProps {
  className?: string
  collapsed?: boolean
  /**
   * Folded rail: render the compact label centred inside the row instead of
   * filling it from the left.
   *
   * The outline is deliberately NOT drawn here — it belongs to the nav row
   * (`rowClassFolded` in the shell props), so icon-only rows and Aib label rows
   * end up with the exact same box.
   */
  compact?: boolean
}

// Text at rest: left aligned, filling the row next to the icon-free rail gap.
const LABEL_CLASS = 'ml-0.5 flex-1 text-left font-medium'

// Folded rail: centred text-xs label; the row draws the shared border.
const COMPACT_CLASS = 'w-full truncate text-center text-xs font-medium leading-none'

function AibLabel({
  children,
  className = '',
  compact = false,
}: {
  children: ReactNode
  className?: string
  compact?: boolean
}) {
  return (
    <span className={`${compact ? COMPACT_CLASS : LABEL_CLASS} ${className}`}>
      {/* Text shared by every Aib Menu Item label */}
      {children}
    </span>
  )
}

export function AibIconSale({ className = '', compact = false }: AibIconTextProps) {
  return (
    <AibLabel className={className} compact={compact}>
      {/* Text for Sale icon */}
      Sale
    </AibLabel>
  )
}
export function AibIconExp({ className = '', collapsed = false, compact = false }: AibIconTextProps) {
  return (
    <AibLabel className={className} compact={compact}>
      {/* Text for Expense icon */}
      {collapsed ? 'Exp' : 'Expense'}
    </AibLabel>
  )
}
export function AibIconWork({ className = '', compact = false }: AibIconTextProps) {
  return (
    <AibLabel className={className} compact={compact}>
      {/* Text for Work icon */}
      Work
    </AibLabel>
  )
}
export function AibIconCust({ className = '', collapsed = false, compact = false }: AibIconTextProps) {
  return (
    <AibLabel className={className} compact={compact}>
      {/* Text for Customer icon */}
      {collapsed ? 'Cust' : 'Customer'}
    </AibLabel>
  )
}
export function AibIconSup({ className = '', collapsed = false, compact = false }: AibIconTextProps) {
  return (
    <AibLabel className={className} compact={compact}>
      {/* Text for Supplier icon */}
      {collapsed ? 'Sup' : 'Supplier'}
    </AibLabel>
  )
}
export function AibIconCash({ className = '', collapsed = false, compact = false }: AibIconTextProps) {
  return (
    <AibLabel className={className} compact={compact}>
      {/* Text for Total icon */}
      {collapsed ? 'Cash' : 'Cash'}
    </AibLabel>
  )
}
export function AibIconTotal({ className = '', collapsed = false, compact = false }: AibIconTextProps) {
  return (
    <AibLabel className={className} compact={compact}>
      {/* Text for Total icon */}
      {collapsed ? 'Total' : 'Total'}
    </AibLabel>
  )
}
export function AibIconSwB({ className = '', collapsed = false, compact = false }: AibIconTextProps) {
  return (
    <AibLabel className={className} compact={compact}>
      {/* Text for SwitchBoard icon */}
      {collapsed ? 'Edit' : 'SwitchBoard Edit'}
    </AibLabel>
  )
}

export function AibIconProd({ className = '', collapsed = false, compact = false }: AibIconTextProps) {
  return (
    <AibLabel className={className} compact={compact}>
      {/* Text for Product icon */}
      {collapsed ? 'Prod' : 'Product'}
    </AibLabel>
  )
}
export function AibIconBProd({ className = '', collapsed = false, compact = false }: AibIconTextProps) {
  return (
    <AibLabel className={className} compact={compact}>
      {/* Text for Product icon */}
      {collapsed ? 'BProd' : 'Bulk Product'}
    </AibLabel>
  )
}
export function AibIconAuth({ className = '', collapsed = false, compact = false }: AibIconTextProps) {
  return (
    <AibLabel className={className} compact={compact}>
      {/* Text for Authentication icon */}
      {collapsed ? 'Auth' : 'Authentication'}
    </AibLabel>
  )
}
export function AibIconCap({ className = '', collapsed = false, compact = false }: AibIconTextProps) {
  return (
    <AibLabel className={className} compact={compact}>
      {/* Text for Capital icon */}
      {collapsed ? 'Cap' : 'Capital'}
    </AibLabel>
  )
}
export function AibIconBulk({ className = '', collapsed = false, compact = false }: AibIconTextProps) {
  return (
    <AibLabel className={className} compact={compact}>
      {/* Text for Capital icon */}
      {collapsed ? 'Bulk' : 'Bulk Sale'}
    </AibLabel>
  )
}

export const AIB_ICON_LOOKUP = {
  AibIconSale,
  AibIconExp,
  AibIconWork,
  AibIconCap,
  AibIconBulk,
  AibIconBProd,
  AibIconCust,
  AibIconProd,
  AibIconSup,
  AibIconSwB,
  AibIconCash,
  AibIconTotal,
  AibIconAuth,
} as const satisfies Record<string, ComponentType<AibIconTextProps>>

export type AibIconName = keyof typeof AIB_ICON_LOOKUP

export function getAibIcon(name: string): ComponentType<AibIconTextProps> | undefined {
  return AIB_ICON_LOOKUP[name as AibIconName]
}
