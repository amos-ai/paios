import { useId } from 'react'
import { WING } from '../../components/Logo.tsx'
import type { BackendStatus } from '../../hooks/useBackendStatus.ts'

const LOOKS: Record<BackendStatus, { colour: string; sway: string; swayBack: string; breathe: string }> = {
  checking: { colour: 'text-muted', sway: '', swayBack: '', breathe: 'motion-safe:animate-breathe' },
  online: {
    colour: 'text-accent',
    sway: 'motion-safe:animate-sway',
    swayBack: 'motion-safe:animate-sway-back',
    breathe: 'motion-safe:animate-breathe',
  },
  // Still on purpose: nothing is running.
  unreachable: { colour: 'text-danger', sway: '', swayBack: '', breathe: '' },
}

/** Decoration only. Whatever shows it must also say the state in words. */
export default function Orb({ status, className }: { status: BackendStatus; className: string }) {
  const id = useId()
  const { colour, sway, swayBack, breathe } = LOOKS[status]

  return (
    <svg aria-hidden="true" viewBox="0 0 480 400" className={`${colour} ${className}`}>
      <defs>
        {/* Gradients instead of blur filters, which would be redrawn on every frame. */}
        <radialGradient id={`${id}-halo`}>
          <stop offset="0.45" stopColor="currentColor" stopOpacity="0.4" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-glass`}>
          <stop offset="0.55" stopColor="currentColor" stopOpacity="0.08" />
          <stop offset="0.9" stopColor="currentColor" stopOpacity="0.35" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0.7" />
        </radialGradient>
        <linearGradient id={`${id}-edge`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0.3" stopColor="currentColor" />
          <stop offset="0.8" className="[stop-color:var(--color-glow)]" />
        </linearGradient>
        <linearGradient id={`${id}-beam`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.5" />
          <stop offset="1" stopColor="currentColor" />
        </linearGradient>
      </defs>

      {/* The platform and its light */}
      <g fill="none" stroke="currentColor" className={`[transform-origin:240px_350px] ${breathe}`}>
        <ellipse cx="240" cy="350" rx="190" ry="34" fill={`url(#${id}-halo)`} stroke="none" />
        <ellipse cx="240" cy="350" rx="60" ry="9" strokeWidth="3" />
        <ellipse cx="240" cy="350" rx="110" ry="18" strokeWidth="2" strokeOpacity="0.7" />
        <ellipse cx="240" cy="350" rx="170" ry="29" strokeOpacity="0.4" />
        {/* The beam from the orb. It starts behind the orb, so no gap opens while the platform breathes. */}
        <g stroke="none">
          <ellipse cx="240" cy="315" rx="16" ry="50" fill={`url(#${id}-halo)`} />
          <rect x="238.5" y="270" width="3" height="80" fill={`url(#${id}-beam)`} />
          <ellipse cx="240" cy="350" rx="16" ry="3.5" fill="currentColor" />
        </g>
      </g>

      <circle cx="240" cy="170" r="165" fill={`url(#${id}-halo)`} />
      <g fill="none" stroke={`url(#${id}-edge)`} strokeWidth="2">
        <g className={`[transform-origin:240px_170px] ${sway}`}>
          <ellipse cx="240" cy="170" rx="222" ry="64" transform="rotate(-18 240 170)" />
          <ellipse cx="240" cy="170" rx="206" ry="78" transform="rotate(-24 240 170)" strokeOpacity="0.45" />
        </g>
        <g className={`[transform-origin:240px_170px] ${swayBack}`}>
          <ellipse cx="240" cy="170" rx="214" ry="50" transform="rotate(12 240 170)" strokeOpacity="0.5" />
        </g>
      </g>
      <circle cx="240" cy="170" r="112" className="fill-canvas" />
      <circle cx="240" cy="170" r="112" fill={`url(#${id}-glass)`} stroke={`url(#${id}-edge)`} strokeWidth="5" />
      <path
        d="M152 130a98 98 0 0 1 96-58M328 206a98 98 0 0 1-92 62"
        fill="none"
        stroke={`url(#${id}-edge)`}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path d={WING} fill="currentColor" transform="translate(170 104) scale(1.4)" />
    </svg>
  )
}
