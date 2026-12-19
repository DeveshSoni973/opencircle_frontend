/**
 * Shared constants (provider metadata, model presets, prompt templates, emojis)
 * and formatting helpers for timestamps, date separators, avatars, and colors.
 */
import type { ProviderKey } from './types'

export const PROVIDER_META: Record<
  ProviderKey,
  { label: string; badge: string; placeholderUrl?: string }
> = {
  openai: { label: 'OpenAI', badge: 'OA' },
  anthropic: { label: 'Anthropic', badge: 'AN' },
  google: { label: 'Google Gemini', badge: 'GG' },
  groq: { label: 'Groq', badge: 'GQ' },
  openrouter: {
    label: 'OpenRouter',
    badge: 'OR',
    placeholderUrl: 'https://openrouter.ai/api/v1',
  },
  nvidia: {
    label: 'NVIDIA NIM',
    badge: 'NV',
    placeholderUrl: 'https://integrate.api.nvidia.com/v1',
  },
}

export const PROVIDER_KEYS = Object.keys(PROVIDER_META) as ProviderKey[]

export const PROMPT_TEMPLATES = [
  { id: 'default', label: 'Default', desc: 'Balanced, natural group conversation' },
  { id: 'debate', label: 'Debate', desc: 'Agents challenge ideas and take stances' },
  { id: 'creative', label: 'Creative', desc: 'Brainstorming and playful exploration' },
  { id: 'technical', label: 'Technical', desc: 'Rigorous engineering & code review' },
] as const

export const EMOJI_PRESETS = [
  '🤖', '🦊', '🧠', '⚡', '🔥', '🎯', '🚀', '🦉', '🎨', '🔬', '💡', '🐈', '🐉', '🌟', '🛠️', '✨',
]

export function getAgentColorVar(id: string): string {
  let hash = 0
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0
  }
  const idx = Math.abs(hash) % 8
  return `var(--agent-c${idx})`
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

export function formatTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

export function formatSidebarTime(iso?: string): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const now = new Date()
  const isToday = date.toDateString() === now.toDateString()
  if (isToday) return formatTime(iso)

  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday'

  const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))
  if (diffDays < 7) {
    return date.toLocaleDateString([], { weekday: 'short' })
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

export function formatDateLabel(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const now = new Date()
  if (date.toDateString() === now.toDateString()) return 'Today'

  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday'

  return date.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  })
}

export function isSameDay(a: string, b: string): boolean {
  const da = new Date(a)
  const db = new Date(b)
  return da.toDateString() === db.toDateString()
}

export function stripMarkdownPreview(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, '[code]')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[*_~#>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function formatThinkingLabel(agents: { name: string }[]): string {
  if (agents.length === 0) return 'Thinking…'
  if (agents.length === 1) return `${agents[0].name} is thinking…`
  if (agents.length === 2) return `${agents[0].name} and ${agents[1].name} are thinking…`
  if (agents.length === 3) {
    return `${agents[0].name}, ${agents[1].name}, and ${agents[2].name} are thinking…`
  }
  const rest = agents.length - 2
  return `${agents[0].name}, ${agents[1].name}, and ${rest} others are thinking…`
}
