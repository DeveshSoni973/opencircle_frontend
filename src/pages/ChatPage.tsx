/**
 * Active conversation view: renders the header, scrollable message timeline
 * with date separators and iMessage-style thinking bubble, composer, and info drawer.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ChevronDown,
  Info,
  Loader2,
  Sparkles,
  WifiOff,
} from 'lucide-react'
import { Avatar, GroupAvatarStack } from '@/components/ui/Avatar'
import { MessageBubble } from '@/components/chat/MessageBubble'
import { TypingBubble } from '@/components/chat/TypingBubble'
import { Composer } from '@/components/chat/Composer'
import { ChatInfoDrawer } from '@/components/chat/ChatInfoDrawer'
import {
  flattenMessagePages,
  useAgents,
  useGroup,
  useMessages,
  useProviders,
} from '@/lib/queries'
import { useAppStore } from '@/lib/store'
import { realtimeSocket } from '@/lib/ws'
import { formatDateLabel, formatThinkingLabel, isSameDay, PROVIDER_META } from '@/lib/utils'

const STARTER_PROMPTS = [
  'What can you help me with today?',
  'Brainstorm 3 creative ideas for a weekend project.',
  'Explain a complex topic simply.',
]

export default function ChatPage() {
  const { chatId } = useParams<{ chatId: string }>()
  const navigate = useNavigate()
  // Track which chatId has the drawer open so switching chats automatically closes it
  const [drawerOpenForChat, setDrawerOpenForChat] = useState<string | null>(null)
  const drawerOpen = drawerOpenForChat === chatId
  const toggleDrawer = () => setDrawerOpenForChat((prev) => (prev === chatId ? null : (chatId ?? null)))
  const closeDrawer = () => setDrawerOpenForChat(null)

  const [showScrollBtn, setShowScrollBtn] = useState(false)

  const scrollRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const stickToBottomRef = useRef(true)

  const { data: group, isLoading: groupLoading, isError: groupError } = useGroup(chatId)
  const {
    data: messagesData,
    isLoading: messagesLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useMessages(chatId)
  const messages = useMemo(() => flattenMessagePages(messagesData), [messagesData])
  const { data: allAgents = [] } = useAgents()
  const { data: providers = [] } = useProviders()

  const connectionStatus = useAppStore((s) => s.connectionStatus)
  const isThinking = useAppStore((s) => (chatId ? Boolean(s.runningGroups[chatId]) : false))
  const setActiveGroupId = useAppStore((s) => s.setActiveGroupId)

  // Track active group for unread badge clearing
  useEffect(() => {
    setActiveGroupId(chatId ?? null)
    stickToBottomRef.current = true
    return () => setActiveGroupId(null)
  }, [chatId, setActiveGroupId])

  // Auto-scroll on new messages or typing bubble appearing
  useEffect(() => {
    if (stickToBottomRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: messages.length <= 1 ? 'auto' : 'smooth' })
    }
  }, [messages.length, isThinking, chatId])

  const handleScroll = () => {
    const el = scrollRef.current
    if (!el) return
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    const nearBottom = distanceFromBottom < 140
    stickToBottomRef.current = nearBottom
    setShowScrollBtn(!nearBottom)
  }

  const scrollToBottom = () => {
    stickToBottomRef.current = true
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const handleLoadOlder = async () => {
    const el = scrollRef.current
    const prevHeight = el?.scrollHeight ?? 0
    const prevTop = el?.scrollTop ?? 0
    await fetchNextPage()
    // Keep the viewport anchored on the messages the user was already reading
    requestAnimationFrame(() => {
      if (!el) return
      el.scrollTop = prevTop + (el.scrollHeight - prevHeight)
    })
  }

  const members = useMemo(() => group?.agents ?? [], [group?.agents])
  const isGroup = members.length > 1
  const primaryAgent = members[0]

  const memberMap = useMemo(
    () => new Map(members.map((m) => [m.id, m])),
    [members]
  )
  const agentDetail = primaryAgent
    ? allAgents.find((a) => a.id === primaryAgent.id)
    : undefined
  const providerDetail = agentDetail
    ? providers.find((p) => p.id === agentDetail.provider_id)
    : undefined

  const subtitle = isThinking
    ? formatThinkingLabel(members)
    : isGroup
      ? members.map((m) => m.name).join(', ')
      : agentDetail
        ? `${agentDetail.model}${providerDetail ? ` · ${PROVIDER_META[providerDetail.provider_key].label}` : ''}`
        : members.length === 0
          ? 'No agents in this chat'
          : 'Direct Agent'

  const handleSend = async (content: string) => {
    if (!chatId) return
    stickToBottomRef.current = true
    try {
      await realtimeSocket.sendMessage(chatId, content)
    } catch {
      // toast already shown by socket manager
    }
  }

  if (groupLoading) {
    return (
      <div className="h-full flex items-center justify-center chat-wallpaper text-text-muted">
        <Loader2 className="h-6 w-6 animate-spin text-accent" />
      </div>
    )
  }

  if (groupError || !group) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6 text-center chat-wallpaper">
        <p className="text-base font-semibold text-text-primary">Chat not found</p>
        <p className="mt-1 text-sm text-text-muted">
          This conversation may have been deleted.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mt-4 px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-accent-foreground text-sm font-medium transition-colors"
        >
          Back to Chats
        </button>
      </div>
    )
  }

  return (
    <div className="h-full flex min-w-0">
      {/* Main chat column */}
      <div className="flex-1 min-w-0 h-full flex flex-col">
        {/* Header */}
        <header className="h-[60px] px-3 sm:px-4 flex items-center gap-2.5 bg-bg-header backdrop-blur-md border-b border-border-subtle shrink-0 z-10">
          <button
            type="button"
            onClick={() => navigate('/')}
            aria-label="Back to chats"
            className="md:hidden p-2 -ml-1 rounded-full text-text-secondary hover:bg-bg-hover transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={toggleDrawer}
            className="flex-1 min-w-0 flex items-center gap-3 text-left py-1 rounded-xl hover:bg-bg-hover/60 px-1.5 -ml-1 transition-colors"
          >
            {isGroup ? (
              <GroupAvatarStack agents={members} name={group.name} size="md" />
            ) : (
              <Avatar
                name={primaryAgent?.name || group.name}
                avatar={primaryAgent?.avatar}
                id={primaryAgent?.id}
                size="md"
              />
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-[15px] font-semibold text-text-primary truncate">
                  {group.name}
                </h1>
                {isGroup && (
                  <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md bg-accent-soft text-accent-soft-text text-[10px] font-semibold">
                    {members.length}
                  </span>
                )}
              </div>
              <p
                className={`text-xs truncate ${
                  isThinking ? 'text-accent font-medium' : 'text-text-muted'
                }`}
              >
                {subtitle}
              </p>
            </div>
          </button>

          {connectionStatus === 'disconnected' && (
            <span
              title="Reconnecting to realtime server…"
              className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-full bg-red-500/10 text-red-600 dark:text-red-400 text-[11px] font-medium"
            >
              <WifiOff className="h-3 w-3" />
              Offline
            </span>
          )}

          <button
            type="button"
            onClick={toggleDrawer}
            aria-label="Toggle chat info"
            title="Chat info"
            className={`p-2 rounded-full transition-colors ${
              drawerOpen
                ? 'bg-accent-soft text-accent'
                : 'text-text-secondary hover:text-text-primary hover:bg-bg-hover'
            }`}
          >
            <Info className="h-[19px] w-[19px]" />
          </button>
        </header>

        {/* Messages viewport */}
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          role="log"
          aria-label="Messages"
          aria-live="polite"
          className="relative flex-1 min-h-0 overflow-y-auto chat-wallpaper px-3 sm:px-6 py-4"
        >
          <div className="max-w-4xl mx-auto flex flex-col min-h-full">
            {messagesLoading ? (
              <div className="flex-1 flex items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-accent" />
              </div>
            ) : messages.length === 0 && !isThinking ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-12 px-4">
                {isGroup ? (
                  <GroupAvatarStack agents={members} name={group.name} size="lg" />
                ) : (
                  <Avatar
                    name={primaryAgent?.name || group.name}
                    avatar={primaryAgent?.avatar}
                    id={primaryAgent?.id}
                    size="xl"
                  />
                )}
                <h2 className="mt-4 text-lg font-semibold text-text-primary">
                  {group.name}
                </h2>
                <p className="mt-1 text-sm text-text-muted max-w-sm">
                  {group.description ||
                    (isGroup
                      ? 'Send a message and your agents will jump in naturally when they have something to add.'
                      : 'Say hello! Your agent will think and send its full reply in one go.')}
                </p>

                {members.length > 0 && (
                  <div className="mt-5 flex flex-wrap justify-center gap-2 max-w-lg">
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => void handleSend(prompt)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-bg-surface hover:bg-accent-soft border border-border-subtle text-xs font-medium text-text-secondary hover:text-accent-soft-text transition-colors shadow-xs"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-accent" />
                        {prompt}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col pb-2">
                {(hasNextPage || isFetchingNextPage) && (
                  <div className="flex justify-center mb-2">
                    <button
                      type="button"
                      onClick={() => void handleLoadOlder()}
                      disabled={isFetchingNextPage}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-bg-surface/90 border border-border-subtle text-[11px] font-medium text-text-secondary hover:text-accent hover:border-accent/40 disabled:opacity-60 transition-colors shadow-xs backdrop-blur-xs"
                    >
                      {isFetchingNextPage && <Loader2 className="h-3 w-3 animate-spin" />}
                      {isFetchingNextPage ? 'Loading older messages…' : 'Load older messages'}
                    </button>
                  </div>
                )}
                {messages.map((msg, i) => {
                  const prev = messages[i - 1]
                  const next = messages[i + 1]

                  const showDate = !prev || !isSameDay(prev.created_at, msg.created_at)

                  const sameSenderAsPrev =
                    !showDate &&
                    prev &&
                    prev.sender_type === msg.sender_type &&
                    prev.agent_id === msg.agent_id

                  const sameSenderAsNext =
                    next &&
                    isSameDay(msg.created_at, next.created_at) &&
                    next.sender_type === msg.sender_type &&
                    next.agent_id === msg.agent_id

                  return (
                    <div key={msg.id}>
                      {showDate && (
                        <div className="flex justify-center my-4">
                          <span className="px-3 py-1 rounded-full bg-bg-surface/90 border border-border-subtle text-[11px] font-medium text-text-muted shadow-xs backdrop-blur-xs">
                            {formatDateLabel(msg.created_at)}
                          </span>
                        </div>
                      )}
                      <MessageBubble
                        message={msg}
                        agent={msg.agent_id ? memberMap.get(msg.agent_id) : undefined}
                        isGroup={isGroup}
                        isFirstInSequence={!sameSenderAsPrev}
                        isLastInSequence={!sameSenderAsNext}
                      />
                    </div>
                  )
                })}

                {/* iMessage-style thinking bubble while agents prepare their full reply */}
                {isThinking && <TypingBubble agents={members} isGroup={isGroup} />}
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Floating jump-to-bottom button */}
          {showScrollBtn && (
            <button
              type="button"
              onClick={scrollToBottom}
              aria-label="Scroll to latest message"
              className="sticky bottom-3 ml-auto mr-1 h-9 w-9 rounded-full bg-bg-surface border border-border text-text-secondary hover:text-accent hover:border-accent/40 flex items-center justify-center transition-all"
              style={{ boxShadow: 'var(--shadow-popover)' }}
            >
              <ChevronDown className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Composer */}
        <Composer
          onSend={handleSend}
          disabled={members.length === 0}
          isThinking={isThinking}
          placeholder={`Message ${group.name}…`}
        />
      </div>

      {/* Info Drawer */}
      <ChatInfoDrawer
        key={`${group.id}:${group.name}:${group.description ?? ''}:${group.system_prompt ?? ''}`}
        open={drawerOpen}
        onClose={closeDrawer}
        group={group}
      />
    </div>
  )
}
