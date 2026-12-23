//#region web/src/core/layouts/AppLayout.tsx
/**
 * AppLayout - Main layout component managing routing and sidebar display
 *
 * ROUTE WORKFLOW:
 *
 * Routes are organized in separate modules:
 *   - publicRoutes: Public routes (No auth) - Login page
 *   - productRoutes: Protected routes (Auth required) - Product management
 *   - switchboardRoutes: Protected routes (Auth required) - Switchboard management
 *   - comRoutes: Admin routes (Auth + Admin role) - Company Resources management
 *   - workRoutes: Protected routes (Auth required) - Work order management
 *
 * LAYOUT:
 *   - Login page (/): Full-width, no sidebar
 *   - All other pages: Toolbar (IonicRouteFrame) + sidebar + main content.
 *     The sidebar starts HIDDEN (`railHidden: true`) and the toolbar menu
 *     button reveals/hides it on every viewport size.
 *   - Tab (phone/tablet): the rail stays DOCKED in both states (168px open /
 *     56px folded) — it pushes the content, never overlaps it.
 *     Lap (desktop): both states dock (192px open / 64px folded).
 *
 * DEPENDENCIES:
 *   - react-router-dom: Client-side routing
 *   - routes: Route modules (publicRoutes, productRoutes, switchboardRoutes, comRoutes, workRoutes)
 *   - Switchboard: Navigation sidebar
 */
//#endregion

import { useEffect, useRef } from 'react'
import { IonContent, IonMenu, IonRouterOutlet, IonSplitPane } from '@ionic/react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Capacitor } from '@capacitor/core'
import { App as CapApp } from '@capacitor/app'
import { StatusBar, Style } from '@capacitor/status-bar'
import { SplashScreen } from '@capacitor/splash-screen'
import { LapSwitchboard, TabSwitchboard, useSwitchboardStore } from '@/features'
import { useAuthStore } from '@/features/Auth'
import { TabCustomerDialer } from '@/features/Com/Customer/Tab/TabCustomerDialer/TabCustomerDialer'
import { TabCustomerCalls } from '@/features/Com/Customer/Tab/TabCustomerCalls/TabCustomerCalls'
import { SharedLocationSheet } from '../share/SharedLocationSheet'
import { ChatSheet, ChatCallLayer } from '@/features/Chat'
import { pushBackHandler, runTopBackHandler } from '../lib/backButton'
import { WEB_SPLIT_WHEN, useIsTab } from '../hooks/useIsTab'
import { useSessionExpiry } from '../hooks/useSessionExpiry'
import { withIonicRoutePages } from '../routes/IonicRoute/IonicRoutePages'
import { publicRoutes, dashboardRoutes, prodRoutes, bulkProdRoutes, switchboardRoutes, comRoutes, workRoutes, quotationRoutes, totalRoutes, totalCashRoutes, opencodeRoutes, expRoutes, capRoutes } from '../routes'

/**
 * AppLayout - Main layout component that conditionally renders Switchboard sidebar
 *
 * Layout behavior:
 * - Login page (/): Full width, no sidebar
 * - Protected pages: Sidebar + main content
 */
