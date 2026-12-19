/**
 * Zustand store for client-only realtime and UI state: WebSocket connection
 * status, active thinking/running groups, unread counts, theme mode, and toasts.
 */
import { create } from 'zustand'
import type { ConnectionStatus, ThemeMode } from './types'

export interface ToastItem {
  id: string
  message: string
  variant: 'info' | 'success' | 'error'
}

const THEME_STORAGE_KEY = 'opencircle_theme'

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved
  } catch {
    // ignore storage errors
  }
  return 'system'
}

export function applyTheme(mode: ThemeMode) {
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  const resolved = mode === 'system' ? (prefersDark ? 'dark' : 'light') : mode
  const root = document.documentElement
  root.setAttribute('data-theme', resolved)
  root.classList.toggle('dark', resolved === 'dark')
}

interface AppStore {
  connectionStatus: ConnectionStatus
  setConnectionStatus: (status: ConnectionStatus) => void

  /** Tracks which group IDs currently have an active agent run (shows iMessage typing bubble) */
  runningGroups: Record<string, boolean>
  setGroupRunning: (groupId: string, running: boolean) => void

  /** Unread message counts per group while user is viewing another chat */
  unreadCounts: Record<string, number>
  incrementUnread: (groupId: string) => void
  clearUnread: (groupId: string) => void

  /** Currently viewed group ID (for unread tracking) */
  activeGroupId: string | null
  setActiveGroupId: (groupId: string | null) => void

  /** Theme mode */
  theme: ThemeMode
  setTheme: (theme: ThemeMode) => void

  /** Toast notifications */
  toasts: ToastItem[]
  pushToast: (message: string, variant?: ToastItem['variant']) => void
  dismissToast: (id: string) => void
}

export const useAppStore = create<AppStore>((set, get) => ({
  connectionStatus: 'disconnected',
  setConnectionStatus: (status) => set({ connectionStatus: status }),

  runningGroups: {},
  setGroupRunning: (groupId, running) =>
    set((state) => {
      if (Boolean(state.runningGroups[groupId]) === running) return state
      const next = { ...state.runningGroups }
      if (running) next[groupId] = true
      else delete next[groupId]
      return { runningGroups: next }
    }),

  unreadCounts: {},
  incrementUnread: (groupId) =>
    set((state) => {
      if (state.activeGroupId === groupId) return state
      return {
        unreadCounts: {
          ...state.unreadCounts,
          [groupId]: (state.unreadCounts[groupId] || 0) + 1,
        },
      }
    }),
  clearUnread: (groupId) =>
    set((state) => {
      if (!state.unreadCounts[groupId]) return state
      const next = { ...state.unreadCounts }
      delete next[groupId]
      return { unreadCounts: next }
    }),

  activeGroupId: null,
  setActiveGroupId: (groupId) => {
    set({ activeGroupId: groupId })
    if (groupId) get().clearUnread(groupId)
  },

  theme: getInitialTheme(),
  setTheme: (theme) => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      // ignore
    }
    applyTheme(theme)
    set({ theme })
  },

  toasts: [],
  pushToast: (message, variant = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    set((state) => ({
      toasts: [...state.toasts.slice(-3), { id, message, variant }],
    }))
    window.setTimeout(() => {
      get().dismissToast(id)
    }, 3800)
  },
  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}))
