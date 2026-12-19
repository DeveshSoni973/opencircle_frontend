/**
 * Individual chat bubble with WhatsApp/iMessage sequence rounding, colored
 * sender names for group chats, safe Markdown rendering, and delivery timestamps.
 */
import { memo } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Check, Clock } from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import type { ChatMessage, GroupAgent } from '@/lib/types'
import { formatTime, getAgentColorVar } from '@/lib/utils'

interface MessageBubbleProps {
  message: ChatMessage
  agent?: GroupAgent
  isGroup: boolean
  isFirstInSequence: boolean
  isLastInSequence: boolean
}

export const MessageBubble = memo(function MessageBubble({
  message,
  agent,
  isGroup,
  isFirstInSequence,
  isLastInSequence,
}: MessageBubbleProps) {
  const isOutgoing = message.sender_type === 'user'
  const showAvatar = !isOutgoing && isGroup
  const showSenderName = !isOutgoing && isGroup && isFirstInSequence

  const radiusClass = isOutgoing
    ? isLastInSequence
      ? 'rounded-[18px] rounded-br-[5px]'
      : isFirstInSequence
        ? 'rounded-[18px] rounded-br-[10px]'
        : 'rounded-[18px] rounded-r-[10px]'
    : isLastInSequence
      ? 'rounded-[18px] rounded-bl-[5px]'
      : isFirstInSequence
        ? 'rounded-[18px] rounded-bl-[10px]'
        : 'rounded-[18px] rounded-l-[10px]'

  const senderColor = message.agent_id
    ? getAgentColorVar(message.agent_id)
    : 'var(--accent)'

  return (
    <div
      className={`flex items-end gap-2 ${isOutgoing ? 'justify-end' : 'justify-start'} ${
        isFirstInSequence ? 'mt-2.5' : 'mt-0.5'
      } animate-bubble-in`}
    >
      {/* Left avatar spacer for multi-agent group chats */}
      {showAvatar && (
        <div className="w-6 shrink-0 flex justify-center">
          {isLastInSequence && (
            <Avatar
              name={agent?.name || 'Agent'}
              avatar={agent?.avatar}
              id={agent?.id || message.agent_id || undefined}
              size="xs"
              className="mb-0.5"
            />
          )}
        </div>
      )}

      <div
        className={`relative max-w-[82%] sm:max-w-[72%] lg:max-w-[66%] has-[table]:max-w-[94%] sm:has-[table]:max-w-[88%] lg:has-[table]:max-w-[82%] px-3.5 py-2 ${radiusClass} ${
          isOutgoing
            ? 'bg-bubble-out text-bubble-out-text'
            : 'bg-bubble-in text-bubble-in-text border border-border-subtle/70'
        }`}
        style={{ boxShadow: 'var(--shadow-bubble)' }}
      >
        {showSenderName && (
          <div
            className="text-[12px] font-semibold mb-0.5 leading-snug"
            style={{ color: senderColor }}
          >
            {agent?.name || 'Unknown Agent'}
          </div>
        )}

        {isOutgoing ? (
          <p className="text-[15px] leading-[1.45] whitespace-pre-wrap break-words">
            {message.content}
          </p>
        ) : (
          <div className="chat-md">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                a: ({ ...props }) => (
                  <a {...props} target="_blank" rel="noopener noreferrer" />
                ),
                table: ({ node, ...props }) => {
                  void node
                  return (
                    <div className="chat-table-wrap">
                      <table {...props} />
                    </div>
                  )
                },
              }}
            >
              {message.content}
            </ReactMarkdown>
          </div>
        )}

        <div
          className={`mt-1 flex items-center justify-end gap-1 text-[10px] leading-none select-none ${
            isOutgoing ? 'text-bubble-out-meta' : 'text-bubble-in-meta'
          }`}
        >
          <span>{formatTime(message.created_at)}</span>
          {isOutgoing &&
            (message.pending ? (
              <Clock className="h-3 w-3 opacity-80" />
            ) : (
              <Check className="h-3 w-3 opacity-90" />
            ))}
        </div>
      </div>
    </div>
  )
})
