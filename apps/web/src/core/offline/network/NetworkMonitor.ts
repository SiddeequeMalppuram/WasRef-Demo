//#region web/src/core/offline/network/NetworkMonitor.ts
/**
 * Network status monitoring for offline-first functionality.
 * Listens to online/offline events and provides callbacks for network state changes.
 */
//#endregion

export class NetworkMonitor {
  private isOnlineValue = navigator.onLine
  private listeners: Array<(online: boolean) => void> = []

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', this.handleOnline)
      window.addEventListener('offline', this.handleOffline)
    }
  }

  isOnline(): boolean {
    return this.isOnlineValue
  }

  onOnline(callback: () => void): void {
    this.listeners.push((online) => {
      if (online) callback()
    })
  }

  onOffline(callback: () => void): void {
    this.listeners.push((online) => {
      if (!online) callback()
    })
  }

  onChange(callback: (online: boolean) => void): void {
    this.listeners.push(callback)
  }

  private handleOnline = () => {
    this.isOnlineValue = true
    this.notifyListeners()
  }

  private handleOffline = () => {
    this.isOnlineValue = false
    this.notifyListeners()
  }

  private notifyListeners(): void {
    this.listeners.forEach(listener => listener(this.isOnlineValue))
  }

  destroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', this.handleOnline)
      window.removeEventListener('offline', this.handleOffline)
    }
    this.listeners = []
  }
}

// Singleton instance
export const networkMonitor = new NetworkMonitor()
