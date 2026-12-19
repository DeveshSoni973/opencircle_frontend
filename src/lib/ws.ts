/**
 * Singleton WebSocket manager for /realtime/ws with exponential backoff
 * reconnects, optimistic message sending (with REST fallback), and live
 * syncing into TanStack Query and the Zustand store.
 */
import type { InfiniteData, QueryClient } from '@tanstack/react-query'
import { api, WS_URL } from './api'
import { useAppStore } from './store'
import type { ChatMessage, ChatMessagePage, ServerWsEvent } from './types'

type MessagesData = InfiniteData<ChatMessagePage, string | undefined>

class RealtimeSocketManager {
  private ws: WebSocket | null = null
  private queryClient: QueryClient | null = null
  private reconnectAttempt = 0
  private reconnectTimer: number | null = null
  private shouldReconnect = false
  private hasConnectedOnce = false

  start(queryClient: QueryClient) {
    this.queryClient = queryClient
    this.shouldReconnect = true
    this.connect()
  }

  stop() {
    this.shouldReconnect = false
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
    useAppStore.getState().setConnectionStatus('disconnected')
  }

  private connect() {
    if (!this.shouldReconnect) return
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return
    }

    useAppStore.getState().setConnectionStatus('connecting')

    try {
      const ws = new WebSocket(WS_URL)
      this.ws = ws

      ws.onopen = () => {
        if (this.ws !== ws) return
        const isReconnect = this.hasConnectedOnce
        this.hasConnectedOnce = true
        this.reconnectAttempt = 0
        useAppStore.getState().setConnectionStatus('connected')

        if (isReconnect && this.queryClient) {
          // Resync message history & lists after reconnecting
          this.queryClient.invalidateQueries({ queryKey: ['messages'] })
          this.queryClient.invalidateQueries({ queryKey: ['groups'] })
        }
      }

      ws.onmessage = (evt) => {
        try {
          const event = JSON.parse(evt.data) as ServerWsEvent
          this.handleEvent(event)
        } catch {
          // ignore malformed frames
        }
      }

      ws.onclose = () => {
        if (this.ws !== ws) return
        this.ws = null
        useAppStore.getState().setConnectionStatus('disconnected')
        this.scheduleReconnect()
      }

      ws.onerror = () => {
        // onclose will handle reconnection
        ws.close()
      }
    } catch {
      useAppStore.getState().setConnectionStatus('disconnected')
      this.scheduleReconnect()
    }
  }

  private scheduleReconnect() {
    if (!this.shouldReconnect) return
    if (this.reconnectTimer !== null) return
    const delay = Math.min(1000 * 2 ** this.reconnectAttempt, 15000)
    this.reconnectAttempt += 1
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null
      this.connect()
    }, delay)
  }

  private handleEvent(event: ServerWsEvent) {
    const store = useAppStore.getState()
    const qc = this.queryClient

    if (event.type === 'user_message') {
      if (qc) {
        this.upsertMessage(qc, event.group_id, event.message)
      }
      store.setGroupRunning(event.group_id, true)
      return
    }

    if (event.type === 'agent_message') {
      if (qc) {
        this.upsertMessage(qc, event.group_id, event.message)
      }
      store.incrementUnread(event.group_id)
      return
    }

    if (event.type === 'run_done') {
      store.setGroupRunning(event.group_id, false)
      return
    }

    if (event.type === 'error') {
      if (event.group_id) {
        store.setGroupRunning(event.group_id, false)
      }
      store.pushToast(event.message || 'Something went wrong', 'error')
    }
  }

  private upsertMessage(qc: QueryClient, groupId: string, incoming: ChatMessage) {
    this.updateMessages(qc, groupId, (old) => {
      // Remove any matching optimistic pending message from the same user send
      const filtered = old.filter((m) => {
        if (m.id === incoming.id) return false
        if (
          m.pending &&
          incoming.sender_type === 'user' &&
          m.sender_type === 'user' &&
          m.content === incoming.content
        ) {
          return false
        }
        return true
      })
      return [...filtered, incoming]
    })
    this.setLatestMessage(qc, groupId, incoming)
  }

  /** Update the newest page of a group's infinite message cache. */
  private updateMessages(
    qc: QueryClient,
    groupId: string,
    update: (items: ChatMessage[]) => ChatMessage[]
  ) {
    qc.setQueryData<MessagesData>(['messages', groupId], (old) => {
      if (!old || old.pages.length === 0) return old
      const [newest, ...older] = old.pages
      return { ...old, pages: [{ ...newest, items: update(newest.items) }, ...older] }
    })
  }

  /** Keep the sidebar's last-message preview cache in sync with live updates. */
  private setLatestMessage(qc: QueryClient, groupId: string, message: ChatMessage) {
    qc.setQueryData<ChatMessagePage>(['messages', groupId, 'latest'], (old) => {
      if (!old) return old
      return { ...old, items: [message] }
    })
  }

  async sendMessage(groupId: string, content: string) {
    const trimmed = content.trim()
    if (!trimmed) return

    const store = useAppStore.getState()
    const qc = this.queryClient

    // Optimistic message + immediate iMessage thinking bubble
    const tempId = `pending-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    if (qc) {
      const optimistic: ChatMessage = {
        id: tempId,
        sender_type: 'user',
        agent_id: null,
        content: trimmed,
        created_at: new Date().toISOString(),
        pending: true,
      }
      this.updateMessages(qc, groupId, (old) => [...old, optimistic])
      this.setLatestMessage(qc, groupId, optimistic)
    }
    store.setGroupRunning(groupId, true)

    // Prefer open WebSocket, fall back cleanly to REST POST
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({ type: 'send', group_id: groupId, content: trimmed })
      )
      return
    }

    try {
      const saved = await api.sendMessageRest(groupId, trimmed)
      if (qc) {
        this.updateMessages(qc, groupId, (old) => {
          const withoutTemp = old.filter((m) => m.id !== tempId && m.id !== saved.id)
          return [...withoutTemp, saved]
        })
        this.setLatestMessage(qc, groupId, saved)
      }
    } catch (err) {
      store.setGroupRunning(groupId, false)
      if (qc) {
        this.updateMessages(qc, groupId, (old) => old.filter((m) => m.id !== tempId))
        qc.invalidateQueries({ queryKey: ['messages', groupId, 'latest'] })
      }
      const message =
        err instanceof Error ? err.message : 'Failed to send message'
      store.pushToast(message, 'error')
      throw err
    }
  }
}

export const realtimeSocket = new RealtimeSocketManager()
