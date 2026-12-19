import { describe, expect, it } from 'vitest'
import { formatThinkingLabel, getAgentColorVar, getInitials, stripMarkdownPreview } from './utils'
import { flattenMessagePages } from './queries'
import { useAppStore } from './store'
import type { ChatMessagePage } from './types'

describe('utils', () => {
  it('derives initials from names', () => {
    expect(getInitials('Naruto Uzumaki')).toBe('NU')
    expect(getInitials('madara')).toBe('MA')
    expect(getInitials('   ')).toBe('?')
  })

  it('strips markdown for sidebar previews', () => {
    expect(stripMarkdownPreview('## Title\n**bold** and `code`')).toBe('Title bold and code')
    expect(stripMarkdownPreview('```js\nconst a = 1\n```')).toBe('[code]')
  })

  it('formats thinking labels for different group sizes', () => {
    expect(formatThinkingLabel([])).toBe('Thinking…')
    expect(formatThinkingLabel([{ name: 'A' }])).toBe('A is thinking…')
    expect(formatThinkingLabel([{ name: 'A' }, { name: 'B' }])).toBe('A and B are thinking…')
    expect(formatThinkingLabel([{ name: 'A' }, { name: 'B' }, { name: 'C' }, { name: 'D' }])).toBe(
      'A, B, and 2 others are thinking…'
    )
  })

  it('assigns stable agent colors', () => {
    expect(getAgentColorVar('agent-1')).toBe(getAgentColorVar('agent-1'))
    expect(getAgentColorVar('agent-1')).toMatch(/^var\(--agent-c[0-7]\)$/)
  })
})

describe('messages data helpers', () => {
  it('flattens newest-first pages into chronological order', () => {
    const msg = (id: string) => ({
      id,
      sender_type: 'user' as const,
      agent_id: null,
      content: id,
      created_at: '2026-01-01T00:00:00Z',
    })
    const pages: ChatMessagePage[] = [
      { items: [msg('5'), msg('6')], next_cursor: '5' },
      { items: [msg('3'), msg('4')], next_cursor: '3' },
      { items: [msg('1'), msg('2')], next_cursor: null },
    ]
    const flat = flattenMessagePages({
      pages,
      pageParams: [undefined, '5', '3'],
    })
    expect(flat.map((m) => m.id)).toEqual(['1', '2', '3', '4', '5', '6'])
    expect(flattenMessagePages(undefined)).toEqual([])
  })

  it('tracks unread counts only for inactive groups', () => {
    const store = useAppStore.getState()
    store.setActiveGroupId('g1')
    store.incrementUnread('g1')
    expect(useAppStore.getState().unreadCounts.g1).toBeUndefined()
    store.incrementUnread('g2')
    expect(useAppStore.getState().unreadCounts.g2).toBe(1)
    store.setActiveGroupId('g2')
    expect(useAppStore.getState().unreadCounts.g2).toBeUndefined()
    store.setActiveGroupId(null)
  })
})
