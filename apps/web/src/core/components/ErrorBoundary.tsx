//#region web/src/core/components/ErrorBoundary.tsx
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { apiUrl } from '@/core/lib/Aib.env'

interface Props { children: ReactNode }
interface State { hasError: boolean; error: Error | null }

function reportClientError(type: string, data: Record<string, unknown>) {
  fetch(apiUrl('/api/client-errors'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, ...data, ts: new Date().toISOString() }),
  }).catch(() => {})
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    reportClientError('render-error', {
      message: error.message,
      stack: error.stack,
      componentStack: info.componentStack,
    })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 24, color: '#ef4444', fontFamily: 'monospace' }}>
          <h2>Client Render Error</h2>
          <pre>{this.state.error?.message}</pre>
          <button onClick={() => this.setState({ hasError: false, error: null })}>
            Retry
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
