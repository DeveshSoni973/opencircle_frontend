/**
 * WhatsApp-style conversation sidebar: brand header, connection indicator,
 * search, All/Agents/Groups filter tabs, chat previews, unread badges, and quick-start chips.
 */
import { useMemo, useState } from 'react'
import { NavLink, useNavigate, useParams } from 'react-router-dom'
import {
  Monitor,
  Moon,
  Plus,
  Search,
  Settings,
  SquarePen,
  Sun,
  Users,
  WifiOff,
} from 'lucide-react'
import { Avatar, GroupAvatarStack } from '@/components/ui/Avatar'
import { NewChatModal } from '@/components/modals/NewChatModal'
import { useAgents, useCreateGroup, useGroupsWithDetails } from '@/lib/queries'
import { useAppStore } from '@/lib/store'
import { formatSidebarTime, formatThinkingLabel, stripMarkdownPreview } from '@/lib/utils'

type FilterTab = 'all' | 'agents' | 'groups'

export function Sidebar() {
  const navigate = useNavigate()
  const { chatId } = useParams()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FilterTab>('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [modalStep, setModalStep] = useState<'menu' | 'group'>('menu')

  const { groups, detailsMap, lastMessageMap, isLoading, isError, refetch } =
    useGroupsWithDetails()
  const { data: agents = [] } = useAgents()
  const createGroup = useCreateGroup()

  const connectionStatus = useAppStore((s) => s.connectionStatus)
  const runningGroups = useAppStore((s) => s.runningGroups)
  const unreadCounts = useAppStore((s) => s.unreadCounts)
  const theme = useAppStore((s) => s.theme)
  const setTheme = useAppStore((s) => s.setTheme)

  const cycleTheme = () => {
    const next = theme === 'system' ? 'light' : theme === 'light' ? 'dark' : 'system'
    setTheme(next)
  }

  const ThemeIcon = theme === 'light' ? Sun : theme === 'dark' ? Moon : Monitor

  const agentMap = useMemo(
    () => new Map(agents.map((a) => [a.id, a])),
    [agents]
  )

  // Agents that don't yet have a 1-on-1 direct chat
  const agentsWithoutDirectChat = useMemo(() => {
    const hasDirect = new Set<string>()
    for (const detail of detailsMap.values()) {
      if (detail.agents.length === 1) {
        hasDirect.add(detail.agents[0].id)
      }
    }
    return agents.filter((a) => !hasDirect.has(a.id))
  }, [agents, detailsMap])

  const filteredChats = useMemo(() => {
    const q = search.trim().toLowerCase()
    return groups
      .map((g) => {
        const detail = detailsMap.get(g.id)
        const members = detail?.agents ?? []
        const isGroup = members.length > 1
        const lastMsg = lastMessageMap.get(g.id)
        return { group: g, detail, members, isGroup, lastMsg }
      })
      .filter(({ group, members, isGroup }) => {
        if (filter === 'agents' && isGroup) return false
        if (filter === 'groups' && !isGroup) return false
        if (!q) return true
        if (group.name.toLowerCase().includes(q)) return true
        return members.some((m) => m.name.toLowerCase().includes(q))
      })
      .sort((a, b) => {
        const ta = a.lastMsg?.created_at || a.detail?.created_at || ''
        const tb = b.lastMsg?.created_at || b.detail?.created_at || ''
        return tb.localeCompare(ta)
      })
  }, [groups, detailsMap, lastMessageMap, filter, search])

  const startQuickAgentChat = async (agentId: string, agentName: string) => {
    const created = await createGroup.mutateAsync({
      name: agentName,
      description: null,
      system_prompt: 'default',
      agent_ids: [agentId],
    })
    navigate(`/chat/${created.id}`)
  }

  return (
    <aside className="w-full md:w-[340px] lg:w-[360px] shrink-0 h-full flex flex-col bg-bg-sidebar border-r border-border">
      {/* Top Navbar */}
      <div className="h-[60px] px-4 flex items-center justify-between border-b border-border-subtle shrink-0">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex items-center gap-2.5 text-left group"
        >
          <div className="h-8 w-8 rounded-full bg-accent text-accent-foreground flex items-center justify-center font-bold text-sm shadow-sm group-hover:scale-105 transition-transform">
            OC
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-[16px] font-bold tracking-tight text-text-primary">
                OpenCircle
              </span>
              <span
                title={`Realtime: ${connectionStatus}`}
                className={`h-2 w-2 rounded-full transition-colors ${
                  connectionStatus === 'connected'
                    ? 'bg-emerald-500'
                    : connectionStatus === 'connecting'
                      ? 'bg-amber-400 animate-pulse'
                      : 'bg-red-500'
                }`}
              />
            </div>
          </div>
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={cycleTheme}
            title={`Theme: ${theme}`}
            aria-label={`Switch theme (current: ${theme})`}
            className="p-2 rounded-full text-text-secondary hover:text-text-primary hover:bg-bg-hover transition-colors"
          >
            <ThemeIcon className="h-[18px] w-[18px]" />
          </button>
          <button
            type="button"
            onClick={() => {
              setModalStep('menu')
              setModalOpen(true)
            }}
            title="New chat or group"
            aria-label="New chat or group"
            className="p-2 rounded-full text-text-secondary hover:text-accent hover:bg-accent-soft transition-colors"
          >
            <SquarePen className="h-[18px] w-[18px]" />
          </button>
          <NavLink
            to="/settings"
            title="Settings (Providers & Agents)"
            aria-label="Settings"
            className={({ isActive }) =>
              `p-2 rounded-full transition-colors ${
                isActive
                  ? 'bg-accent-soft text-accent'
                  : 'text-text-secondary hover:text-text-primary hover:bg-bg-hover'
              }`
            }
          >
            <Settings className="h-[18px] w-[18px]" />
          </NavLink>
        </div>
      </div>

      {/* Search + Filter Pills */}
      <div className="px-3 pt-3 pb-2 shrink-0 flex flex-col gap-2.5">
        <div className="relative">
          <Search className="h-4 w-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search agents or groups"
            className="w-full rounded-xl bg-bg-input pl-9 pr-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent/20 transition-all"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'agents', label: 'Agents' },
              { id: 'groups', label: 'Groups' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                filter === tab.id
                  ? 'bg-accent text-accent-foreground'
                  : 'bg-bg-input text-text-secondary hover:bg-bg-hover hover:text-text-primary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Connection error banner */}
      {isError && (
        <div className="mx-3 mb-2 p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center gap-2 text-xs text-red-600 dark:text-red-400">
          <WifiOff className="h-4 w-4 shrink-0" />
          <span className="flex-1 min-w-0">Backend unreachable</span>
          <button
            type="button"
            onClick={() => void refetch()}
            className="font-semibold underline hover:opacity-80"
          >
            Retry
          </button>
        </div>
      )}

      {/* Chat List */}
      <div className="flex-1 min-h-0 overflow-y-auto px-2 pb-3">
        {isLoading ? (
          <div className="flex flex-col gap-1 p-1">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-3 p-2.5 rounded-xl animate-pulse">
                <div className="h-11 w-11 rounded-full bg-bg-input shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-2/3 rounded bg-bg-input" />
                  <div className="h-3 w-4/5 rounded bg-bg-input" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredChats.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <div className="mx-auto mb-3 h-11 w-11 rounded-full bg-accent-soft text-accent flex items-center justify-center">
              {filter === 'groups' ? (
                <Users className="h-5 w-5" />
              ) : (
                <Plus className="h-5 w-5" />
              )}
            </div>
            <p className="text-sm font-medium text-text-primary">
              {search
                ? 'No matching chats'
                : filter === 'groups'
                  ? 'No groups yet'
                  : 'No conversations yet'}
            </p>
            <p className="mt-1 text-xs text-text-muted">
              {search
                ? 'Try a different search term.'
                : 'Start a 1-on-1 chat with an agent or create a group.'}
            </p>
            {!search && (
              <button
                type="button"
                onClick={() => {
                  setModalStep(filter === 'groups' ? 'group' : 'menu')
                  setModalOpen(true)
                }}
                className="mt-3 px-3.5 py-1.5 rounded-full bg-accent hover:bg-accent-hover text-accent-foreground text-xs font-medium transition-colors"
              >
                {filter === 'groups' ? 'Create Group' : 'New Chat'}
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-0.5">
            {filteredChats.map(({ group, members, isGroup, lastMsg }) => {
              const isActive = chatId === group.id
              const isThinking = Boolean(runningGroups[group.id])
              const unread = unreadCounts[group.id] || 0
              const primaryAgent = members[0]
              const modelHint = primaryAgent
                ? agentMap.get(primaryAgent.id)?.model
                : undefined

              let preview = isGroup
                ? members.map((m) => m.name).join(', ')
                : modelHint || group.description || 'Tap to message'

              if (lastMsg) {
                const snippet = stripMarkdownPreview(lastMsg.content)
                if (lastMsg.sender_type === 'user') {
                  preview = `You: ${snippet}`
                } else if (isGroup) {
                  const senderName =
                    (lastMsg.agent_id && agentMap.get(lastMsg.agent_id)?.name) ||
                    members.find((m) => m.id === lastMsg.agent_id)?.name ||
                    'Agent'
                  preview = `${senderName}: ${snippet}`
                } else {
                  preview = snippet
                }
              }

              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => navigate(`/chat/${group.id}`)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
                    isActive
                      ? 'bg-bg-active'
                      : 'hover:bg-bg-hover'
                  }`}
                >
                  {isGroup ? (
                    <GroupAvatarStack agents={members} name={group.name} size="lg" />
                  ) : (
                    <Avatar
                      name={primaryAgent?.name || group.name}
                      avatar={primaryAgent?.avatar}
                      id={primaryAgent?.id}
                      size="lg"
                    />
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[14.5px] truncate ${
                          isActive || unread > 0
                            ? 'font-semibold text-text-primary'
                            : 'font-medium text-text-primary'
                        }`}
                      >
                        {group.name}
                      </span>
                      <span
                        className={`text-[11px] shrink-0 ${
                          unread > 0 || isThinking
                            ? 'text-accent font-medium'
                            : 'text-text-muted'
                        }`}
                      >
                        {formatSidebarTime(lastMsg?.created_at)}
                      </span>
                    </div>

                    <div className="mt-0.5 flex items-center justify-between gap-2">
                      {isThinking ? (
                        <span className="text-[13px] font-medium text-accent truncate flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-0.5 shrink-0">
                            <span className="typing-dot h-1.5 w-1.5 rounded-full bg-accent" />
                            <span className="typing-dot h-1.5 w-1.5 rounded-full bg-accent" />
                            <span className="typing-dot h-1.5 w-1.5 rounded-full bg-accent" />
                          </span>
                          <span className="truncate">{formatThinkingLabel(members)}</span>
                        </span>
                      ) : (
                        <span className="text-[13px] text-text-muted truncate">
                          {preview}
                        </span>
                      )}

                      {unread > 0 && !isActive && (
                        <span className="shrink-0 min-w-[20px] h-5 px-1.5 rounded-full bg-accent text-accent-foreground text-[11px] font-semibold flex items-center justify-center">
                          {unread > 99 ? '99+' : unread}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        )}

        {/* Quick-start chips for agents without a direct chat yet */}
        {agentsWithoutDirectChat.length > 0 && !search && filter !== 'groups' && (
          <div className="mt-4 px-2 pt-3 border-t border-border-subtle">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-text-muted mb-2 px-1">
              Start chatting
            </div>
            <div className="flex flex-wrap gap-1.5">
              {agentsWithoutDirectChat.map((agent) => (
                <button
                  key={agent.id}
                  type="button"
                  disabled={createGroup.isPending}
                  onClick={() => void startQuickAgentChat(agent.id, agent.name)}
                  className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full bg-bg-input hover:bg-accent-soft border border-border-subtle text-xs font-medium text-text-secondary hover:text-accent-soft-text transition-colors"
                >
                  <Avatar name={agent.name} avatar={agent.avatar} id={agent.id} size="xs" />
                  <span className="truncate max-w-[110px]">{agent.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <NewChatModal
        key={modalStep}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        detailsMap={detailsMap}
        initialStep={modalStep}
      />
    </aside>
  )
}
