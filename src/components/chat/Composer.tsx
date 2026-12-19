/**
 * Message input bar with an auto-growing textarea (Enter to send, Shift+Enter
 * for newline) and circular send button.
 */
import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Loader2 } from 'lucide-react'

interface ComposerProps {
  onSend: (content: string) => void | Promise<void>
  disabled?: boolean
  isThinking?: boolean
  placeholder?: string
}

export function Composer({
  onSend,
  disabled = false,
  isThinking = false,
  placeholder = 'Message…',
}: ComposerProps) {
  const [value, setValue] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 150)}px`
  }, [value])

  const submit = () => {
    const trimmed = value.trim()
    if (!trimmed || disabled) return
    setValue('')
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
    void onSend(trimmed)
  }

  const canSend = value.trim().length > 0 && !disabled

  return (
    <div className="px-3 sm:px-5 py-3 bg-bg-header backdrop-blur-md border-t border-border-subtle">
      <div className="max-w-4xl mx-auto flex items-end gap-2">
        <div className="flex-1 flex items-end rounded-[24px] bg-bg-input border border-border-subtle focus-within:border-accent/60 focus-within:ring-2 focus-within:ring-accent/15 transition-all px-4 py-2">
          <textarea
            ref={textareaRef}
            rows={1}
            aria-label="Message input"
            value={value}
            disabled={disabled}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                submit()
              }
            }}
            placeholder={
              disabled
                ? 'Add an agent to start chatting…'
                : isThinking
                  ? 'Send a follow-up message…'
                  : placeholder
            }
            className="w-full resize-none bg-transparent text-[15px] leading-[1.4] text-text-primary placeholder:text-text-muted focus:outline-none focus-visible:outline-none max-h-[150px] disabled:cursor-not-allowed"
          />
        </div>

        <button
          type="button"
          onClick={submit}
          disabled={!canSend}
          aria-label="Send message"
          className={`h-10 w-10 shrink-0 rounded-full flex items-center justify-center transition-all ${
            canSend
              ? 'bg-accent hover:bg-accent-hover text-accent-foreground shadow-sm active:scale-95'
              : 'bg-bg-secondary text-text-muted cursor-not-allowed'
          }`}
        >
          {isThinking && !value.trim() ? (
            <Loader2 className="h-4 w-4 animate-spin text-accent" />
          ) : (
            <ArrowUp className="h-5 w-5 stroke-[2.25]" />
          )}
        </button>
      </div>
    </div>
  )
}
