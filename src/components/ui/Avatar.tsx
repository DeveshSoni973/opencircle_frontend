/**
 * Circular avatar component supporting image URLs, emojis, colored initials,
 * and stacked dual avatars for multi-agent group chats.
 */
import { Users } from 'lucide-react'
import { getAgentColorVar, getInitials } from '@/lib/utils'

interface AvatarProps {
  name: string
  avatar?: string | null
  id?: string
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  className?: string
  isGroup?: boolean
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'h-6 w-6 text-[11px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-11 w-11 text-base',
  xl: 'h-16 w-16 text-2xl',
}

function isUrl(value: string) {
  return value.startsWith('http://') || value.startsWith('https://') || value.startsWith('data:')
}

export function Avatar({
  name,
  avatar,
  id,
  size = 'md',
  className = '',
  isGroup = false,
}: AvatarProps) {
  const sizeClass = SIZE_CLASSES[size]
  const color = id ? getAgentColorVar(id) : 'var(--accent)'

  if (avatar && isUrl(avatar)) {
    return (
      <img
        src={avatar}
        alt={name}
        className={`${sizeClass} shrink-0 rounded-full object-cover ring-1 ring-black/5 dark:ring-white/10 ${className}`}
      />
    )
  }

  if (avatar && avatar.trim()) {
    return (
      <div
        aria-label={name}
        className={`${sizeClass} shrink-0 rounded-full flex items-center justify-center select-none bg-accent-soft ring-1 ring-black/5 dark:ring-white/10 ${className}`}
      >
        <span className="leading-none">{avatar.trim()}</span>
      </div>
    )
  }

  if (isGroup) {
    return (
      <div
        aria-label={name}
        className={`${sizeClass} shrink-0 rounded-full flex items-center justify-center bg-accent-soft text-accent-soft-text ring-1 ring-black/5 dark:ring-white/10 ${className}`}
      >
        <Users className={size === 'xl' ? 'h-7 w-7' : size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} />
      </div>
    )
  }

  return (
    <div
      aria-label={name}
      style={{
        backgroundColor: `color-mix(in srgb, ${color} 18%, transparent)`,
        color,
      }}
      className={`${sizeClass} shrink-0 rounded-full flex items-center justify-center font-semibold select-none ring-1 ring-black/5 dark:ring-white/10 ${className}`}
    >
      {getInitials(name)}
    </div>
  )
}

interface GroupAvatarStackProps {
  agents: { id: string; name: string; avatar: string | null }[]
  name: string
  size?: 'md' | 'lg'
}

export function GroupAvatarStack({ agents, name, size = 'md' }: GroupAvatarStackProps) {
  if (agents.length === 0) {
    return <Avatar name={name} isGroup size={size} />
  }
  if (agents.length === 1) {
    return <Avatar name={agents[0].name} avatar={agents[0].avatar} id={agents[0].id} size={size} />
  }
  const box = size === 'lg' ? 'h-11 w-11' : 'h-10 w-10'
  return (
    <div className={`${box} relative shrink-0`}>
      <Avatar
        name={agents[0].name}
        avatar={agents[0].avatar}
        id={agents[0].id}
        size="xs"
        className="absolute top-0 left-0 h-[26px] w-[26px] ring-2 ring-bg-sidebar"
      />
      <Avatar
        name={agents[1].name}
        avatar={agents[1].avatar}
        id={agents[1].id}
        size="xs"
        className="absolute bottom-0 right-0 h-[26px] w-[26px] ring-2 ring-bg-sidebar"
      />
    </div>
  )
}
