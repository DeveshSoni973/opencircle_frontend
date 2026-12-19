/**
 * Top-level error boundary: keeps a render crash from blanking the whole app
 * and offers a clean way to recover.
 */
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  error: Error | null
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled UI error:', error, info.componentStack)
  }

  handleReset = () => {
    this.setState({ error: null })
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div
        role="alert"
        className="h-screen flex flex-col items-center justify-center p-6 text-center bg-bg-app text-text-primary"
      >
        <div className="h-12 w-12 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center mb-4">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h1 className="text-lg font-semibold">Something went wrong</h1>
        <p className="mt-1 max-w-sm text-sm text-text-secondary">
          An unexpected error broke this screen. Your chats are stored locally and are safe.
        </p>
        {this.state.error.message && (
          <pre className="mt-3 max-w-md overflow-x-auto rounded-lg bg-bg-input px-3 py-2 text-xs text-text-muted">
            {this.state.error.message}
          </pre>
        )}
        <div className="mt-5 flex items-center gap-2">
          <button
            type="button"
            onClick={this.handleReset}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent hover:bg-accent-hover text-accent-foreground text-sm font-medium transition-colors"
          >
            <RotateCcw className="h-4 w-4" />
            Try again
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-full border border-border bg-bg-surface hover:bg-bg-hover text-sm font-medium transition-colors"
          >
            Reload app
          </button>
        </div>
      </div>
    )
  }
}
