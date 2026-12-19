/**
 * TanStack Query hooks for fetching and mutating providers, agents, groups
 * (including enriched details/last message for the sidebar), and chat messages.
 */
import {
  useInfiniteQuery,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query'
import { api } from './api'
import { useAppStore } from './store'
import type {
  AgentCreate,
  AgentUpdate,
  ChatMessage,
  ChatMessagePage,
  GroupCreate,
  GroupRead,
  GroupUpdate,
  ProviderCreate,
  ProviderUpdate,
} from './types'

export const MESSAGE_PAGE_SIZE = 50

export const queryKeys = {
  providers: ['providers'] as const,
  defaultModels: (providerKey?: string) => ['providers', 'models', providerKey || 'all'] as const,
  agents: ['agents'] as const,
  groups: ['groups'] as const,
  group: (id: string) => ['groups', 'detail', id] as const,
  messages: (id: string) => ['messages', id] as const,
  lastMessage: (id: string) => ['messages', id, 'latest'] as const,
}

function getErrMessage(err: unknown, fallback: string) {
  return err instanceof Error ? err.message : fallback
}

// ========================================
// Providers
// ========================================
export function useProviders() {
  return useQuery({
    queryKey: queryKeys.providers,
    queryFn: api.listProviders,
  })
}

export function useDefaultModels(providerKey?: string) {
  return useQuery({
    queryKey: queryKeys.defaultModels(providerKey),
    queryFn: () => api.listDefaultModels(providerKey),
    staleTime: 5 * 60 * 1000,
  })
}

export function useCreateProvider() {
  const qc = useQueryClient()
  const pushToast = useAppStore((s) => s.pushToast)
  return useMutation({
    mutationFn: (data: ProviderCreate) => api.createProvider(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.providers })
      pushToast('Provider added', 'success')
    },
    onError: (err) => pushToast(getErrMessage(err, 'Failed to add provider'), 'error'),
  })
}

export function useUpdateProvider() {
  const qc = useQueryClient()
  const pushToast = useAppStore((s) => s.pushToast)
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: ProviderUpdate }) =>
      api.updateProvider(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.providers })
      pushToast('Provider updated', 'success')
    },
    onError: (err) => pushToast(getErrMessage(err, 'Failed to update provider'), 'error'),
  })
}

export function useDeleteProvider() {
  const qc = useQueryClient()
  const pushToast = useAppStore((s) => s.pushToast)
  return useMutation({
    mutationFn: (id: string) => api.deleteProvider(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.providers })
      pushToast('Provider removed', 'info')
    },
    onError: (err) => pushToast(getErrMessage(err, 'Cannot delete provider'), 'error'),
  })
}

// ========================================
// Agents
// ========================================
export function useAgents() {
  return useQuery({
    queryKey: queryKeys.agents,
    queryFn: api.listAgents,
  })
}

export function useAgent(id: string | undefined) {
  return useQuery({
    queryKey: ['agents', 'detail', id],
    queryFn: () => api.getAgent(id!),
    enabled: Boolean(id),
  })
}

export function useCreateAgent() {
  const qc = useQueryClient()
  const pushToast = useAppStore((s) => s.pushToast)
  return useMutation({
    mutationFn: (data: AgentCreate) => api.createAgent(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.agents })
      pushToast('Agent created', 'success')
    },
    onError: (err) => pushToast(getErrMessage(err, 'Failed to create agent'), 'error'),
  })
}

export function useUpdateAgent() {
  const qc = useQueryClient()
  const pushToast = useAppStore((s) => s.pushToast)
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: AgentUpdate }) =>
      api.updateAgent(id, data),
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.agents })
      qc.invalidateQueries({ queryKey: ['agents', 'detail', vars.id] })
      qc.invalidateQueries({ queryKey: queryKeys.groups })
      pushToast('Agent updated', 'success')
    },
    onError: (err) => pushToast(getErrMessage(err, 'Failed to update agent'), 'error'),
  })
}

export function useDeleteAgent() {
  const qc = useQueryClient()
  const pushToast = useAppStore((s) => s.pushToast)
  return useMutation({
    mutationFn: (id: string) => api.deleteAgent(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.agents })
      qc.invalidateQueries({ queryKey: queryKeys.groups })
      pushToast('Agent deleted', 'info')
    },
    onError: (err) => pushToast(getErrMessage(err, 'Failed to delete agent'), 'error'),
  })
}

// ========================================
// Groups (includes 1-on-1 direct agent chats)
// ========================================
export function useGroups() {
  return useQuery({
    queryKey: queryKeys.groups,
    queryFn: api.listGroups,
  })
}

