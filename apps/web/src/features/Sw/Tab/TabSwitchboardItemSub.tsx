//#region web/src/features/Sw/Tab/TabSwitchboardItemSub.tsx
/**
 * Tablet/mobile leaf nav link for the Switchboard rail.
 * Compact 32px bordered tile (`min-h-8 py-0.5`, base text) matching the expanded
 * top-level rows.
 *
 * Leaf rows keep the same bordered-tile look as the top-level rows
 * (`switchboard-rail-tile` + hairline border via `subRowClass`), indented under their
 * parent by the section's `pl-6`.
 */
//#endregion

import { Link, useLocation } from 'react-router-dom'
import { IonMenuToggle } from '@ionic/react'
import { useSwitchboardStore } from '../Sw.store'
import { Icon } from '../../../core/components/Icon'
import { Badge } from '@/components/ui/badge'
import { getAibIcon } from '@/core/AibIcons/AibIconText'
import { TAB_SIDEBAR } from './TabSwitchboard.props'
import { normalizeHref } from './TabSwitchboard.utils'
import type { MenuItemSubDTO } from '../Sw.types'

// TabSwitchboardItemSub Component

export function TabSwitchboardItemSub({ item, ionicMenu }: { item: MenuItemSubDTO; ionicMenu?: boolean }) {
  const { activeItemId, setActive } = useSwitchboardStore()
  const { pathname } = useLocation()

  // Selected styling follows the live route (survives reload / deep link), with the
  // click-tracked store id as a fallback for rows whose href is a placeholder.
  const to = normalizeHref(item.href)
  const isActive = activeItemId === item.id || (to !== '#' && to === pathname)
  const AibIcon = getAibIcon(item.icon)

  // Link for Sub-Menu Item
  const link = (
    <Link
      to={to}
      onClick={() => setActive(item.id)}
      className={`flex ${TAB_SIDEBAR.subRowClass} items-center gap-2 ${AibIcon ? 'pl-1 pr-3' : 'px-3'} rounded-lg transition-all duration-200 group ${
        isActive
          ? 'bg-sky-500 text-white shadow-md'
          : 'text-white/70 hover:bg-sidebar-accent hover:text-white'
      }`}
    >
      {AibIcon ? (
        /* Label for Sub-Menu Item — Aib icon text would hide the real sub label */
        <span className="flex-1 truncate text-white/90 transition-all group-hover:translate-x-1">{item.label}</span>
      ) : (
        <>
          {/* Icon for Menu Item */}
          <Icon name={item.icon} size={TAB_SIDEBAR.subIconSize} className="text-white/80 transition-transform group-hover:scale-110" />
          {/* Label for Sub-Menu Item */}
          <span className="text-white/90 transition-all group-hover:translate-x-1">{item.label}</span>
        </>
      )}
      {item.badge && (
        /* Badge for Sub-Menu Item */
        <Badge variant="secondary" className="text-xs bg-sky-500/20 border-sky-500/20 text-white">
          {item.badge}
        </Badge>
      )}
    </Link>
  )

  /* autoHide=false: in a split pane menu.isActive() is false, which otherwise hides every row via menu-toggle-hidden */
  return ionicMenu ? <IonMenuToggle menu="switchboard-menu" autoHide={false}>{link}</IonMenuToggle> : link
}
