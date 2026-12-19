/**
 * iMessage-style animated 3-dot thinking bubble shown on the incoming side
 * while agents decide and generate their full reply, with overlapping group
 * avatars and a collective "A and B are thinking…" label.
 */
import { Avatar } from '@/components/ui/Avatar'
import type { GroupAgent } from '@/lib/types'
import { formatThinkingLabel } from '@/lib/utils'

interface TypingBubbleProps {
  agents: GroupAgent[]
  isGroup: boolean
}

export function TypingBubble({ agents, isGroup }: TypingBubbleProps) {
  const visible = isGroup ? agents.slice(0, 3) : agents.slice(0, 1)
  const overflow = isGroup ? Math.max(0, agents.length - 3) : 0
  const label = formatThinkingLabel(agents)

  return (
    <div
      className="flex flex-col items-start gap-1 mt-2.5 animate-bubble-in"
      role="status"
      aria-label={label}
    >
      <div className="flex items-end gap-2">
        {/* Overlapping iMessage-style avatar stack */}
        {visible.length > 0 && (
          <div className="flex items-center -space-x-2 mb-0.5 shrink-0">
            {visible.map((agent) => (
              <Avatar
                key={agent.id}
                name={agent.name}
                avatar={agent.avatar}
                id={agent.id}
                size="xs"
                className="ring-2 ring-bg-chat"
              />
            ))}
            {overflow > 0 && (
              <div className="h-6 w-6 rounded-full bg-bg-secondary text-text-secondary text-[10px] font-semibold flex items-center justify-center ring-2 ring-bg-chat">
                +{overflow}
              </div>
            )}
          </div>
        )}

        {/* Pulsing 3-dot bubble */}
        <div
          className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-[6px] bg-bubble-in px-4 py-3 border border-border-subtle/70"
          style={{ boxShadow: 'var(--shadow-bubble)' }}
        >
          <span className="typing-dot h-2 w-2 rounded-full bg-accent/85" />
          <span className="typing-dot h-2 w-2 rounded-full bg-accent/85" />
          <span className="typing-dot h-2 w-2 rounded-full bg-accent/85" />
        </div>
      </div>

      {/* Collective thinking caption */}
      <span className={`text-[11px] text-text-muted ${visible.length > 0 ? 'pl-1' : ''}`}>
        {label}
      </span>
    </div>
  )
}
