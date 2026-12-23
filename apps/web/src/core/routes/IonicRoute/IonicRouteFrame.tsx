// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------
import type { CSSProperties, ReactNode } from 'react'
import { useState } from 'react'
import { IonButton, IonButtons, IonHeader, IonPage, IonToolbar } from '@ionic/react'
import { App } from '@capacitor/app'
import { LogOut, MessagesSquare, Phone, RotateCw, X } from 'lucide-react'
import { isNativePlatform } from '@/core/lib/Aib.env'
import { useLocation, useNavigate } from 'react-router-dom'
import { useSwitchboardStore } from '@/features/Sw/Sw.store'
import { useAuthStore } from '@/features/Auth'
import { useTabCustomerDialerStore } from '@/features/Com/Customer/Tab/TabCustomerDialer/TabCustomerDialer.store'
import { useTabCustomerCallsStore } from '@/features/Com/Customer/Tab/TabCustomerCalls/TabCustomerCalls.store'
import { TabCustomerCallsIcon } from '@/features/Com/Customer/Tab/TabCustomerCalls/TabCustomerCallsIcon'
import { useChatStore } from '@/features/Chat'

// -------------------------------------------------------------------------------
// -- Toolbar constants ----------------------------------------------------------
// -------------------------------------------------------------------------------
/**
 * Sky-600 (#0284c7) toolbar with white text. Ionic's `color` prop only accepts its own
 * palette names (primary/secondary/dark/...) and has no sky token, so the toolbar
 * background is driven by CSS custom properties instead. `--border-color: transparent`
 * removes the hairline under the bar that would otherwise show against the sky colour.
 *
 * Hierarchy:
 *   Ionic route page
 *     ├─ Header (non-login routes)
 *     │   ├─ Sky-600 toolbar
 *     │   ├─ Start controls → Sidebar | Calls | Dialer | Google Contacts
 *     │   └─ End controls   → Reload | Logout | Close
 *     └─ Route body
 *         └─ Padded route content
 */
const TOOLBAR_SKY = {
  '--background': '#0284c7',
  '--color': '#ffffff',
  '--border-color': 'transparent',
} as CSSProperties

