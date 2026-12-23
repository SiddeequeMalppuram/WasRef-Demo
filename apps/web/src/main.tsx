//#region web/src/main.tsx
/**
 * This file provides the entry point for the web application. 
 * It imports the necessary modules and renders the main App component into the DOM. 
 * The StrictMode component is used to highlight potential problems in the application during development.
 * The createRoot function from the react-dom/client package is used to create a root for rendering the React application.
 * The App component is imported from the App.tsx file, which serves as the main component of the application.
 * The index.css file is imported to apply global styles to the application.
 * Overall, this file sets up the foundation for the web application and ensures that the main App component is rendered correctly in the browser.
 *  
 */
//#endregion

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@ionic/react/css/core.css'
import '@ionic/react/css/normalize.css'
import '@ionic/react/css/structure.css'
import '@ionic/react/css/typography.css'
import '@ionic/react/css/padding.css'
import '@ionic/react/css/float-elements.css'
import '@ionic/react/css/text-alignment.css'
import '@ionic/react/css/text-transformation.css'
import '@ionic/react/css/flex-utils.css'
import '@ionic/react/css/display.css'
import '@fontsource-variable/inter/wght.css'
import './index.css'
import './core/offline'
import App from './App.tsx'
import { ErrorBoundary } from './core/components/ErrorBoundary'
import { apiUrl } from './core/lib/Aib.env'

// ─ Client Error Reporter ──────────────────────────────────────────────────────
/**
 * Sends client-side errors to the backend /api/client-errors endpoint.
 * Uses fetch with keepalive for reliability during unmount/error scenarios.
 */
let errorReportInProgress = false
function reportClientError(type: string, data: Record<string, unknown>) {
  if (errorReportInProgress) return
  errorReportInProgress = true
  const payload = JSON.stringify({ type, ...data, ts: new Date().toISOString() })
  fetch(apiUrl('/api/client-errors'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: payload,
    keepalive: true,
  }).catch(() => {}).finally(() => {
    errorReportInProgress = false
  })
}

const originalConsoleError = console.error
console.error = function (...args: unknown[]) {
  const msg = args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ')
  if (msg && !msg.startsWith('[HMR]')) {
    reportClientError('console-error', { message: msg })
  }
  originalConsoleError.apply(console, args)
}

window.addEventListener('error', (e) => {
  reportClientError('uncaught-error', {
    message: e.message,
    url: e.filename,
    stack: e.error?.stack,
    lineno: e.lineno,
    colno: e.colno,
  })
})

window.addEventListener('unhandledrejection', (e) => {
  reportClientError('unhandled-rejection', {
    message: e.reason?.message ?? String(e.reason),
    stack: e.reason?.stack,
  })
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
