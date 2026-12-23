//#region web/src/core/offline/network/NetworkStatus.tsx
/**
 * Network status indicator component.
 * Shows current online/offline state with visual feedback.
 */
//#endregion

import { useEffect, useState } from 'react'
import { Wifi, WifiOff, RefreshCw, AlertCircle } from 'lucide-react'
import { networkMonitor } from './NetworkMonitor'
import { Badge } from '@/components/ui/badge'

interface NetworkStatusProps {
  collapsed?: boolean
}

export function NetworkStatus({ collapsed = false }: NetworkStatusProps) {
  const [isOnline, setIsOnline] = useState(networkMonitor.isOnline())
  const [syncing, setSyncing] = useState(false)
  const [pendingCount, setPendingCount] = useState(0)

  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    networkMonitor.onChange(handleOnline)
    networkMonitor.onChange(handleOffline)

    return () => {
      networkMonitor.destroy()
    }
  }, [])

  const getStatusColor = () => {
    if (syncing) return 'bg-yellow-500 text-yellow-950'
    if (isOnline) return 'bg-green-500 text-green-950'
    return 'bg-red-500 text-red-950'
  }

  const getStatusText = () => {
    if (syncing) return 'Syncing...'
    if (isOnline) return 'Online'
    return 'Offline'
  }

  // When collapsed, show icon-only with tooltip — mirrors AibIcon* pattern for the w-16 rail
  if (collapsed) {
    return (
      <div className="flex items-center justify-center">
        <Badge
          variant={isOnline ? 'default' : 'destructive'}
          className={`${getStatusColor()} p-1.5 justify-center`}
          title={getStatusText()}
          aria-label={getStatusText()}
        >
          {isOnline ? <Wifi className="h-4 w-4" /> : <WifiOff className="h-4 w-4" />}
          {syncing && <RefreshCw className="h-4 w-4 animate-spin" />}
        </Badge>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <Badge
        variant={isOnline ? 'default' : 'destructive'}
        className={`gap-2 ${getStatusColor()}`}
      >
        {isOnline ? <Wifi className="h-4 w-4" /> : <WifiOff className="h-4 w-4" />}
        <span className="font-medium">{getStatusText()}</span>
        {syncing && <RefreshCw className="h-4 w-4 animate-spin" />}
      </Badge>
      {pendingCount > 0 && (
        <Badge variant="outline" className="bg-blue-500 text-white">
          <AlertCircle className="h-4 w-4 mr-1" />
          <span className="font-medium">{pendingCount} pending</span>
        </Badge>
      )}
    </div>
  )
}
