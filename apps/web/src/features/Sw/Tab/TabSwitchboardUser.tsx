//#region web/src/features/Sw/Tab/TabSwitchboardUser.tsx
/**
 * User account section for the tablet/mobile Switchboard rail footer.
 * Renders avatar + name/role, the expandable IDD/IDP/Cash/Depo panel, and the
 * action row (Notifications / Theme / Logout) with larger touch targets.
 */
//#endregion

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, ChevronDown, ChevronUp, LogOut, Moon } from 'lucide-react'
import { useAuthStore } from '../../Auth'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { getComResources } from '../../Com/Resources/Resources.api'
import type { ComResourceDTO } from '../../Com/Resources/Resources.types'
import { getIDMain } from '../../Work/Work.api'

interface TabSwitchboardUserProps {
  displayCollapsed: boolean
}

export function TabSwitchboardUser({ displayCollapsed }: TabSwitchboardUserProps) {
  const navigate = useNavigate()
  const { user, logout } = useAuthStore()

  // Handle logout
  const handleLogout = () => {
    logout()
    navigate('/', { replace: true })
  }

  // -- User info expand state + data loading ----------------------------------
  interface IDMainItem { IDDate: number; WDay: string; Month: string; SDate: string }
  const [expandedUserInfo, setExpandedUserInfo] = useState(false)
  const [idMainData, setIdMainData] = useState<IDMainItem[]>([])
  const [cashierResources, setCashierResources] = useState<ComResourceDTO[]>([])
  const [depositorResources, setDepositorResources] = useState<ComResourceDTO[]>([])

  // Load dropdown data on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const [idMainRes, resources] = await Promise.all([
          getIDMain(),
          getComResources(),
        ])
        // IDMain data: convert IDDate string to number for matching with user.idd/idp
        setIdMainData(idMainRes.map((item) => ({ ...item, IDDate: Number(item.IDDate) })) as IDMainItem[])
        // Resource lists: sorted for dropdowns (cashier keeps all so the
        // current user's own resource stays visible even when unflagged)
        const sorted = [...resources].sort((a, b) => a.resourceName.localeCompare(b.resourceName))
        setCashierResources(sorted)
        setDepositorResources(sorted.filter((r) => r.Depositor === 1))
      } catch {
        console.error('Failed to load sidebar dropdown data')
      }
    }
    void loadData()
  }, [])

  // Get store's updateUserField
  const updateUserField = useAuthStore((s) => s.updateUserField)

  // Cash options: Cashier-flagged resources + the current user's own resource
  const cashierOptions = cashierResources.filter((r) => r.Cashier === 1 || r.idResources === user?.idCashier)

  // Build collapsed tooltip content
  const formatSDate = (dateNum: number | null): string => {
    if (!dateNum) return '-'
    const s = String(dateNum)
    return `${s.slice(6, 8)}/${s.slice(4, 6)}/${s.slice(2, 4)}`
  }
  const userTooltipText = user ? [
    `IDD: ${formatSDate(user.idd)}`,
    `IDP: ${formatSDate(user.idp)}`,
    `Cashier: ${user.idCashier ? (cashierResources.find((r) => r.idResources === user.idCashier)?.resourceName ?? '-') : '-'}`,
    `Depositor: ${user.idDepositor ? (depositorResources.find((r) => r.idResources === user.idDepositor)?.resourceName ?? '-') : '-'}`,
  ].join('\n') : ''

  return (
    /* User  Section — p-2 while collapsed so the footer fits the w-16 rail */
    <div className={`border-t border-sidebar-accent bg-blue-950 ${displayCollapsed ? 'p-2' : 'p-4'}`}>
      <div className={`flex items-center gap-3 ${displayCollapsed ? 'justify-center' : ''}`}>
        <div title={displayCollapsed ? userTooltipText : undefined}>
          {/* Avatar for  User */}
          <Avatar className="shrink-0 ring-2 ring-sky-500/40 ring-offset-2 ring-offset-sidebar transition-all hover:ring-cyan-500/60">
            <AvatarFallback className="bg-sky-500 text-white font-semibold">
              {user?.username ? user.username.substring(0, 2).toUpperCase() : 'AX'}
            </AvatarFallback>
          </Avatar>
        </div>
        {!displayCollapsed && (
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium truncate text-white">
                {user?.fullName || user?.username || 'User'}
              </p>
              {/* Button for Toggle User Details */}
              <button
                type="button"
                className="rounded-md text-white/50 hover:text-white transition-colors duration-200 p-2"
                onClick={() => setExpandedUserInfo((prev) => !prev)}
                title="Toggle user details"
              >
                {/* Icon for Expand */}
                {expandedUserInfo ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
            </div>
            <p className="text-xs text-white/60 truncate">
              {user?.role || 'User'}
            </p>
          </div>
        )}
      </div>

      {/* Expanded user info panel — always dropdown mode */}
      {expandedUserInfo && !displayCollapsed && user && (
        <div className="mt-2 px-2 py-2 rounded-lg bg-sky-900/30 border border-sky-500/20 text-xs text-white/80 space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-white/60 w-14 shrink-0">IDD:</span>
            {/* Select for  IDD */}
            <Select
              value={user.idd?.toString() ?? '0'}
              onValueChange={(value) => updateUserField('idd', value === '0' ? null : Number(value))}
            >
              <SelectTrigger className="h-10 flex-1 text-xs bg-transparent border-white/20 text-white focus:ring-white/30">
                <SelectValue placeholder="-" />
              </SelectTrigger>
              <SelectContent className="max-h-60 z-[70]">
                <SelectItem value="0">— None —</SelectItem>
                {idMainData.map((item) => (
                  <SelectItem key={item.IDDate} value={item.IDDate.toString()}>
                    {item.SDate}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-white/60 w-14 shrink-0">IDP:</span>
            {/* Select for  IDP */}
            <Select
              value={user.idp?.toString() ?? '0'}
              onValueChange={(value) => updateUserField('idp', value === '0' ? null : Number(value))}
            >
              <SelectTrigger className="h-10 flex-1 text-xs bg-transparent border-white/20 text-white focus:ring-white/30">
                <SelectValue placeholder="-" />
              </SelectTrigger>
              <SelectContent className="max-h-60 z-[70]">
                <SelectItem value="0">— None —</SelectItem>
                {idMainData.map((item) => (
                  <SelectItem key={item.IDDate} value={item.IDDate.toString()}>
                    {item.SDate}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-white/60 w-14 shrink-0">Cash:</span>
            {/* Select for  Cashier */}
            <Select
              value={user.idCashier?.toString() ?? '0'}
              onValueChange={(value) => updateUserField('idCashier', value === '0' ? null : Number(value))}
            >
              <SelectTrigger className="h-10 flex-1 text-xs bg-transparent border-white/20 text-white focus:ring-white/30">
                <SelectValue placeholder="-" />
              </SelectTrigger>
              <SelectContent className="max-h-60 z-[70]">
                <SelectItem value="0">— None —</SelectItem>
                {cashierOptions.map((r) => (
                  <SelectItem key={r.idResources} value={r.idResources.toString()}>
                    {r.resourceName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-white/60 w-14 shrink-0">Depo:</span>
            {/* Select for  Depositor */}
            <Select
              value={user.idDepositor?.toString() ?? '0'}
              onValueChange={(value) => updateUserField('idDepositor', value === '0' ? null : Number(value))}
            >
              <SelectTrigger className="h-10 flex-1 text-xs bg-transparent border-white/20 text-white focus:ring-white/30">
                <SelectValue placeholder="-" />
              </SelectTrigger>
              <SelectContent className="max-h-60 z-[70]">
                <SelectItem value="0">— None —</SelectItem>
                {depositorResources.map((r) => (
                  <SelectItem key={r.idResources} value={r.idResources.toString()}>
                    {r.resourceName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      {!displayCollapsed && (
        <div className="flex items-center gap-1 mt-3">
          {/* Button for Notifications */}
          <Button variant="ghost" size="icon" className="h-11 w-11 hover:bg-sidebar-accent text-white transition-all duration-200" title="Notifications">
            <Bell size={13} />
          </Button>
          {/* Button for Theme */}
          <Button variant="ghost" size="icon" className="h-11 w-11 hover:bg-sidebar-accent text-white transition-all duration-200" title="Theme">
            <Moon size={13} />
          </Button>
          {/* Button for Logout */}
          <Button
            variant="ghost"
            size="icon"
            className="h-11 w-11 text-destructive hover:text-destructive hover:bg-destructive/10 transition-all duration-200"
            onClick={handleLogout}
            title="Logout"
          >
            <LogOut size={13} />
          </Button>
        </div>
      )}
    </div>
  )
}