export function useGroup(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.group(id || ''),
    queryFn: () => api.getGroup(id!),
    enabled: Boolean(id),
  })
}

export function useGroupsWithDetails() {
  const groupsQuery = useGroups()
  const list = groupsQuery.data ?? []

  const detailQueries = useQueries({
    queries: list.map((g) => ({
      queryKey: queryKeys.group(g.id),
      queryFn: () => api.getGroup(g.id),
      staleTime: 30_000,
    })),
  })

  const messageQueries = useQueries({
    queries: list.map((g) => ({
      // Only fetch the newest message per chat for the sidebar preview
      queryKey: queryKeys.lastMessage(g.id),
      queryFn: () => api.listMessages(g.id, { limit: 1 }),
      staleTime: 30_000,
    })),
  })

  const detailsMap = new Map<string, GroupRead>()
  detailQueries.forEach((q, idx) => {
    const id = list[idx]?.id
    if (id && q.data) detailsMap.set(id, q.data)
  })

  const lastMessageMap = new Map<string, { content: string; created_at: string; sender_type: 'user' | 'agent'; agent_id: string | null }>()
  messageQueries.forEach((q, idx) => {
    const id = list[idx]?.id
    const last = q.data?.items.at(-1)
    if (id && last) {
      lastMessageMap.set(id, {
        content: last.content,
        created_at: last.created_at,
        sender_type: last.sender_type,
        agent_id: last.agent_id,
      })
    }
  })

  return {
    groups: list,
    detailsMap,
    lastMessageMap,
    isLoading: groupsQuery.isLoading,
    isError: groupsQuery.isError,
    error: groupsQuery.error,
    refetch: groupsQuery.refetch,
  }
}

export function useCreateGroup() {
  const qc = useQueryClient()
  const pushToast = useAppStore((s) => s.pushToast)
  return useMutation({
    mutationFn: (data: GroupCreate) => api.createGroup(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.groups })
    },
    onError: (err) => pushToast(getErrMessage(err, 'Failed to create chat'), 'error'),
  })
}

export function useUpdateGroup() {
  const qc = useQueryClient()
  const pushToast = useAppStore((s) => s.pushToast)
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: GroupUpdate }) =>
      api.updateGroup(id, data),
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.groups })
      qc.invalidateQueries({ queryKey: queryKeys.group(vars.id) })
      pushToast('Chat updated', 'success')
    },
    onError: (err) => pushToast(getErrMessage(err, 'Failed to update chat'), 'error'),
  })
}

export function useDeleteGroup() {
  const qc = useQueryClient()
  const pushToast = useAppStore((s) => s.pushToast)
  return useMutation({
    mutationFn: (id: string) => api.deleteGroup(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.groups })
      pushToast('Chat deleted', 'info')
    },
    onError: (err) => pushToast(getErrMessage(err, 'Failed to delete chat'), 'error'),
  })
}

export function useAddGroupAgents() {
  const qc = useQueryClient()
  const pushToast = useAppStore((s) => s.pushToast)
  return useMutation({
    mutationFn: ({ groupId, agentIds }: { groupId: string; agentIds: string[] }) =>
      api.addGroupAgents(groupId, agentIds),
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.groups })
      qc.invalidateQueries({ queryKey: queryKeys.group(vars.groupId) })
      pushToast('Agent added to group', 'success')
    },
    onError: (err) => pushToast(getErrMessage(err, 'Failed to add agent'), 'error'),
  })
}

export function useRemoveGroupAgent() {
  const qc = useQueryClient()
  const pushToast = useAppStore((s) => s.pushToast)
  return useMutation({
    mutationFn: ({ groupId, agentId }: { groupId: string; agentId: string }) =>
      api.removeGroupAgent(groupId, agentId),
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.groups })
      qc.invalidateQueries({ queryKey: queryKeys.group(vars.groupId) })
      pushToast('Agent removed from group', 'info')
    },
    onError: (err) => pushToast(getErrMessage(err, 'Failed to remove agent'), 'error'),
  })
}

// ========================================
// Messages
// ========================================
export function useMessages(groupId: string | undefined) {
  return useInfiniteQuery({
    queryKey: queryKeys.messages(groupId || ''),
    queryFn: ({ pageParam }) =>
      api.listMessages(groupId!, { limit: MESSAGE_PAGE_SIZE, before: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.next_cursor ?? undefined,
    enabled: Boolean(groupId),
  })
}

/** Flatten infinite-query pages (newest page first) into chronological messages. */
export function flattenMessagePages(
  data: InfiniteData<ChatMessagePage, string | undefined> | undefined
): ChatMessage[] {
  if (!data) return []
  return [...data.pages].reverse().flatMap((page) => page.items)
}
