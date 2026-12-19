/**
 * Settings screen with tabs to manage LLM API providers, create/edit AI agent
 * personas, and switch between light, dark, and system themes.
 */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Bot,
  KeyRound,
  MessageSquare,
  Monitor,
  Moon,
  Palette,
  Pencil,
  Plus,
  Sun,
  Trash2,
} from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { Modal } from '@/components/ui/Modal'
import {
  useAgents,
  useCreateAgent,
  useCreateGroup,
  useCreateProvider,
  useDefaultModels,
  useDeleteAgent,
  useDeleteProvider,
  useGroupsWithDetails,
  useProviders,
  useUpdateAgent,
} from '@/lib/queries'
import { useAppStore } from '@/lib/store'
import type { AgentList, ProviderKey, ThemeMode } from '@/lib/types'
import { EMOJI_PRESETS, PROVIDER_KEYS, PROVIDER_META } from '@/lib/utils'

type SettingsTab = 'providers' | 'agents' | 'appearance'

export default function SettingsPage() {
  const navigate = useNavigate()
  const [tab, setTab] = useState<SettingsTab>('providers')

  const { data: providers = [], isLoading: providersLoading } = useProviders()
  const { data: defaultModels = [] } = useDefaultModels()
  const { data: agents = [], isLoading: agentsLoading } = useAgents()
  const { detailsMap } = useGroupsWithDetails()

  const createProvider = useCreateProvider()
  const deleteProvider = useDeleteProvider()
  const createAgent = useCreateAgent()
  const updateAgent = useUpdateAgent()
  const deleteAgent = useDeleteAgent()
  const createGroup = useCreateGroup()

  const theme = useAppStore((s) => s.theme)
  const setTheme = useAppStore((s) => s.setTheme)

  // Provider form state
  const [provModalOpen, setProvModalOpen] = useState(false)
  const [provName, setProvName] = useState('')
  const [provKey, setProvKey] = useState<ProviderKey>('openai')
  const [provApiKey, setProvApiKey] = useState('')
  const [provBaseUrl, setProvBaseUrl] = useState('')

  // Agent form state
  const [agentModalOpen, setAgentModalOpen] = useState(false)
  const [editingAgent, setEditingAgent] = useState<AgentList | null>(null)
  const [agentName, setAgentName] = useState('')
  const [agentAvatar, setAgentAvatar] = useState('🤖')
  const [agentProviderId, setAgentProviderId] = useState('')
  const [agentModel, setAgentModel] = useState('')
  const [agentTemp, setAgentTemp] = useState(0.7)
  const [agentMaxTokens, setAgentMaxTokens] = useState(1024)
  const [agentMaxRounds, setAgentMaxRounds] = useState(5)

  const providerMap = new Map(providers.map((p) => [p.id, p]))
  const selectedProvider = providerMap.get(agentProviderId)
  const modelSuggestions = selectedProvider
    ? defaultModels
        .filter((m) => m.provider_key === selectedProvider.provider_key)
        .map((m) => m.model_id)
    : []

  const openCreateProvider = () => {
    setProvName('')
    setProvKey('openai')
    setProvApiKey('')
    setProvBaseUrl('')
    setProvModalOpen(true)
  }

  const handleSaveProvider = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!provName.trim() || !provApiKey.trim()) return
    await createProvider.mutateAsync({
      name: provName.trim(),
      provider_key: provKey,
      api_key: provApiKey.trim(),
      base_url: provBaseUrl.trim() || null,
    })
    setProvModalOpen(false)
  }

  const openCreateAgent = () => {
    const defaultProv = providers[0]
    const firstModel = defaultProv
      ? defaultModels.find((m) => m.provider_key === defaultProv.provider_key)?.model_id || ''
      : ''
    setEditingAgent(null)
    setAgentName('')
    setAgentAvatar('🤖')
    setAgentProviderId(defaultProv?.id || '')
    setAgentModel(firstModel)
    setAgentTemp(0.7)
    setAgentMaxTokens(1024)
    setAgentMaxRounds(5)
    setAgentModalOpen(true)
  }

  const openEditAgent = (agent: AgentList) => {
    setEditingAgent(agent)
    setAgentName(agent.name)
    setAgentAvatar(agent.avatar || '🤖')
    setAgentProviderId(agent.provider_id)
    setAgentModel(agent.model)
    setAgentTemp(0.7)
    setAgentMaxTokens(1024)
    setAgentMaxRounds(5)
    setAgentModalOpen(true)
  }

  const handleSaveAgent = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!agentName.trim() || !agentProviderId || !agentModel.trim()) return
    if (editingAgent) {
      await updateAgent.mutateAsync({
        id: editingAgent.id,
        data: {
          name: agentName.trim(),
          avatar: agentAvatar.trim() || null,
          provider_id: agentProviderId,
          model: agentModel.trim(),
          temperature: agentTemp,
          max_tokens: agentMaxTokens,
          max_rounds: agentMaxRounds,
        },
      })
    } else {
      await createAgent.mutateAsync({
        name: agentName.trim(),
        avatar: agentAvatar.trim() || null,
        provider_id: agentProviderId,
        model: agentModel.trim(),
        temperature: agentTemp,
        max_tokens: agentMaxTokens,
        max_rounds: agentMaxRounds,
      })
    }
    setAgentModalOpen(false)
  }

  const startDirectChat = async (agent: AgentList) => {
    for (const group of detailsMap.values()) {
      if (group.agents.length === 1 && group.agents[0].id === agent.id) {
        navigate(`/chat/${group.id}`)
        return
      }
    }
    const created = await createGroup.mutateAsync({
      name: agent.name,
      description: null,
      system_prompt: 'default',
      agent_ids: [agent.id],
    })
    navigate(`/chat/${created.id}`)
  }

  return (
    <div className="h-screen flex flex-col bg-bg-app">
      {/* Header */}
      <header className="h-[60px] px-4 sm:px-6 flex items-center gap-3 bg-bg-sidebar border-b border-border shrink-0">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 -ml-2 rounded-full text-sm font-medium text-text-secondary hover:text-text-primary hover:bg-bg-hover transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Chats
        </button>
        <div className="h-5 w-px bg-border" />
        <h1 className="text-base font-semibold text-text-primary">Settings</h1>
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6">
          {/* Tabs */}
          <div className="inline-flex self-start p-1 rounded-2xl bg-bg-input border border-border-subtle">
            {(
              [
                { id: 'providers', label: 'Providers', icon: KeyRound, count: providers.length },
                { id: 'agents', label: 'Agents', icon: Bot, count: agents.length },
                { id: 'appearance', label: 'Appearance', icon: Palette },
              ] as const
            ).map(({ id, label, icon: Icon, ...rest }) => {
              const count = 'count' in rest ? rest.count : undefined
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                    tab === id
                      ? 'bg-bg-surface text-text-primary shadow-xs'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${tab === id ? 'text-accent' : ''}`} />
                  <span>{label}</span>
                  {typeof count === 'number' && (
                    <span
                      className={`text-[11px] px-1.5 py-0.5 rounded-full ${
                        tab === id
                          ? 'bg-accent-soft text-accent-soft-text'
                          : 'bg-bg-secondary text-text-muted'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {/* Providers Tab */}
          {tab === 'providers' && (
            <section className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-text-primary">API Providers</h2>
                  <p className="text-xs text-text-muted mt-0.5">
                    Keys are stored locally and encrypted in your SQLite database.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openCreateProvider}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-accent hover:bg-accent-hover text-accent-foreground text-sm font-medium shadow-xs transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  Add Provider
                </button>
              </div>

              {providersLoading ? (
                <div className="py-10 text-center text-sm text-text-muted">Loading…</div>
              ) : providers.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border bg-bg-surface p-10 text-center">
                  <div className="mx-auto mb-3 h-12 w-12 rounded-2xl bg-accent-soft text-accent flex items-center justify-center">
                    <KeyRound className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-semibold text-text-primary">
                    No providers configured
                  </p>
                  <p className="mt-1 text-xs text-text-muted max-w-sm mx-auto">
                    Connect OpenAI, Anthropic, Google Gemini, Groq, OpenRouter, or NVIDIA NIM to power your agents.
                  </p>
                  <button
                    type="button"
                    onClick={openCreateProvider}
                    className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-accent hover:bg-accent-hover text-accent-foreground text-sm font-medium transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                    Add Your First Provider
                  </button>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3">
                  {providers.map((prov) => {
                    const meta = PROVIDER_META[prov.provider_key]
                    return (
                      <div
                        key={prov.id}
                        className="flex items-center gap-3 p-4 rounded-2xl bg-bg-surface border border-border-subtle"
                      >
                        <div className="h-11 w-11 rounded-xl bg-accent-soft text-accent-soft-text font-bold text-sm flex items-center justify-center shrink-0">
                          {meta.badge}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold text-text-primary truncate">
                            {prov.name}
                          </div>
                          <div className="text-xs text-text-muted truncate">
                            {meta.label}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteProvider.mutate(prov.id)}
                          title="Delete provider"
                          aria-label={`Delete ${prov.name}`}
                          className="p-2 rounded-full text-text-muted hover:text-red-500 hover:bg-red-500/10 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>
          )}

          {/* Agents Tab */}
          {tab === 'agents' && (
            <section className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-text-primary">Agents</h2>
                  <p className="text-xs text-text-muted mt-0.5">
                    Each agent is a chat contact powered by a model from your providers.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={providers.length === 0}
                  onClick={openCreateAgent}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-accent hover:bg-accent-hover disabled:opacity-50 text-accent-foreground text-sm font-medium shadow-xs transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  New Agent
                </button>
              </div>

              {providers.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border bg-bg-surface p-8 text-center">
                  <p className="text-sm font-medium text-text-primary">
                    Add a provider first
                  </p>
                  <p className="mt-1 text-xs text-text-muted">
                    Agents need at least one API provider before you can create them.
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab('providers')}
                    className="mt-3 px-4 py-1.5 rounded-full bg-accent text-accent-foreground text-xs font-medium"
                  >
                    Go to Providers
                  </button>
                </div>
              ) : agentsLoading ? (
                <div className="py-10 text-center text-sm text-text-muted">Loading…</div>
              ) : agents.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border bg-bg-surface p-10 text-center">
                  <div className="mx-auto mb-3 h-12 w-12 rounded-2xl bg-accent-soft text-accent flex items-center justify-center">
                    <Bot className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-semibold text-text-primary">No agents yet</p>
                  <p className="mt-1 text-xs text-text-muted">
                    Create your first agent contact to start messaging.
                  </p>
                  <button
                    type="button"
                    onClick={openCreateAgent}
                    className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-accent hover:bg-accent-hover text-accent-foreground text-sm font-medium transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                    Create Agent
                  </button>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3">
                  {agents.map((agent) => {
                    const prov = providerMap.get(agent.provider_id)
                    return (
                      <div
                        key={agent.id}
                        className="flex items-center gap-3 p-4 rounded-2xl bg-bg-surface border border-border-subtle"
                      >
                        <Avatar
                          name={agent.name}
                          avatar={agent.avatar}
                          id={agent.id}
                          size="lg"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold text-text-primary truncate">
                            {agent.name}
                          </div>
                          <div className="text-xs text-text-muted truncate">
                            {agent.model}
                          </div>
                          {prov && (
                            <span className="mt-1 inline-block text-[10px] font-medium px-2 py-0.5 rounded-full bg-bg-input text-text-secondary">
                              {PROVIDER_META[prov.provider_key].label}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void startDirectChat(agent)}
                            title="Open chat"
                            className="p-2 rounded-full text-accent hover:bg-accent-soft transition-colors"
                          >
                            <MessageSquare className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditAgent(agent)}
                            title="Edit agent"
                            className="p-2 rounded-full text-text-muted hover:text-text-primary hover:bg-bg-hover transition-colors"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteAgent.mutate(agent.id)}
                            title="Delete agent"
                            className="p-2 rounded-full text-text-muted hover:text-red-500 hover:bg-red-500/10 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>
          )}

          {/* Appearance Tab */}
          {tab === 'appearance' && (
            <section className="flex flex-col gap-4">
              <div>
                <h2 className="text-lg font-semibold text-text-primary">Appearance</h2>
                <p className="text-xs text-text-muted mt-0.5">
                  Choose your preferred OpenCircle orange theme.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-3 max-w-lg">
                {(
                  [
                    { id: 'light', label: 'Light', icon: Sun },
                    { id: 'dark', label: 'Dark', icon: Moon },
                    { id: 'system', label: 'System', icon: Monitor },
                  ] as { id: ThemeMode; label: string; icon: typeof Sun }[]
                ).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTheme(id)}
                    className={`flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all ${
                      theme === id
                        ? 'border-accent bg-accent-soft text-accent-soft-text'
                        : 'border-border-subtle bg-bg-surface text-text-secondary hover:bg-bg-hover'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="text-sm font-medium">{label}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Add Provider Modal */}
      <Modal
        open={provModalOpen}
        onClose={() => setProvModalOpen(false)}
        title="Add Provider"
        subtitle="Connect an LLM provider API key."
      >
        <form onSubmit={handleSaveProvider} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Provider
            </label>
            <select
              value={provKey}
              onChange={(e) => setProvKey(e.target.value as ProviderKey)}
              className="w-full rounded-xl bg-bg-input border border-border-subtle px-3.5 py-2.5 text-sm text-text-primary focus:outline-none focus:border-accent"
            >
              {PROVIDER_KEYS.map((key) => (
                <option key={key} value={key}>
                  {PROVIDER_META[key].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Display Name
            </label>
            <input
              type="text"
              required
              value={provName}
              onChange={(e) => setProvName(e.target.value)}
              placeholder={`My ${PROVIDER_META[provKey].label} Key`}
              className="w-full rounded-xl bg-bg-input border border-border-subtle px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              API Key
            </label>
            <input
              type="password"
              required
              value={provApiKey}
              onChange={(e) => setProvApiKey(e.target.value)}
              placeholder="sk-…"
              className="w-full rounded-xl bg-bg-input border border-border-subtle px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Base URL <span className="text-text-muted font-normal">(optional)</span>
            </label>
            <input
              type="url"
              value={provBaseUrl}
              onChange={(e) => setProvBaseUrl(e.target.value)}
              placeholder={PROVIDER_META[provKey].placeholderUrl || 'https://api.example.com/v1'}
              className="w-full rounded-xl bg-bg-input border border-border-subtle px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => setProvModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium text-text-secondary hover:bg-bg-hover"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createProvider.isPending}
              className="px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover disabled:opacity-50 text-accent-foreground text-sm font-medium"
            >
              {createProvider.isPending ? 'Saving…' : 'Save Provider'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Create/Edit Agent Modal */}
      <Modal
        open={agentModalOpen}
        onClose={() => setAgentModalOpen(false)}
        title={editingAgent ? 'Edit Agent' : 'New Agent'}
        subtitle="Configure your AI contact's name, avatar, and model."
      >
        <form onSubmit={handleSaveAgent} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Avatar Emoji
            </label>
            <div className="flex flex-wrap gap-1.5">
              {EMOJI_PRESETS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setAgentAvatar(emoji)}
                  className={`h-9 w-9 rounded-xl text-lg flex items-center justify-center border transition-all ${
                    agentAvatar === emoji
                      ? 'border-accent bg-accent-soft scale-105'
                      : 'border-border-subtle bg-bg-input hover:bg-bg-hover'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Agent Name
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={agentName}
              onChange={(e) => setAgentName(e.target.value)}
              placeholder="e.g. Claude, Architect, Critic"
              className="w-full rounded-xl bg-bg-input border border-border-subtle px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Provider
            </label>
            <select
              required
              value={agentProviderId}
              onChange={(e) => {
                const nextId = e.target.value
                setAgentProviderId(nextId)
                const prov = providerMap.get(nextId)
                if (prov && !editingAgent) {
                  setAgentModel(
                    defaultModels.find((m) => m.provider_key === prov.provider_key)?.model_id || ''
                  )
                }
              }}
              className="w-full rounded-xl bg-bg-input border border-border-subtle px-3.5 py-2.5 text-sm text-text-primary focus:outline-none focus:border-accent"
            >
              {providers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({PROVIDER_META[p.provider_key].label})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Model ID
            </label>
            <input
              type="text"
              required
              value={agentModel}
              onChange={(e) => setAgentModel(e.target.value)}
              placeholder="e.g. gpt-4o"
              className="w-full rounded-xl bg-bg-input border border-border-subtle px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
            />
            {modelSuggestions.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {modelSuggestions.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setAgentModel(m)}
                    className={`px-2 py-0.5 rounded-full text-[11px] border transition-colors ${
                      agentModel === m
                        ? 'border-accent bg-accent-soft text-accent-soft-text font-medium'
                        : 'border-border-subtle bg-bg-input text-text-muted hover:text-text-primary'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">
                Temp ({agentTemp.toFixed(1)})
              </label>
              <input
                type="range"
                min={0}
                max={2}
                step={0.1}
                value={agentTemp}
                onChange={(e) => setAgentTemp(Number(e.target.value))}
                className="w-full accent-orange-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">
                Max Tokens
              </label>
              <input
                type="number"
                min={64}
                max={32768}
                value={agentMaxTokens}
                onChange={(e) => setAgentMaxTokens(Number(e.target.value) || 1024)}
                className="w-full rounded-lg bg-bg-input border border-border-subtle px-2.5 py-1.5 text-xs text-text-primary focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">
                Max Rounds
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={agentMaxRounds}
                onChange={(e) => setAgentMaxRounds(Number(e.target.value) || 5)}
                className="w-full rounded-lg bg-bg-input border border-border-subtle px-2.5 py-1.5 text-xs text-text-primary focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => setAgentModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium text-text-secondary hover:bg-bg-hover"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createAgent.isPending || updateAgent.isPending}
              className="px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover disabled:opacity-50 text-accent-foreground text-sm font-medium"
            >
              {editingAgent ? 'Save Agent' : 'Create Agent'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
