/**
 * Root application component: sets up React Query, routing, theme sync,
 * the global WebSocket connection, and toast notifications.
 */
import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import HomePage from '@/pages/HomePage'
import EmptyState from '@/pages/EmptyState'
import { Toasts } from '@/components/ui/Toasts'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { applyTheme, useAppStore } from '@/lib/store'
import { realtimeSocket } from '@/lib/ws'

// Route-level code splitting: settings and the chat view (markdown stack) load on demand
const SettingsPage = lazy(() => import('@/pages/SettingsPage'))
const ChatPage = lazy(() => import('@/pages/ChatPage'))

function RouteFallback() {
  return (
    <div className="h-full flex items-center justify-center chat-wallpaper text-text-muted">
      <Loader2 className="h-6 w-6 animate-spin text-accent" />
    </div>
  )
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

function AppShell() {
  const theme = useAppStore((s) => s.theme)

  // Start WebSocket connection once for the entire app
  useEffect(() => {
    realtimeSocket.start(queryClient)
    return () => {
      realtimeSocket.stop()
    }
  }, [])

  // Apply theme & listen to system color scheme changes
  useEffect(() => {
    applyTheme(theme)
    if (theme !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyTheme('system')
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [theme])

  return (
    <>
      <BrowserRouter>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<HomePage />}>
              <Route index element={<EmptyState />} />
              <Route path="chat/:chatId" element={<ChatPage />} />
            </Route>
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
      <Toasts />
    </>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AppShell />
      </QueryClientProvider>
    </ErrorBoundary>
  )
}
