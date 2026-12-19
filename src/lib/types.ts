/**
 * Shared TypeScript interfaces and enums mirroring the backend FastAPI
 * schemas for providers, agents, groups, messages, and WebSocket events.
 */
export type ProviderKey =
  | 'openai'
  | 'anthropic'
  | 'groq'
  | 'google'
  | 'nvidia'
  | 'openrouter'

export interface ProviderCreate {
  name: string
  provider_key: ProviderKey
  api_key: string
  base_url?: string | null
}

export interface ProviderUpdate {
  name?: string
  api_key?: string
  base_url?: string | null
}

export interface ProviderRead {
  id: string
  name: string
  provider_key: ProviderKey
  base_url: string | null
  created_at: string
}

export interface ProviderList {
  id: string
  name: string
  provider_key: ProviderKey
  created_at: string
}

export interface ProviderModel {
  id: string
  provider_key: ProviderKey
  model_id: string
  label: string | null
}

export interface AgentCreate {
  name: string
  avatar?: string | null
  provider_id: string
  model: string
  temperature?: number
  max_tokens?: number
  max_rounds?: number
}

export interface AgentUpdate {
  name?: string
  avatar?: string | null
  provider_id?: string
  model?: string
  temperature?: number
  max_tokens?: number
  max_rounds?: number
}

export interface AgentRead {
  id: string
  name: string
  avatar: string | null
  provider_id: string
  model: string
  temperature: number
  max_tokens: number
  max_rounds: number
  created_at: string
}

export interface AgentList {
  id: string
  name: string
  avatar: string | null
  provider_id: string
  model: string
}

export interface GroupAgent {
  id: string
  name: string
  avatar: string | null
}

export interface GroupCreate {
  name: string
  description?: string | null
  system_prompt?: string | null
  agent_ids: string[]
}

export interface GroupUpdate {
  name?: string
  description?: string | null
  system_prompt?: string | null
}

export interface GroupRead {
  id: string
  name: string
  description: string | null
  system_prompt: string | null
  created_at: string
  agents: GroupAgent[]
}

export interface GroupList {
  id: string
  name: string
  description: string | null
}

export type SenderType = 'user' | 'agent'

export interface ChatMessage {
  id: string
  sender_type: SenderType
  agent_id: string | null
  content: string
  created_at: string
  /** Client-only flag for optimistic pending messages */
  pending?: boolean
}

export interface ChatMessagePage {
  /** Messages in chronological order (oldest first) */
  items: ChatMessage[]
  /** Cursor for the next older page, if any */
  next_cursor: string | null
}

export type ServerWsEvent =
  | { type: 'user_message'; group_id: string; message: ChatMessage }
  | { type: 'agent_message'; group_id: string; message: ChatMessage }
  | { type: 'run_done'; group_id: string }
  | { type: 'error'; group_id?: string; code?: string; message: string }

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected'
export type ThemeMode = 'system' | 'light' | 'dark'
