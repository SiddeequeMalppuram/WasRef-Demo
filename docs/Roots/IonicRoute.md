# Ionic Route Wrapper Documentation

## Overview

This system bridges **React Router v6** (`react-router-dom`) with **Ionic React** (`@ionic/react`) so every routed page automatically receives a consistent Ionic page container (`<IonPage>`), top navigation bar, global action sheets, and responsive layout padding without repeating boilerplate in individual page components.

It consists of two modules:
1. **[`IonicRouteFrame.tsx`](../../apps/web/src/core/routes/IonicRoute/IonicRouteFrame.tsx)**: The shared page shell and toolbar UI wrapper.
2. **[`IonicRoutePages.tsx`](../../apps/web/src/core/routes/IonicRoute/IonicRoutePages.tsx)**: A recursive route-tree transformer that injects `IonicRouteFrame` into `<Route>` elements.

Both modules live under `apps/web/src/core/routes/IonicRoute/`.

---

## Architecture & Component Hierarchy

```text
AppLayout
 ├── Authentication guard
 │    └── Redirects protected paths to `/` when unauthenticated
 ├── IonSplitPane
 │    ├── IonMenu
 │    │    └── TabSwitchboard or LapSwitchboard
 │    └── IonRouterOutlet
 │         └── withIonicRoutePages(route modules)
 │              └── <Route element={<IonicRouteFrame>{page}</IonicRouteFrame>}>
 │                   └── <IonPage className="ionic-route-page">
 │                        ├── <IonHeader className="safe-area-top"> (hidden on `/`)
 │                        │    └── <IonToolbar style={TOOLBAR_SKY}>
 │                        │         ├── Start controls
 │                        │         │    ├── Sidebar toggle
 │                        │         │    ├── Customer dialer
 │                        │         │    └── Google Contacts picker
 │                        │         └── End controls
 │                        │              ├── Reload
 │                        │              ├── Logout
 │                        │              └── Close app
 │                        └── <div className="ionic-route-body">
 │                             └── Padded page content
 ├── TabCustomerDialer (mounted once)
 └── TabCustomerGoogle (mounted once)
```

---

## Module Breakdown

### 1. `IonicRouteFrame`

`IonicRouteFrame` wraps individual route views in an `<IonPage>` to ensure Ionic page transitions, lifecycle management, and safe-area insets work properly.

#### Key Features & Behaviors

* **Route-Aware Chrome (`isLoginPage`)**
  * Checks `useLocation().pathname === '/'`.
  * When on the root login route (`/`), the top `<IonHeader>` is omitted and the outer body padding is removed (`ionic-route-login`), allowing a full-bleed login screen.
  * On all authenticated/inner routes, it renders the brand toolbar and applies responsive padding (`p-2 sm:p-3 md:p-4 max-w-[100vw] overflow-x-hidden`).

* **Custom Brand Toolbar (`TOOLBAR_SKY`)**
  * Ionic's built-in `color` prop only supports predefined palette tokens (`primary`, `secondary`, `dark`, etc.).
  * To achieve a Tailwind **Sky-600** (`#0284c7`) header with white text and no bottom border hairline, CSS custom properties are passed directly via `style`:
    * `--background: #0284c7`
    * `--color: #ffffff`
    * `--border-color: transparent`

* **Start Toolbar Controls (`slot="start"`)**
  * **Sidebar Toggle (`useSwitchboardStore`)**: Toggles `railHidden` across all viewport sizes to show or hide the navigation rail inside `AppLayout`'s `IonSplitPane`. Uses `/icons/logo-wr.png` as the button icon.
  * **Customer Dialer (`useTabCustomerDialerStore`)**: Triggers `open()` to display the shared quick-call sheet mounted in `AppLayout`.
  * **Google Contacts (`useTabCustomerGoogleStore`)**: Triggers `open()` to display the shared Google Contacts customer picker sheet.

* **End Toolbar Controls (`slot="end"`)**
  * **Global Reload (`handleReload`)**: Sets local `reloading` state (spinning the icon) and triggers `window.location.reload()`. This reboots the WebView/providers to refresh server state, React Query caches, Dexie caches, and the switchboard menu in one action.
  * **Logout (`handleLogout`)**: Calls `useAuthStore().logout()` and redirects to `/` with `{ replace: true }` so the user cannot navigate back into authenticated routes.
  * **Close App (`handleClose`)**: Uses `isNativePlatform()` to call Capacitor's native `App.exitApp()` on mobile shells (e.g., Android), falling back to `window.close()` in web browsers.

---

### 2. `withIonicRoutePages`

`withIonicRoutePages(routes: ReactNode)` is a utility function that traverses a JSX tree of React Router `<Route>` definitions and automatically wraps each route's `element` prop inside `<IonicRouteFrame>`.

#### Traversal Rules

| Child Node Type | Handling Behavior |
| :--- | :--- |
| **Non-element node** (text, boolean, `null`) | Preserved as-is in the output array. |
| **`React.Fragment`** | Recursively processes `fragment.props.children` so grouped routes still get wrapped. |
| **Non-`<Route>` React element** | Preserved untouched (e.g., `<Navigate>` or custom wrappers). |
| **`<Route>` without `element`** | Preserved untouched (e.g., pathless layout routes or index redirects without elements). |
| **`<Route>` with `element`** | Cloned via `React.cloneElement` with `element: <IonicRouteFrame>{route.props.element}</IonicRouteFrame>`. |

