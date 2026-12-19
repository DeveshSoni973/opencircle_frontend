import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MessageBubble } from './MessageBubble'
import type { ChatMessage } from '@/lib/types'

const baseMessage: ChatMessage = {
  id: 'm1',
  sender_type: 'agent',
  agent_id: 'a1',
  content: '',
  created_at: '2026-01-01T12:00:00.000Z',
}

function renderAgent(content: string, extra?: Partial<ChatMessage>) {
  return render(
    <MessageBubble
      message={{ ...baseMessage, content, ...extra }}
      agent={{ id: 'a1', name: 'Naruto', avatar: null }}
      isGroup={false}
      isFirstInSequence
      isLastInSequence
    />
  )
}

describe('MessageBubble', () => {
  it('renders GFM tables inside a scroll-safe wrapper without crushing columns', () => {
    const content = [
      '| Villain | Power | Role |',
      '| --- | --- | --- |',
      '| Kaguya Ōtsutsuki | Cosmic (ability to reshape reality) | Represents the ultimate external threat |',
      '| Orochimaru | High (immortality, forbidden jutsu) | Persistent threat across both parts of the series |',
    ].join('\n')

    const { container } = renderAgent(content)

    const table = screen.getByRole('table')
    expect(table).toBeInTheDocument()
    expect(table.parentElement).toHaveClass('chat-table-wrap')
    expect(screen.getByRole('columnheader', { name: 'Villain' })).toBeInTheDocument()
    expect(screen.getByText('Kaguya Ōtsutsuki')).toBeInTheDocument()
    expect(screen.getByText(/Represents the ultimate external threat/)).toBeInTheDocument()
    // Table bubbles get the wider has-[table] max-width classes
    expect(container.querySelector('.has-\\[table\\]\\:max-w-\\[94\\%\\]')).not.toBeNull()
  })

  it('opens links safely in a new tab', () => {
    renderAgent('See [docs](https://example.com)')
    const link = screen.getByRole('link', { name: 'docs' })
    expect(link).toHaveAttribute('href', 'https://example.com')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('shows sender name and avatar spacer for group chats on first message in sequence', () => {
    const { container } = render(
      <MessageBubble
        message={{ ...baseMessage, content: 'hello there' }}
        agent={{ id: 'a1', name: 'Naruto', avatar: null }}
        isGroup
        isFirstInSequence
        isLastInSequence
      />
    )
    expect(screen.getByText('Naruto')).toBeInTheDocument()
    expect(container.querySelector('.w-6.shrink-0')).not.toBeNull()
  })

  it('renders outgoing messages as plain text with optimistic clock icon when pending', () => {
    const { container } = render(
      <MessageBubble
        message={{
          id: 'p1',
          sender_type: 'user',
          agent_id: null,
          content: '**not markdown**',
          created_at: '2026-01-01T12:00:00.000Z',
          pending: true,
        }}
        isGroup={false}
        isFirstInSequence
        isLastInSequence
      />
    )
    expect(screen.getByText('**not markdown**')).toBeInTheDocument()
    expect(container.querySelector('table')).toBeNull()
    expect(container.querySelector('svg.lucide-clock')).not.toBeNull()
  })
})