// -------------------------------------------------------------------------------
// -- IonicRouteFrame -------------------------------------------------------------
// -------------------------------------------------------------------------------
export function IonicRouteFrame({ children }: { children: ReactNode }) {
  // -----------------------------------------------------------------------------
  // -- Route state ---------------------------------------------------------------
  // -----------------------------------------------------------------------------
  const location = useLocation()
  const isLoginPage = location.pathname === '/'

  // -----------------------------------------------------------------------------
  // -- Store state: sidebar ------------------------------------------------------
  // -----------------------------------------------------------------------------
  // The Switchboard starts hidden after login (`railHidden: true`), so the
  // toolbar button is the single way to reveal it — on every viewport size it
  // flips the store flag, which drives the IonSplitPane `when` in AppLayout.
  const railHidden = useSwitchboardStore((s) => s.railHidden)
  const toggleRail = useSwitchboardStore((s) => s.toggleRail)

  // -----------------------------------------------------------------------------
  // -- Store state: global sheets ------------------------------------------------
  // -----------------------------------------------------------------------------
  // The dialer store is shared with the sheet that AppLayout mounts once, so the
  // button works from every page.
  const openDialer = useTabCustomerDialerStore((s) => s.open)

  // The calls store is shared with the device call-history sheet.
  const openCalls = useTabCustomerCallsStore((s) => s.open)

  // WR-Chat (staff-only messaging) sheet
  const openChat = useChatStore((s) => s.open)

  // -----------------------------------------------------------------------------
  // -- Navigation and authentication ---------------------------------------------
  // -----------------------------------------------------------------------------
  const navigate = useNavigate()
  const logout = useAuthStore((s) => s.logout)
  const handleLogout = () => {
    logout()
    navigate('/', { replace: true })
  }

  // -----------------------------------------------------------------------------
  // -- Reload state --------------------------------------------------------------
  // -----------------------------------------------------------------------------
  //! All-or-nothing reload indicator — the WebView re-boots, so it never clears.
  const [reloading, setReloading] = useState(false)

  // -----------------------------------------------------------------------------
  // -- Handlers ------------------------------------------------------------------
  // -----------------------------------------------------------------------------
  /**
   * Global Reload — sits in the shell toolbar, so it is reachable from every page
   * (Dashboard, Active Work Orders, ...). The individual pages render from server
   * state, React Query and Dexie caches; re-booting the WebView re-runs the
   * providers and therefore re-loads the switchboard menu and all cached data
   * from the dev Worker in one shot.
   */
  const handleReload = () => {
    setReloading(true)
    window.location.reload()
  }

  /**
   * Global Close — exits the app. On the Capacitor Android shell this calls the
   * native `App.exitApp()`; in a browser the tab close is best-effort only.
   */
  const handleClose = () => {
    if (isNativePlatform()) {
      void App.exitApp()
    } else {
      window.close()
    }
  }

  // -----------------------------------------------------------------------------
  // -- Render --------------------------------------------------------------------
  // -----------------------------------------------------------------------------
  return (
    <IonPage className="ionic-route-page">
      {!isLoginPage && (
        <IonHeader className="safe-area-top">
          {/* ======================================================================== */}
          {/* Header — brand toolbar + global actions                                  */}
          {/* ======================================================================== */}
          {/* Sky-600 brand bar (matches the card accent stripe) — Ionic palettes have no sky token, so the CSS vars are set inline */}
          <IonToolbar style={TOOLBAR_SKY}>
            <IonButtons slot="start">
              {/* Sidebar control */}
              {/* Button for Show/Hide Sidebar */}
              <IonButton
                fill="clear"
                color="light"
                onClick={toggleRail}
                aria-label={railHidden ? 'Show sidebar' : 'Hide sidebar'}
                title={railHidden ? 'Show sidebar' : 'Hide sidebar'}
              >
                <img
                  src="/icons/logo-wr.png"
                  alt=""
                  className="h-10 w-10 object-contain"
                />
              </IonButton>
              {/* Calls control */}
              {/* Button for Calls (device call history — before the Dialer) */}
              <IonButton
                fill="clear"
                color="light"
                onClick={openCalls}
                aria-label="Calls"
                title="Calls"
              >
                <TabCustomerCallsIcon size={24} />
              </IonButton>
              {/* Dialer control */}
              {/* Button for Dialer (customer quick-call sheet — right after the WR logo) */}
              <IonButton
                fill="clear"
                color="light"
                onClick={openDialer}
                aria-label="Dialer"
                title="Dialer"
              >
                <Phone size={20} />
              </IonButton>
              {/* Google Contacts moved into the TabCustomerDialer header (before Reload) */}
              {/* Button for WR-Chat (staff-only messaging) */}
              <IonButton
                fill="clear"
                color="light"
                onClick={() => openChat()}
                aria-label="WR-Chat"
                title="WR-Chat"
              >
                <MessagesSquare size={20} />
              </IonButton>
              {/* Staff assistant moved into the WR-Chat header (after the chat icon) */}
            </IonButtons>
            <IonButtons slot="end">
              {/* Reload, logout, and close controls */}
              {/* Button for Global Reload (icon only) */}
              <IonButton
                fill="clear"
                color="light"
                onClick={handleReload}
                disabled={reloading}
                aria-label="Reload app"
                title="Reload app"
              >
                <RotateCw size={20} className={reloading ? 'animate-spin' : ''} />
              </IonButton>
              {/* Button for Logout (after Reload, before Close; danger red so it reads as exit) */}
              <IonButton
                fill="clear"
                color="danger"
                onClick={handleLogout}
                aria-label="Logout"
                title="Logout"
              >
                <LogOut size={20} />
              </IonButton>
              {/* Button for Close App */}
              <IonButton
                fill="clear"
                color="light"
                onClick={handleClose}
                aria-label="Close app"
                title="Close app"
              >
                <X size={20} />
              </IonButton>
            </IonButtons>
          </IonToolbar>
        </IonHeader>
      )}
      {/* ======================================================================== */}
      {/* Route body — login content or padded route content                        */}
      {/* ======================================================================== */}
      <div className={`ionic-route-body ${isLoginPage ? 'ionic-route-login' : ''}`}>
        <div className={isLoginPage ? '' : 'p-2 sm:p-3 md:p-4 max-w-[100vw] overflow-x-hidden'}>
          {children}
        </div>
      </div>
    </IonPage>
  )
}
