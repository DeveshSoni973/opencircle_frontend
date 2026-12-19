/**
 * Root application component: sets up React Query, routing, theme sync,
 * the global WebSocket connection, and toast notifications.
 */
import { useEffect } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import HomePage from '@/pages/HomePage'
import SettingsPage from '@/pages/SettingsPage'
import ChatPage from '@/pages/ChatPage'
import EmptyState from '@/pages/EmptyState'
import { Toasts } from '@/components/ui/Toasts'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { applyTheme, useAppStore } from '@/lib/store'
import { realtimeSocket } from '@/lib/ws'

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
        <Routes>
          <Route path="/" element={<HomePage />}>
            <Route index element={<EmptyState />} />
            <Route path="chat/:chatId" element={<ChatPage />} />
          </Route>
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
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