---

## AppLayout Integration

[`AppLayout.tsx`](../../apps/web/src/core/layouts/AppLayout.tsx) imports the wrapper using:

```tsx
import { withIonicRoutePages } from '../routes/IonicRoute/IonicRoutePages'
```

It then passes each route module into `withIonicRoutePages` inside `IonRouterOutlet`:

```tsx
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
```

The route modules are imported from `core/routes/index.ts`; route definitions remain in the domain-specific `*.routes.tsx` files rather than being declared directly in `AppLayout`.

## Adding A New Page

All routes passed through `AppLayout` receive the Ionic shell automatically. Do not add `<IonicRouteFrame>` manually inside a route module.

For a new page:

1. Create or reuse the page component in `apps/web/src/features/<Domain>/`.
2. Add a `<Route>` to the appropriate `apps/web/src/core/routes/<name>.routes.tsx` module.
3. Export the route module from `apps/web/src/core/routes/index.ts`.
4. If the route module is new, add its exported value to the JSX passed to `withIonicRoutePages` in `AppLayout.tsx`.

```tsx
import { Route } from 'react-router-dom'
import { ExamplePage } from '@/features/Example'

export const exampleRoutes = (
  <>
    <Route
      path="example"
      element={<ExamplePage />}
    />
  </>
)
```

```tsx
// apps/web/src/core/routes/index.ts
export { exampleRoutes } from './example.routes'
```

```tsx
// apps/web/src/core/layouts/AppLayout.tsx
import {
  // existing route modules...
  exampleRoutes,
} from '../routes'

<IonRouterOutlet id="main-content">
  {withIonicRoutePages(
    <>
      {/* existing route modules... */}
      {exampleRoutes}
    </>,
  )}
</IonRouterOutlet>
```

`withIonicRoutePages` then clones the route and produces:

```tsx
<Route
  path="example"
  element={
    <IonicRouteFrame>
      <ExamplePage />
    </IonicRouteFrame>
  }
/>
```

The `/` login route is also processed through the same wrapper. `IonicRouteFrame` detects `/` and omits the toolbar, split-pane shell, and normal page padding.

## Attaching An Existing Page

An existing React page can be attached without changing its internal layout:

```tsx
<Route
  path="existing-page"
  element={<ExistingPage />}
/>
```

If a route already wraps a page in `ProtectedRoute`, `AdminOnlyRoute`, or `AdminGroupRoute`, preserve that guard as the inner wrapper:

```tsx
<Route
  path="example"
  element={
    <ProtectedRoute>
      <ExamplePage />
    </ProtectedRoute>
  }
/>
```

The resulting hierarchy is:

```text
IonicRouteFrame
  └── ProtectedRoute / AdminGroupRoute / AdminOnlyRoute
       └── ExistingPage
```

This means authentication and role guards remain page-specific, while the Ionic header and content shell are supplied once by the route transformer.

For an existing page that only needs to join the shell:

1. Add or move its `<Route>` into the most appropriate route module.
2. Set the inner `element` to the existing page component.
3. Keep any existing route guard around that component.
4. Ensure the route module is included by `withIonicRoutePages`.

Do not move the guard outside the route's `element` merely to attach Ionic. Do not wrap the route in both `IonicRouteFrame` and `withIonicRoutePages`; `IonicRouteFrame` must be injected exactly once.

## Compatibility Rules

* Existing route modules keep using React Router `<Route>` elements.
* Existing page components do not need to import Ionic page primitives.
* A `<Fragment>` in a route module is recursively processed.
* Non-element children and non-`Route` elements are preserved.
* Routes without an `element` are preserved unchanged.
* Nested or layout routes can use the transformer, but the route should expose the page element that is intended to receive `IonicRouteFrame`.
* If a route module is already exported and passed to `withIonicRoutePages`, no further Ionic attachment step is required.

## Shared Global Overlays

`AppLayout` mounts `TabCustomerDialer` and `TabCustomerGoogle` once outside `IonRouterOutlet`. This keeps both sheets available from every route while their open/close state is controlled by toolbar stores.

## Navigation And Sidebar

* `/` disables the `IonSplitPane` and hides the `IonMenu`.
* The sidebar starts hidden with `railHidden: true` after login.
* Tab mode docks the rail at 168 px open or 56 px folded.
* Lap mode docks the rail at 192 px open or 64 px folded.
* Android back handling gives overlays priority, then closes the Ionic menu, then follows router history, then exits the app.
* `AppLayout` is the only registered Capacitor `backButton` listener; sheets and dialogs participate through the shared back-handler registry.

## Authentication Behavior

`AppLayout` redirects away from protected routes when `isAuthenticated` becomes false and the current route is not `/`. Individual route modules may add stricter role guards as needed, but the central shell guard prevents authenticated-only pages from remaining visible after logout or session loss.
