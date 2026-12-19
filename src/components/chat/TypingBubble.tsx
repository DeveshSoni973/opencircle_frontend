/**
 * iMessage-style animated 3-dot thinking bubble shown on the incoming side
 * while agents decide and generate their full reply.
 */
import { Avatar } from '@/components/ui/Avatar'
import type { GroupAgent } from '@/lib/types'

interface TypingBubbleProps {
  agents: GroupAgent[]
  isGroup: boolean
}

/**
 * iMessage-style thinking/typing bubble shown while agents decide & generate
 * their full reply (replies arrive whole, never streamed).
 */
export function TypingBubble({ agents, isGroup }: TypingBubbleProps) {
  const primaryAgent = agents[0]
  const label = isGroup
    ? agents.length > 1
      ? 'Thinking…'
      : primaryAgent
        ? `${primaryAgent.name} is thinking…`
        : 'Thinking…'
    : primaryAgent
      ? `${primaryAgent.name} is thinking…`
      : 'Thinking…'

  return (
    <div
      className="flex items-end gap-2 mt-2 animate-bubble-in"
      role="status"
      aria-label={label}
    >
      {primaryAgent && (
        <Avatar
          name={primaryAgent.name}
          avatar={primaryAgent.avatar}
          id={primaryAgent.id}
          size="xs"
          className="mb-0.5"
        />
      )}

      <div className="flex flex-col items-start gap-1">
        <div
          className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-[6px] bg-bubble-in px-4 py-3 border border-border-subtle/70"
          style={{ boxShadow: 'var(--shadow-bubble)' }}
        >
          <span className="typing-dot h-2 w-2 rounded-full bg-accent/80" />
          <span className="typing-dot h-2 w-2 rounded-full bg-accent/80" />
          <span className="typing-dot h-2 w-2 rounded-full bg-accent/80" />
        </div>
        <span className="px-1.5 text-[11px] text-text-muted">{label}</span>
      </div>
    </div>
  )
}
