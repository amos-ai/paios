import { useId } from 'react'

/** The PAIOS wings, drawn in a 100 by 100 box. */
export const WING =
  'M10 22C30 26 45 36 49 58L50 84C46 66 40 56 30 46C22 38 15 32 10 22ZM90 22C70 26 55 36 51 58L50 84C54 66 60 56 70 46C78 38 85 32 90 22Z'

/** The orb in small. */
export default function Logo({ className }: { className: string }) {
  const id = useId()
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className={className}>
      <defs>
        <radialGradient id={`${id}-halo`}>
          <stop offset="0.6" stopColor="#2f7dff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#2f7dff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-glass`} cx="0.5" cy="0.45">
          <stop offset="0.35" stopColor="#0a2a66" />
          <stop offset="0.8" stopColor="#1c5fd8" />
          <stop offset="1" stopColor="#58c4ff" />
        </radialGradient>
        <linearGradient id={`${id}-edge`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0.2" stopColor="#7fe0ff" />
          <stop offset="1" stopColor="#9a6bff" />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="50" fill={`url(#${id}-halo)`} />
      <circle cx="50" cy="50" r="37" fill={`url(#${id}-glass)`} stroke={`url(#${id}-edge)`} strokeWidth="2.5" />
      <g fill="none" stroke={`url(#${id}-edge)`} strokeWidth="1.2" opacity="0.7">
        <ellipse cx="50" cy="50" rx="39" ry="31" transform="rotate(-35 50 50)" />
        <ellipse cx="50" cy="50" rx="39" ry="34" transform="rotate(40 50 50)" />
      </g>
      <path d={WING} fill="#a8ecff" transform="translate(29 30) scale(0.42)" />
    </svg>
  )
}