export function AppLayout() {
  const menuRef = useRef<HTMLIonMenuElement>(null)
  const location = useLocation()
  const navigate = useNavigate()
  const isLoginPage = location.pathname === '/'

  // Central auth guard — most domain routes (work, exp, cap, total, com, prod…)
  // are NOT wrapped in ProtectedRoute, so when the session ends (logout button,
  // token cleared, checkAuth failure) nothing bounced the user back and the
  // shell stayed on the page with `user = null` (footer showed AX/User/User and
  // the IDP/Cash panel stopped working). Redirect on any protected path.
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  useEffect(() => {
    if (!isAuthenticated && !isLoginPage) {
      navigate('/', { replace: true })
    }
  }, [isAuthenticated, isLoginPage, navigate])

  // Drop the session when the stored JWT's `exp` passes while the shell is open
  // (a Capacitor app can stay open for days), so the guard above sends the user
  // back to sign-in instead of failing every API call with 401.
  useSessionExpiry()

  // Tab (phone/tablet, native shell) opens the rail as a custom OVERLAY drawer
  // (scrim + floating panel) so it never squeezes or clips the page; Lap
  // (desktop) keeps the docked split pane where the rail pushes the content.
  const isTab = useIsTab()
  // Collapsed rail is 64px (Lap) / 56px (Tab) instead of the full sidebar.
  const collapsed = useSwitchboardStore((s) => s.collapsed)
  // Sidebar hidden entirely; starts true so pages open full width after login.
  const railHidden = useSwitchboardStore((s) => s.railHidden)
  const setRailHidden = useSwitchboardStore((s) => s.setRailHidden)
  const splitWhen = railHidden || isTab ? 'false' : WEB_SPLIT_WHEN

  // Close the Tab drawer after navigating to a menu destination.
  const lastPathRef = useRef(location.pathname)
  useEffect(() => {
    if (!isTab || lastPathRef.current === location.pathname) return
    lastPathRef.current = location.pathname
    const state = useSwitchboardStore.getState()
    if (!state.railHidden) state.setRailHidden(true)
  }, [location.pathname, isTab])

  // Hardware back closes the Tab drawer before anything else.
  useEffect(() => {
    if (!isTab || railHidden || isLoginPage) return
    return pushBackHandler(() => {
      setRailHidden(true)
      return true
    })
  }, [isTab, railHidden, isLoginPage, setRailHidden])

  // Configure the native shell (status bar + splash) once on Android.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    StatusBar.setStyle({ style: Style.Dark }).catch(() => {})
    /* Matches --color-sidebar (royal blue) in index.css — keep the two in sync */
    StatusBar.setBackgroundColor({ color: '#082a78' }).catch(() => {})
    SplashScreen.hide().catch(() => {})
  }, [])

  // Android hardware back, in priority order:
  //   1. an open sheet/dialog (LIFO registry — nested sheets close top-most first)
  //   2. the Ionic menu
  //   3. router history
  //   4. exit the app
  // Capacitor runs EVERY listener for one back press, so this must stay the only
  // `backButton` listener in the app — overlays register with the registry instead.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    let remove: (() => void) | undefined
    CapApp.addListener('backButton', async ({ canGoBack }) => {
      // An overlay is on screen — close it and stop (never navigate/exit under it)
      if (runTopBackHandler()) return
      if (await menuRef.current?.isOpen()) {
        await menuRef.current.close()
        return
      }
      if (canGoBack) navigate(-1)
      else CapApp.exitApp()
    }).then((handle) => {
      remove = () => handle.remove()
    })
    return () => remove?.()
  }, [navigate])

  return (
    <>
      <IonSplitPane contentId="main-content" when={splitWhen} disabled={isLoginPage}>
        {/* menuId is what IonMenuButton / IonMenuToggle / menuController resolve against
            (the plain `id` is not enough) — without it every open/close call silently no-ops. */}
        <IonMenu
          ref={menuRef}
          contentId="main-content"
          id="switchboard-menu"
          menuId="switchboard-menu"
          type="overlay"
          disabled={isLoginPage || isTab}
          // Keep Ionic's menu width aligned with the shared collapsed rail state.
          className={collapsed ? 'sw-menu-collapsed' : undefined}
        >
          <IonContent className="switchboard-ion-content">
            {isTab ? <TabSwitchboard /> : <LapSwitchboard />}
          </IonContent>
        </IonMenu>
        <IonRouterOutlet id="main-content">
          {withIonicRoutePages(
            <>
              {publicRoutes}
              {dashboardRoutes}
              {prodRoutes}
              {bulkProdRoutes}
              {switchboardRoutes}
              {comRoutes}
              {workRoutes}
              {quotationRoutes}
              {totalRoutes}
              {totalCashRoutes}
              {opencodeRoutes}
              {expRoutes}
              {capRoutes}
            </>,
          )}
        </IonRouterOutlet>
      </IonSplitPane>
      {/* Tab overlay drawer — scrim + floating switchboard panel, never squeezes the page */}
      {isTab && !isLoginPage && !railHidden && (
        <div className="fixed inset-0 z-[9999]">
          {/* Scrim for  drawer backdrop (tap closes) */}
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setRailHidden(true)}
            aria-hidden="true"
          />
          {/* Panel for  Switchboard drawer */}
          <div
            className="relative z-10 h-full overflow-hidden shadow-2xl"
            style={{ width: collapsed ? 56 : 168 }}
          >
            <TabSwitchboard />
          </div>
        </div>
      )}
      {/* Sheet for  Dialer — mounted once so the toolbar button works on every page */}
      <TabCustomerDialer />
      {/* Sheet for  Calls — device call history, mounted once beside the Dialer */}
      <TabCustomerCalls />
      {/* Google Contacts picker moved inside the TabCustomerDialer sheet */}
      {/* Staff assistant moved inside the WR-Chat (ChatSheet) header */}
      {/* Sheet for  Shared location — receives Google Maps / WhatsApp shares */}
      <SharedLocationSheet />
      {/* Sheet for  WR-Chat — staff-only messaging */}
      <ChatSheet />
      {/* Layer for  WR-Chat audio calls (incoming polling + WebRTC overlay) */}
      <ChatCallLayer />
    </>
  )
}
