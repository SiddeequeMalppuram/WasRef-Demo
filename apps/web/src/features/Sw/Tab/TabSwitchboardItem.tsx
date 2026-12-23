//#region web/src/features/Sw/Tab/TabSwitchboardItem.tsx
/**
 * Tablet/mobile nav row for the Switchboard rail.
 * Compact bordered tiles in both states (folded 28px centred tag, expanded
 * 32px left-aligned full label) for a consistent, denser rail.
 *
 * Both rail states share one design language: every row is a bordered tile
 * (`switchboard-rail-tile` + hairline border, from `rowClass`/`rowClassFolded`). Folded
 * centres the short Aib tag; expanded left-aligns the full label with the
 * chevron on the right. The rail stays docked — it never overlaps content.
 */
//#endregion

import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { IonMenuToggle } from '@ionic/react'
import { ChevronRight } from 'lucide-react'
import { useSwitchboardStore } from '../Sw.store'
import { Icon } from '../../../core/components/Icon'
import { Badge } from '@/components/ui/badge'
import { getAibIcon } from '@/core/AibIcons/AibIconText'
import type { MenuItemDTO } from '../Sw.types'
import { TAB_SIDEBAR } from './TabSwitchboard.props'
import { isRealHref, normalizeHref } from './TabSwitchboard.utils'
import { TabSwitchboardItemSub } from './TabSwitchboardItemSub'

// TabSwitchboardItem Component

