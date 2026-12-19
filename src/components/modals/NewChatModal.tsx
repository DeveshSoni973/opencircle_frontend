/**
 * Modal for starting a 1-on-1 direct agent chat (reusing an existing one if
 * available) or creating a new multi-agent group with a prompt template.
 */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, MessageSquare, Plus, Settings, Users } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Avatar } from '@/components/ui/Avatar'
import { useAgents, useCreateGroup, useProviders } from '@/lib/queries'
import type { GroupRead } from '@/lib/types'
import { PROMPT_TEMPLATES, PROVIDER_META } from '@/lib/utils'

interface NewChatModalProps {
  open: boolean
  onClose: () => void
  detailsMap: Map<string, GroupRead>
  initialTab?: 'direct' | 'group'
}

export function NewChatModal({
  open,
  onClose,
  detailsMap,
  initialTab = 'direct',
}: NewChatModalProps) {
  const navigate = useNavigate()
  const { data: agents = [] } = useAgents()
  const { data: providers = [] } = useProviders()
  const createGroup = useCreateGroup()

  const [tab, setTab] = useState<'direct' | 'group'>(initialTab)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [template, setTemplate] = useState('default')
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const providerMap = new Map(providers.map((p) => [p.id, p]))

  const resetAndClose = () => {
    setName('')
    setDescription('')
    setTemplate('default')
    setSelectedIds([])
    onClose()
  }

  const startDirectChat = async (agentId: string, agentName: string) => {
    // Reuse an existing 1-on-1 chat with this agent if one exists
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

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      title="New Conversation"
      subtitle="Chat 1-on-1 with an agent or create a multi-agent group."
      maxWidth="max-w-lg"
    >
      {/* Tab switcher */}
      <div className="flex p-1 rounded-xl bg-bg-input mb-4">
        <button
          type="button"
          onClick={() => setTab('direct')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium transition-all ${
            tab === 'direct'
              ? 'bg-bg-surface text-text-primary shadow-sm'
              : 'text-text-secondary hover:text-text-primary'
          }`}
        >
          <MessageSquare className="h-4 w-4" />
          Direct Agent
        </button>
        <button
          type="button"
          onClick={() => setTab('group')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium transition-all ${
            tab === 'group'
              ? 'bg-bg-surface text-text-primary shadow-sm'
              : 'text-text-secondary hover:text-text-primary'
          }`}
        >
          <Users className="h-4 w-4" />
          New Group
        </button>
      </div>

      {agents.length === 0 ? (
        <div className="py-8 text-center">
          <div className="mx-auto mb-3 h-12 w-12 rounded-2xl bg-accent-soft text-accent flex items-center justify-center">
            <Settings className="h-6 w-6" />
          </div>
          <p className="text-sm font-medium text-text-primary">No agents yet</p>
          <p className="mt-1 text-xs text-text-muted max-w-xs mx-auto">
            Add an API provider and create your first agent in Settings to start chatting.
          </p>
          <button
            type="button"
            onClick={() => {
              resetAndClose()
              navigate('/settings')
            }}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-accent-foreground text-sm font-medium transition-colors"
          >
            <Plus className="h-4 w-4" />
            Open Settings
          </button>
        </div>
      ) : tab === 'direct' ? (
        <div className="flex flex-col gap-1.5">
          {agents.map((agent) => {
            const prov = providerMap.get(agent.provider_id)
            const provLabel = prov ? PROVIDER_META[prov.provider_key].label : 'Provider'
            return (
              <button
                key={agent.id}
                type="button"
                disabled={createGroup.isPending}
                onClick={() => void startDirectChat(agent.id, agent.name)}
                className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-bg-hover border border-transparent hover:border-border-subtle transition-all text-left"
              >
                <Avatar name={agent.name} avatar={agent.avatar} id={agent.id} size="md" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-text-primary truncate">
                    {agent.name}
                  </div>
                  <div className="text-xs text-text-muted truncate">
                    {agent.model} · {provLabel}
                  </div>
                </div>
                <span className="text-xs font-medium text-accent px-2.5 py-1 rounded-full bg-accent-soft">
                  Chat
                </span>
              </button>
            )
          })}
        </div>
      ) : (
        <form onSubmit={handleCreateGroup} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Group name
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Architecture Review"
              className="w-full rounded-xl bg-bg-input border border-border-subtle px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/15"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Description <span className="text-text-muted font-normal">(optional)</span>
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this group for?"
              className="w-full rounded-xl bg-bg-input border border-border-subtle px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/15"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Conversation style
            </label>
            <div className="grid grid-cols-2 gap-2">
              {PROMPT_TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTemplate(t.id)}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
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
                  <div className="text-[11px] text-text-muted mt-0.5 leading-snug">
                    {t.desc}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Members ({selectedIds.length} selected)
            </label>
            <div className="flex flex-col gap-1 max-h-48 overflow-y-auto pr-1">
              {agents.map((agent) => {
                const selected = selectedIds.includes(agent.id)
                return (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => toggleAgent(agent.id)}
                    className={`flex items-center gap-3 p-2 rounded-xl border text-left transition-all ${
                      selected
                        ? 'border-accent bg-accent-soft/70'
                        : 'border-transparent hover:bg-bg-hover'
                    }`}
                  >
                    <Avatar name={agent.name} avatar={agent.avatar} id={agent.id} size="sm" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-text-primary truncate">
                        {agent.name}
                      </div>
                      <div className="text-xs text-text-muted truncate">{agent.model}</div>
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
