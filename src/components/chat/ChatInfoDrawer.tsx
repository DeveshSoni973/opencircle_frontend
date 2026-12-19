/**
 * Slide-in right drawer for inspecting and editing a chat's name, description,
 * prompt template, agent membership (add/remove), or deleting the conversation.
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Trash2, UserMinus, UserPlus, X } from 'lucide-react'
import { Avatar, GroupAvatarStack } from '@/components/ui/Avatar'
import {
  useAddGroupAgents,
  useAgents,
  useDeleteGroup,
  useProviders,
  useRemoveGroupAgent,
  useUpdateGroup,
} from '@/lib/queries'
import type { GroupRead } from '@/lib/types'
import { PROMPT_TEMPLATES, PROVIDER_META } from '@/lib/utils'

interface ChatInfoDrawerProps {
  open: boolean
  onClose: () => void
  group: GroupRead
}

export function ChatInfoDrawer({ open, onClose, group }: ChatInfoDrawerProps) {
  const navigate = useNavigate()
  const { data: allAgents = [] } = useAgents()
  const { data: providers = [] } = useProviders()
  const updateGroup = useUpdateGroup()
  const deleteGroup = useDeleteGroup()
  const addAgents = useAddGroupAgents()
  const removeAgent = useRemoveGroupAgent()

  const [name, setName] = useState(group.name)
  const [description, setDescription] = useState(group.description || '')
  const [template, setTemplate] = useState(group.system_prompt || 'default')
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const providerMap = new Map(providers.map((p) => [p.id, p]))
  const agentDetailMap = new Map(allAgents.map((a) => [a.id, a]))
  const memberIds = new Set(group.agents.map((a) => a.id))
  const availableToAdd = allAgents.filter((a) => !memberIds.has(a.id))
  const isGroup = group.agents.length > 1

  const isDirty =
    name.trim() !== group.name ||
    description.trim() !== (group.description || '') ||
    template !== (group.system_prompt || 'default')

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    updateGroup.mutate({
      id: group.id,
      data: {
        name: name.trim(),
        description: description.trim() || null,
        system_prompt: template,
      },
    })
  }

  const handleDelete = async () => {
    await deleteGroup.mutateAsync(group.id)
    onClose()
    navigate('/')
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end lg:static lg:inset-auto lg:z-auto">
      {/* Backdrop on mobile/tablet */}
      <div
        className="absolute inset-0 bg-black/35 lg:hidden animate-fade-in"
        onClick={onClose}
      />

      <aside
        aria-label={isGroup ? 'Group info' : 'Chat info'}
        className="relative w-80 max-w-[90vw] h-full shrink-0 flex flex-col bg-bg-sidebar border-l border-border animate-slide-in-right"
      >
        <div className="h-[60px] px-4 flex items-center justify-between border-b border-border-subtle shrink-0">
          <h3 className="text-sm font-semibold text-text-primary">
            {isGroup ? 'Group Info' : 'Chat Info'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close info panel"
            className="p-1.5 rounded-full text-text-muted hover:text-text-primary hover:bg-bg-hover transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-5">
          {/* Header summary */}
          <div className="flex flex-col items-center text-center pt-1">
            {isGroup ? (
              <GroupAvatarStack agents={group.agents} name={group.name} size="lg" />
            ) : (
              <Avatar
                name={group.agents[0]?.name || group.name}
                avatar={group.agents[0]?.avatar}
                id={group.agents[0]?.id}
                size="xl"
              />
            )}
            <h4 className="mt-3 text-base font-semibold text-text-primary">{group.name}</h4>
            <span className="mt-1 inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-accent-soft text-accent-soft-text">
              {isGroup ? `Group · ${group.agents.length} agents` : 'Direct Agent'}
            </span>
          </div>

          {/* Edit form */}
          <form onSubmit={handleSave} className="flex flex-col gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-text-muted mb-1">
                Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={100}
                className="w-full rounded-xl bg-bg-input border border-border-subtle px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-accent"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-text-muted mb-1">
                Description
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional note about this chat…"
                className="w-full rounded-xl bg-bg-input border border-border-subtle px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent resize-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-text-muted mb-1">
                Prompt Template
              </label>
              <select
                value={template}
                onChange={(e) => setTemplate(e.target.value)}
                className="w-full rounded-xl bg-bg-input border border-border-subtle px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-accent"
              >
                {PROMPT_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label} — {t.desc}
                  </option>
                ))}
              </select>
            </div>

            {isDirty && (
              <button
                type="submit"
                disabled={updateGroup.isPending || !name.trim()}
                className="w-full py-2 rounded-xl bg-accent hover:bg-accent-hover text-accent-foreground text-sm font-medium transition-colors"
              >
                {updateGroup.isPending ? 'Saving…' : 'Save Changes'}
              </button>
            )}
          </form>

          {/* Members */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wide text-text-muted mb-2">
              Members ({group.agents.length})
            </div>
            <div className="flex flex-col gap-1.5">
              {group.agents.map((member) => {
                const detail = agentDetailMap.get(member.id)
                const prov = detail ? providerMap.get(detail.provider_id) : undefined
                return (
                  <div
                    key={member.id}
                    className="flex items-center gap-2.5 p-2 rounded-xl bg-bg-input/60"
                  >
                    <Avatar name={member.name} avatar={member.avatar} id={member.id} size="sm" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-text-primary truncate">
                        {member.name}
                      </div>
                      <div className="text-[11px] text-text-muted truncate">
                        {detail
                          ? `${detail.model}${prov ? ` · ${PROVIDER_META[prov.provider_key].label}` : ''}`
                          : 'Agent'}
                      </div>
                    </div>
                    {group.agents.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          removeAgent.mutate({ groupId: group.id, agentId: member.id })
                        }
                        title="Remove from chat"
                        className="p-1.5 rounded-lg text-text-muted hover:text-red-500 hover:bg-red-500/10 transition-colors"
                      >
                        <UserMinus className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )
              })}
            </div>

            {availableToAdd.length > 0 && (
              <div className="mt-3">
                <div className="text-[11px] text-text-muted mb-1.5 flex items-center gap-1">
                  <UserPlus className="h-3 w-3" />
                  Add agent to chat
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {availableToAdd.map((agent) => (
                    <button
                      key={agent.id}
                      type="button"
                      disabled={addAgents.isPending}
                      onClick={() =>
                        addAgents.mutate({ groupId: group.id, agentIds: [agent.id] })
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-bg-input hover:bg-accent-soft hover:text-accent-soft-text border border-border-subtle text-xs font-medium text-text-secondary transition-colors"
                    >
                      <span>{agent.avatar || '+'}</span>
                      <span>{agent.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Delete */}
          <div className="mt-auto pt-4 border-t border-border-subtle">
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors"
              >
                <Trash2 className="h-4 w-4" />
                Delete Chat
              </button>
            ) : (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-center">
                <p className="text-xs text-red-700 dark:text-red-300 font-medium">
                  Delete this chat and all its messages?
                </p>
                <div className="mt-2.5 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="flex-1 py-1.5 rounded-lg bg-bg-surface text-xs font-medium text-text-secondary hover:text-text-primary"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deleteGroup.isPending}
                    onClick={() => void handleDelete()}
                    className="flex-1 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-xs font-medium text-white"
                  >
                    {deleteGroup.isPending ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  )
}
