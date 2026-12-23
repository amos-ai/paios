import { useId } from 'react'

/** The PAIOS wings, in the coordinates of the orb drawing: centred on 551, 249. */
export const WINGS =
  'M494 209C516 215 531 224 540 241C547 255 549 270 551 289C540 277 534 259 524 243C515 230 505 219 494 209ZM609 209C587 215 572 224 563 241C556 255 554 270 552 289C563 277 569 259 579 243C588 230 598 219 609 209Z'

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
      <path d={WINGS} fill="#a8ecff" transform="translate(-154.4 -41) scale(0.37)" />
    </svg>
  )
}
