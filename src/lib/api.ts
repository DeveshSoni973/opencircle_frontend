/**
 * Typed REST API client wrapping fetch for all backend endpoints
 * (providers, agents, groups, and chat messages) with structured error handling.
 */
import type {
  AgentCreate,
  AgentList,
  AgentRead,
  AgentUpdate,
  ChatMessage,
  ChatMessagePage,
  GroupCreate,
  GroupList,
  GroupRead,
  GroupUpdate,
  ProviderCreate,
  ProviderList,
  ProviderModel,
  ProviderRead,
  ProviderUpdate,
} from './types'

export const API_URL = (
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
).replace(/\/$/, '')

export const WS_URL =
  API_URL.replace(/^http/, 'ws') + '/realtime/ws'

export class ApiError extends Error {
  status: number
  code?: string

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  })

  if (!res.ok) {
    let message = `Request failed (${res.status})`
    let code: string | undefined
    try {
      const data = await res.json()
      if (typeof data?.message === 'string') message = data.message
      else if (typeof data?.detail === 'string') message = data.detail
      if (typeof data?.code === 'string') code = data.code
    } catch {
      // ignore non-json error body
    }
    throw new ApiError(message, res.status, code)
  }

  if (res.status === 204) {
    return undefined as T
  }

  return res.json() as Promise<T>
}

export const api = {
  // Providers
  listProviders: () => request<ProviderList[]>('/providers'),
  getProvider: (id: string) => request<ProviderRead>(`/providers/${id}`),
  createProvider: (data: ProviderCreate) =>
    request<ProviderRead>('/providers', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateProvider: (id: string, data: ProviderUpdate) =>
    request<ProviderRead>(`/providers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteProvider: (id: string) =>
    request<void>(`/providers/${id}`, { method: 'DELETE' }),
  listDefaultModels: (providerKey?: string) =>
    request<ProviderModel[]>(
      `/providers/models${providerKey ? `?provider_key=${encodeURIComponent(providerKey)}` : ''}`
    ),

  // Agents
  listAgents: () => request<AgentList[]>('/agents'),
  getAgent: (id: string) => request<AgentRead>(`/agents/${id}`),
  createAgent: (data: AgentCreate) =>
    request<AgentRead>('/agents', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateAgent: (id: string, data: AgentUpdate) =>
    request<AgentRead>(`/agents/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteAgent: (id: string) =>
    request<void>(`/agents/${id}`, { method: 'DELETE' }),

  // Groups
  listGroups: () => request<GroupList[]>('/groups'),
  getGroup: (id: string) => request<GroupRead>(`/groups/${id}`),
  createGroup: (data: GroupCreate) =>
    request<GroupList>('/groups', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateGroup: (id: string, data: GroupUpdate) =>
    request<GroupList>(`/groups/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteGroup: (id: string) =>
    request<void>(`/groups/${id}`, { method: 'DELETE' }),
  addGroupAgents: (groupId: string, agent_ids: string[]) =>
    request<void>(`/groups/${groupId}/agents`, {
      method: 'POST',
      body: JSON.stringify({ agent_ids }),
    }),
  removeGroupAgent: (groupId: string, agentId: string) =>
    request<void>(`/groups/${groupId}/agents/${agentId}`, {
      method: 'DELETE',
    }),

  // Chat
  listMessages: (groupId: string, opts?: { limit?: number; before?: string }) => {
    const params = new URLSearchParams()
    if (opts?.limit !== undefined) params.set('limit', String(opts.limit))
    if (opts?.before) params.set('before', opts.before)
    const qs = params.toString()
    return request<ChatMessagePage>(`/chat/${groupId}${qs ? `?${qs}` : ''}`)
  },
  sendMessageRest: (groupId: string, content: string) =>
    request<ChatMessage>(`/chat/${groupId}`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),
}
