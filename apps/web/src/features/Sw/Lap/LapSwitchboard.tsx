//#region web/src/features/Sw/Lap/LapSwitchboard.tsx
/**
 * Desktop and laptop Switchboard shell for the docked Ionic navigation rail.
 * Shared menu rows and account controls live at the Sw feature root.
 */
//#endregion

import { useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { NetworkStatus } from '@/core/offline/network/NetworkStatus'
import type { MenuGroupTreeDTO } from '../Sw.types'
import { filterMenuTree, useSwitchboardStore } from '../Sw.store'
import { emitRailCss } from '../Sw.sidebar'
import { useAuthStore } from '../../Auth'
import { LAP_SIDEBAR } from './LapSwitchboard.props'
import { LapSwitchboardItem } from './LapSwitchboardItem'
import { LapSwitchboardUser } from './LapSwitchboardUser'

function Group({ group, collapsed, searching }: { group: MenuGroupTreeDTO; collapsed: boolean; searching: boolean }) {
  return (
    /* 2px between rows in both states: folded the bordered tiles must not fuse into
       one slab, open the rows are tall enough that the gap is barely visible */
    <div className="space-y-0.5">
      {group.items.map((item) => (
        /* LapSwitchboardItem for  Menu Item */
        <LapSwitchboardItem key={item.id} item={item} displayCollapsed={collapsed} ionicMenu forceExpanded={searching} />
      ))}
    </div>
  )
}

export function LapSwitchboard() {
  const { swMenuTree, loading, error, fromCache, collapsed, toggleCollapse, load } = useSwitchboardStore()

  // Rail geometry (open/folded widths) — owned by LapSwitchboard.props.ts

  // -- Local menu search -----------------------------------------------------
  // The tree can be long enough that hunting for a page is slower than typing it;
  // filtering happens in memory so no API round-trip is needed.
  const [query, setQuery] = useState('')
  const searching = query.trim().length > 0
  const visibleTree = useMemo(() => filterMenuTree(swMenuTree, query), [swMenuTree, query])
  // The auth user is not hydrated yet when the rail mounts on the login page,
  // so reload once they are known — otherwise the menu stays unfiltered by group.
  const menuGroupId = useAuthStore((s) => s.user?.menuGroupId ?? null)

  // Load the server-driven menu when the desktop rail mounts or the user changes.
  useEffect(() => {
    void load()
  }, [load, menuGroupId])

  return (
    <div className="flex h-full min-h-0 flex-col bg-sidebar text-white">
      <style>{emitRailCss(LAP_SIDEBAR)}</style>
      <div className={`flex items-center border-b border-sidebar-accent bg-sidebar ${collapsed ? 'justify-center p-2' : 'justify-between gap-3 p-4'}`}>
        {!collapsed && (
          /* Brand for Switchboard */
          <div className="flex min-w-0 items-center gap-2.5">
            {/* Image for  WasRef logo */}
            <img
              src="/icons/logo-wr.png"
              alt="WasRef"
              className="h-9 w-9 shrink-0 rounded-xl object-contain"
            />
            <span className="truncate text-lg font-bold">{LAP_SIDEBAR.brandLabel}</span>
          </div>
        )}
        {/* Button for Fold/Unfold Switchboard */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={toggleCollapse}
          className={`${LAP_SIDEBAR.toggleButtonClass} shrink-0 text-white hover:bg-sidebar-accent`}
          title={collapsed ? 'Expand switchboard' : 'Collapse switchboard'}
          aria-label={collapsed ? 'Expand switchboard' : 'Collapse switchboard'}
          aria-expanded={!collapsed}
        >
          {collapsed ? (
            <ChevronRight size={LAP_SIDEBAR.toggleIconSize} />
          ) : (
            <ChevronLeft size={LAP_SIDEBAR.toggleIconSize} />
          )}
        </Button>
      </div>
      <div className={`${collapsed ? 'flex justify-center px-2' : 'px-4'} border-b border-sidebar-accent bg-sidebar py-2`}>
        {/* NetworkStatus for Offline State */}
        <NetworkStatus collapsed={collapsed} />
      </div>
      {!collapsed && (
        <div className="border-b border-sidebar-accent bg-sidebar px-2 py-2">
          {/* Input for Search Menu */}
          <div className="relative">
            {/* Icon for Search Menu */}
            <Search size={14} className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-white/50" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search menu"
              aria-label="Search menu"
              className={LAP_SIDEBAR.searchInputClass}
            />
          </div>
        </div>
      )}
      <nav aria-label="Main navigation" className={`scrollbar-thin flex-1 overflow-y-auto bg-sidebar py-4 ${collapsed ? 'px-1' : 'px-2'}`}>
        {loading && <div className="px-3 py-2 text-sm text-white/70">Loading menu...</div>}
        {error && <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
        {/* Cached menu hint — the API failed and Dexie supplied this tree */}
        {fromCache && !loading && !error && (
          <p className="px-3 pb-2 text-xs text-amber-300/90">Offline — showing cached menu</p>
        )}
        {/* Empty search state */}
        {!loading && !error && searching && visibleTree.length === 0 && (
          <p className="px-3 py-2 text-sm text-white/60">No menu matches “{query.trim()}”</p>
        )}
        {!loading && visibleTree.map((group) => (
          /* Group for  Menu Tree */
          <Group key={group.id} group={group} collapsed={collapsed} searching={searching} />
        ))}
      </nav>
      {/* LapSwitchboardUser for  Account Actions */}
      <LapSwitchboardUser displayCollapsed={collapsed} />
    </div>
  )
}
