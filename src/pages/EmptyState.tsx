/**
 * Placeholder view shown when no conversation is selected, with quick actions
 * to start a new agent/group chat or jump into Settings for initial setup.
 */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MessageSquarePlus, Settings, Sparkles, Users } from 'lucide-react'
import { NewChatModal } from '@/components/modals/NewChatModal'
import { useAgents, useGroupsWithDetails, useProviders } from '@/lib/queries'

export default function EmptyState() {
  const navigate = useNavigate()
  const { data: providers = [] } = useProviders()
  const { data: agents = [] } = useAgents()
  const { detailsMap } = useGroupsWithDetails()
  const [modalOpen, setModalOpen] = useState(false)
  const [modalStep, setModalStep] = useState<'menu' | 'group'>('menu')

  const needsSetup = providers.length === 0 || agents.length === 0

  return (
    <div className="h-full flex flex-col items-center justify-center p-6 text-center chat-wallpaper">
      <div className="max-w-md w-full flex flex-col items-center">
        <div className="h-16 w-16 rounded-[22px] bg-accent text-accent-foreground flex items-center justify-center shadow-md mb-5">
          <Sparkles className="h-8 w-8" />
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-text-primary">
          Welcome to OpenCircle
        </h1>
        <p className="mt-2 text-sm text-text-secondary leading-relaxed">
          {needsSetup
            ? 'Add a model provider and create your first AI agent to start messaging 1-on-1 or in group chats.'
            : 'Pick a conversation from the sidebar, message an agent directly, or spin up a multi-agent group chat.'}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          {needsSetup ? (
            <button
              type="button"
              onClick={() => navigate('/settings')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-accent hover:bg-accent-hover text-accent-foreground text-sm font-semibold shadow-sm transition-colors"
            >
              <Settings className="h-4 w-4" />
              Set Up Providers & Agents
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setModalStep('menu')
                  setModalOpen(true)
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-accent hover:bg-accent-hover text-accent-foreground text-sm font-semibold shadow-sm transition-colors"
              >
                <MessageSquarePlus className="h-4 w-4" />
                New Agent Chat
              </button>
              <button
                type="button"
                onClick={() => {
                  setModalStep('group')
                  setModalOpen(true)
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-bg-surface hover:bg-bg-hover border border-border text-text-primary text-sm font-medium transition-colors"
              >
                <Users className="h-4 w-4 text-accent" />
                New Group
              </button>
            </>
          )}
        </div>

        <p className="mt-8 text-[11px] text-text-muted">
          Local-first · Your agents reply whole with live thinking indicators
        </p>
      </div>

      <NewChatModal
        key={modalStep}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        detailsMap={detailsMap}
        initialStep={modalStep}
      />
    </div>
  )
}