export function TabSwitchboardItem({
  item,
  displayCollapsed,
  ionicMenu,
  forceExpanded = false,
}: {
  item: MenuItemDTO
  displayCollapsed?: boolean
  ionicMenu?: boolean
  /** Search mode: render children as open even when the user never expanded them */
  forceExpanded?: boolean
}) {
  const { activeItemId, setActive, expandedIds, toggleExpand, toggleCollapse, collapsed: storeCollapsed } =
    useSwitchboardStore()

  // Prefer the responsive display state supplied by the sidebar shell.
  const collapsed = displayCollapsed ?? storeCollapsed

  // Resolve navigation, active styling, and expansion state from the current item.
  const hasChildren = item.subItems.length > 0
  const isExpanded = expandedIds.has(item.id)
  const hasHref = isRealHref(item.href)
  const to = normalizeHref(item.href)
  const AibIcon = getAibIcon(item.icon)

  // -- Active state is route-driven, not click-driven -------------------------
  // `activeItemId` only exists while the SPA has not been reloaded, so a deep
  // link, a hard reload or back/forward used to leave the rail with no
  // highlighted row. Compare the live pathname instead, and treat a row whose
  // child is open as active too so the parent stays lit on a child page.
  const { pathname } = useLocation()
  const isChildRoute = item.subItems.some((child) => {
    const childTo = normalizeHref(child.href)
    return childTo !== '#' && childTo === pathname
  })
  const isActive = activeItemId === item.id || (to !== '#' && to === pathname) || isChildRoute

  // Reveal a parent automatically when the current route belongs to one of its
  // children (cold start on /order-work-order with the rail closed, say).
  useEffect(() => {
    if (isChildRoute && !expandedIds.has(item.id)) toggleExpand(item.id)
  }, [isChildRoute, expandedIds, item.id, toggleExpand])

  // Children render when the user opened the row, or unconditionally while searching.
  const showChildren = isExpanded || forceExpanded

  // Navigate real links; otherwise use the row as an expand or select control.
  // A row WITH children navigates to its stored href (when it has one) AND unfolds
  // its children; only rows without a destination just expand/collapse.
  const handleClick = (e: React.MouseEvent) => {
    setActive(item.id)
    if (hasChildren) {
      // The collapsed rail cannot render the child list, so expanding here would
      // look like a dead tap: navigate to the row's own page instead, or unfold
      // the rail when the row has no destination of its own.
      if (collapsed) {
        if (!hasHref) {
          e.preventDefault()
          toggleCollapse()
        }
        return
      }
      if (hasHref) {
        // Real destination: let the Link navigate, and reveal its children too
        if (!isExpanded) toggleExpand(item.id)
        return
      }
      e.preventDefault()
      toggleExpand(item.id)
      return
    }
    if (!hasHref) {
      // No destination: block navigation and just highlight
      e.preventDefault()
    }
  }

  // Keep the chevron control independent from the row's navigation behavior.
  const handleChevronClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    toggleExpand(item.id)
  }

  const topLevelLink = (
    <Link
        to={to}
        onClick={handleClick}
        aria-current={isActive ? 'page' : undefined}
        // Ionic's un-layered menu CSS wins over Tailwind's layered `bg-*` utilities on
        // these anchors, so the active fill is an inline style — that always paints.
        style={isActive ? { backgroundColor: '#0ea5e9' } : undefined}
        className={`flex ${collapsed ? TAB_SIDEBAR.rowClassFolded ?? TAB_SIDEBAR.rowClass : TAB_SIDEBAR.rowClass} items-center gap-2 ${collapsed ? 'justify-center' : AibIcon ? 'pl-1 pr-3' : 'px-3'} rounded-lg transition-colors duration-200 ${
          isActive
            ? 'font-semibold text-white shadow-md'
            : // Folded tiles get their fill AND hover from the `.switchboard-rail-tile` class
              // (index.css) because Ionic's un-layered `a{background-color:transparent}`
              // beats Tailwind's layered `bg-*` utilities on these anchors.
              `text-white/70 hover:text-white ${collapsed ? '' : 'hover:bg-sidebar-accent'}`
        }`}
        title={collapsed ? item.label : undefined}
      >
        {AibIcon ? (
          /* Icon for Aib Menu Item — folded rows centre the compact label inside the row box */
          <AibIcon className="text-white" collapsed={collapsed} compact={collapsed} />
        ) : (
          <span className="shrink-0 text-white/80 transition-transform group-hover:scale-110">
            {/* Icon for Menu Item — steps down with the shorter folded row */}
            <Icon
              name={item.icon}
              size={collapsed ? TAB_SIDEBAR.iconSizeFolded ?? TAB_SIDEBAR.iconSize : TAB_SIDEBAR.iconSize}
            />
          </span>
        )}

        {!collapsed && (
          <>
            {/* Label for Menu Item */}
            {!AibIcon && <span className="flex-1 truncate text-white/90 transition-all group-hover:translate-x-1">{item.label}</span>}
            {item.badge && (
              /* Badge for Menu Item */
              <Badge variant="secondary" className="text-xs bg-primary/20 border-primary/20 text-white">
                {item.badge}
              </Badge>
            )}
            {hasChildren && (
              // Button for Expand/Collapse (toggles sub-items without navigating)
              <button
                type="button"
                onClick={handleChevronClick}
                title={isExpanded ? 'Collapse sub-items' : 'Expand sub-items'}
                aria-label={isExpanded ? 'Collapse sub-items' : 'Expand sub-items'}
                className={`shrink-0 rounded-md cursor-pointer text-white/70 hover:text-white hover:bg-sidebar-accent transition-colors ${TAB_SIDEBAR.chevronButtonClass}`}
              >
                {/* Icon for Expand or Collapse */}
                <ChevronRight
                  size={12}
                  className={`transition-all duration-200 ${showChildren ? 'rotate-90 text-white' : ''}`}
                />
              </button>
            )}
          </>
        )}
    </Link>
  )

  return (
    <div className="group">
      {/* Link for Top-Level Menu Item */}
      {ionicMenu && hasHref ? (
        /* autoHide=false: in a split pane menu.isActive() is false, which otherwise hides every row via menu-toggle-hidden */
        <IonMenuToggle menu="switchboard-menu" autoHide={false}>{topLevelLink}</IonMenuToggle>
      ) : topLevelLink}

      {/* TabSwitchboardItemSub Section for Child Menu Items */}
      {hasChildren && !collapsed && (
        <div className={`pl-6 overflow-hidden transition-all duration-300 ${showChildren ? 'mt-1 max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}>
          {item.subItems.map((child) => (
            <TabSwitchboardItemSub key={child.id} item={child} ionicMenu={ionicMenu} />
          ))}
        </div>
      )}
    </div>
  )
}
