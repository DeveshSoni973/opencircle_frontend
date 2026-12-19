/**
 * OpenCircle brand mark, matching public/favicon.svg.
 */
import { useId } from 'react'

export function Logo({ className = 'h-8 w-8' }: { className?: string }) {
  const gradientId = useId()

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label="OpenCircle"
    >
      <defs>
        <linearGradient id={gradientId} x1="10" y1="6" x2="54" y2="58" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fb923c" />
          <stop offset="1" stopColor="#ea580c" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="32" fill={`url(#${gradientId})`} />
      <circle
        cx="32"
        cy="32"
        r="14"
        fill="none"
        stroke="#ffffff"
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray="70.9 17.1"
        transform="rotate(-10 32 32)"
      />
    </svg>
  )
}
