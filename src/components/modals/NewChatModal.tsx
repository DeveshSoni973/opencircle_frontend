/**
 * WhatsApp/iMessage-style "New chat" modal: shows a single contact list with
 * "New group" and "New agent" actions at the top, and drills into the group
 * creation form when "New group" is clicked.
 */
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Search,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Avatar } from '@/components/ui/Avatar'
import { useAgents, useCreateGroup, useProviders } from '@/lib/queries'
import type { GroupRead } from '@/lib/types'
import { PROMPT_TEMPLATES, PROVIDER_META } from '@/lib/utils'

interface NewChatModalProps {
  open: boolean
  onClose: () => void
  detailsMap: Map<string, GroupRead>
  initialStep?: 'menu' | 'group'
}

export function NewChatModal({
  open,
  onClose,
  detailsMap,
  initialStep = 'menu',
}: NewChatModalProps) {
  const navigate = useNavigate()
  const { data: agents = [] } = useAgents()
  const { data: providers = [] } = useProviders()
  const createGroup = useCreateGroup()

  const [step, setStep] = useState<'menu' | 'group'>(initialStep)
  const [search, setSearch] = useState('')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [template, setTemplate] = useState('default')
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const providerMap = useMemo(
    () => new Map(providers.map((p) => [p.id, p])),
    [providers]
  )

  const filteredAgents = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return agents
    return agents.filter(
      (a) =>
        a.name.toLowerCase().includes(q) || a.model.toLowerCase().includes(q)
    )
  }, [agents, search])

  const resetAndClose = () => {
    setStep(initialStep)
    setSearch('')
    setName('')
    setDescription('')
    setTemplate('default')
    setSelectedIds([])
    onClose()
  }

  const startDirectChat = async (agentId: string, agentName: string) => {
    // Reuse the existing 1-on-1 chat for this agent (one DM per agent contact)
    for (const group of detailsMap.values()) {
      if (group.agents.length === 1 && group.agents[0].id === agentId) {
        resetAndClose()
        navigate(`/chat/${group.id}`)
        return
      }
    }

    const created = await createGroup.mutateAsync({
      name: agentName,
      description: null,
      system_prompt: 'default',
      agent_ids: [agentId],
    })
    resetAndClose()
    navigate(`/chat/${created.id}`)
  }

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || selectedIds.length === 0) return

    const created = await createGroup.mutateAsync({
      name: name.trim(),
      description: description.trim() || null,
      system_prompt: template,
      agent_ids: selectedIds,
    })
    resetAndClose()
    navigate(`/chat/${created.id}`)
  }

  const toggleAgent = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const selectedAgents = agents.filter((a) => selectedIds.includes(a.id))

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      title={step === 'menu' ? 'New chat' : 'New group'}
      subtitle={
        step === 'menu'
          ? 'Message an agent or start a group.'
          : `${selectedIds.length} member${selectedIds.length === 1 ? '' : 's'} selected`
      }
      maxWidth="max-w-md"
    >
      {step === 'menu' ? (
        <div className="flex flex-col gap-2">
          {/* Search */}
          <div className="relative mb-1">
            <Search className="h-4 w-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              aria-label="Search agents"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search agents…"
              className="w-full rounded-xl bg-bg-input pl-9 pr-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
          </div>

          {/* WhatsApp-style top action rows */}
          <button
            type="button"
            onClick={() => {
              setSearch('')
              setStep('group')
            }}
            className="w-full flex items-center gap-3 px-2.5 py-2.5 rounded-xl hover:bg-bg-hover transition-colors text-left"
          >
            <div className="h-10 w-10 rounded-full bg-accent text-accent-foreground flex items-center justify-center shrink-0">
              <Users className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold text-text-primary">
                New group
              </div>
              <div className="text-xs text-text-muted">
                Add multiple agents to one chat
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-text-muted" />
          </button>

          <button
            type="button"
            onClick={() => {
              resetAndClose()
              navigate('/settings')
            }}
            className="w-full flex items-center gap-3 px-2.5 py-2.5 rounded-xl hover:bg-bg-hover transition-colors text-left"
          >
            <div className="h-10 w-10 rounded-full bg-accent-soft text-accent-soft-text flex items-center justify-center shrink-0">
              <UserPlus className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold text-text-primary">
                New agent
              </div>
              <div className="text-xs text-text-muted">
                Connect a model or provider in Settings
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-text-muted" />
          </button>

          {/* Agents contact list */}
          <div className="mt-2 pt-2 border-t border-border-subtle">
            <div className="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-text-muted">
              Agents ({filteredAgents.length})
            </div>

            {filteredAgents.length === 0 ? (
              <p className="px-2.5 py-6 text-center text-xs text-text-muted">
                {agents.length === 0
                  ? 'No agents yet — tap "New agent" above to add one.'
                  : 'No matching agents.'}
              </p>
            ) : (
              <div className="flex flex-col gap-0.5 max-h-72 overflow-y-auto">
                {filteredAgents.map((agent) => {
                  const prov = providerMap.get(agent.provider_id)
                  const provLabel = prov
                    ? PROVIDER_META[prov.provider_key].label
                    : 'Provider'
                  return (
                    <button
                      key={agent.id}
                      type="button"
                      disabled={createGroup.isPending}
                      onClick={() => void startDirectChat(agent.id, agent.name)}
                      className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-bg-hover transition-colors text-left"
                    >
                      <Avatar
                        name={agent.name}
                        avatar={agent.avatar}
                        id={agent.id}
                        size="md"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-text-primary truncate">
                          {agent.name}
                        </div>
                        <div className="text-xs text-text-muted truncate">
                          {agent.model} · {provLabel}
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        <form onSubmit={handleCreateGroup} className="flex flex-col gap-4">
          <button
            type="button"
            onClick={() => {
              setSearch('')
              setStep('menu')
            }}
            className="self-start inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary hover:text-accent transition-colors -mt-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to new chat
          </button>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Group name
            </label>
            <input
              type="text"
              aria-label="Group name"
              required
              autoFocus
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Groq Squad"
              className="w-full rounded-xl bg-bg-input border border-border-subtle px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/15"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Style
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {PROMPT_TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={template === t.id}
                  onClick={() => setTemplate(t.id)}
                  className={`px-3 py-2 rounded-xl border text-left transition-all ${
                    template === t.id
                      ? 'border-accent bg-accent-soft'
                      : 'border-border-subtle bg-bg-input/60 hover:bg-bg-hover'
                  }`}
                >
                  <div
                    className={`text-xs font-semibold ${
                      template === t.id ? 'text-accent-soft-text' : 'text-text-primary'
                    }`}
                  >
                    {t.label}
                  </div>
                  <div className="text-[11px] text-text-muted truncate">
                    {t.desc}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Add members
            </label>

            {/* Selected chips */}
            {selectedAgents.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-2">
                {selectedAgents.map((agent) => (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => toggleAgent(agent.id)}
                    className="inline-flex items-center gap-1 pl-1.5 pr-2 py-0.5 rounded-full bg-accent-soft text-accent-soft-text text-xs font-medium"
                  >
                    <span>{agent.avatar || '•'}</span>
                    <span>{agent.name}</span>
                    <X className="h-3 w-3 opacity-70" />
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-col gap-0.5 max-h-44 overflow-y-auto pr-1">
              {agents.map((agent) => {
                const selected = selectedIds.includes(agent.id)
                return (
                  <button
                    key={agent.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleAgent(agent.id)}
                    className={`flex items-center gap-3 px-2.5 py-2 rounded-xl border text-left transition-all ${
                      selected
                        ? 'border-accent bg-accent-soft/60'
                        : 'border-transparent hover:bg-bg-hover'
                    }`}
                  >
                    <Avatar
                      name={agent.name}
                      avatar={agent.avatar}
                      id={agent.id}
                      size="sm"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-text-primary truncate">
                        {agent.name}
                      </div>
                      <div className="text-xs text-text-muted truncate">
                        {agent.model}
                      </div>
                    </div>
                    <div
                      className={`h-5 w-5 rounded-full flex items-center justify-center border transition-colors ${
                        selected
                          ? 'bg-accent border-accent text-accent-foreground'
                          : 'border-border'
                      }`}
                    >
                      {selected && <Check className="h-3 w-3 stroke-[3]" />}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border-subtle">
            <button
              type="button"
              onClick={resetAndClose}
              className="px-4 py-2 rounded-xl text-sm font-medium text-text-secondary hover:bg-bg-hover transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim() || selectedIds.length === 0 || createGroup.isPending}
              className="px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover disabled:opacity-50 text-accent-foreground text-sm font-medium transition-colors"
            >
              {createGroup.isPending ? 'Creating…' : 'Create Group'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  )
}
