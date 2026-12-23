//#region web/src/App.tsx
/**
 * This file provides the main application component.
 * It sets up the React Router and renders the main layout of the application.
 * The actual layout logic (sidebar rendering, routes) is now in AppLayout.
 * This separation allows for better organization and maintainability of the codebase, 
 * as the App component is now focused solely on setting up the routing and rendering the main layout, 
 * while the AppLayout component can handle all the specifics of the application's layout and navigation.
 */
//#endregion

import { IonApp, setupIonicReact } from '@ionic/react'
import { IonReactRouter } from '@ionic/react-router'
import { Toaster } from 'sonner'
import { AppLayout } from './core/layouts'
import { QueryClientProvider } from './core/providers'

setupIonicReact()

/**
 * App - Root application component
 * 
 * This is the entry point that sets up the React Router and renders the main layout.
 * The actual layout logic (sidebar rendering, routes) is now in AppLayout.
 *
 * Note: ErrorBoundary wrapping is performed in main.tsx at the StrictMode level,
 * alongside global window.onerror / unhandledrejection handlers that POST to
 * /api/client-errors — which routes client errors into the same Loki + error-log
 * pipeline as server errors.
 */
function App() {
  return (
    <QueryClientProvider>
      <IonApp>
        <IonReactRouter>
          <AppLayout />
        </IonReactRouter>
        {/* Toast notifications — bottom-center overlay */}
        <Toaster position="bottom-center" richColors closeButton />
      </IonApp>
    </QueryClientProvider>
  )
}

export default App
