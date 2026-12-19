/**
 * Main chat shell layout: shows the sidebar + active chat side by side on
 * desktop, and switches cleanly between the two panes on mobile.
 */
import { Outlet, useParams } from 'react-router-dom'
import { Sidebar } from '@/components/Sidebar/Sidebar'

export default function HomePage() {
  const { chatId } = useParams()

  return (
    <div className="flex h-screen overflow-hidden bg-bg-app">
      <a href="#main-content" className="skip-link">
        Skip to chat
      </a>
      {/* On mobile: hide sidebar when viewing a chat; on md+: always show two-pane layout */}
      <div className={`${chatId ? 'hidden md:flex' : 'flex'} w-full md:w-auto h-full shrink-0`}>
        <Sidebar />
      </div>

      {/* On mobile: hide empty state when no chat selected; show active chat full screen */}
      <main
        id="main-content"
        className={`${chatId ? 'flex' : 'hidden md:flex'} flex-1 min-w-0 h-full flex-col`}
      >
        <Outlet />
      </main>
    </div>
  )
}
