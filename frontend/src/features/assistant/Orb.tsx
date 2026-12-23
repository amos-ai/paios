import { useId } from 'react'
import { WINGS } from '../../components/Logo.tsx'
import type { BackendStatus } from '../../hooks/useBackendStatus.ts'

/** What the assistant is doing. Only idle is used until M5 can do the others. */
export type OrbState = 'idle' | 'listening' | 'thinking' | 'responding'

interface Motion {
  trails: string
  loops: string
  halo: string
  platform: string
  wings: string
}

const STILL: Motion = { trails: '', loops: '', halo: '', platform: '', wings: '' }
const IDLE: Motion = {
  trails: 'motion-safe:animate-sway',
  loops: 'motion-safe:animate-sway-back',
  halo: '',
  platform: 'motion-safe:animate-breathe',
  wings: '',
}
const MOTION: Record<OrbState, Motion> = {
  idle: IDLE,
  listening: { ...IDLE, halo: 'motion-safe:animate-pulse-fast' },
  thinking: { ...IDLE, loops: 'motion-safe:animate-turn' },
  responding: { ...IDLE, wings: 'motion-safe:animate-pulse-fast', halo: 'motion-safe:animate-breathe' },
}

/** Without a backend nothing runs, so nothing moves. */
const TINT: Record<BackendStatus, string> = {
  checking: 'opacity-70 saturate-50',
  online: '',
  unreachable: 'hue-rotate-140 opacity-80',
}

// Drawn in the pixel coordinates of the reference image, where the sphere is centred on 551, 257.
const SPHERE = 'M411 257a140 134 0 1 0 280 0a140 134 0 1 0-280 0z'
const INNER = 'M452 196C474 146 552 136 612 166C662 192 684 252 664 306C650 344 616 358 578 348C520 332 474 296 456 254C447 232 446 212 452 196z'
const TRAIL_BACK = 'M450 166C356 190 282 232 281 288'
const TRAIL_FRONT = 'M281 288C281 330 345 348 430 346C540 340 610 296 672 240C700 208 748 196 786 170'
const TRAIL_TAIL = 'M786 170C840 134 838 92 800 76C786 70 772 68 756 70'
const TRAIL_WIDE = 'M350 150C270 176 206 222 207 266C210 306 262 324 292 332C330 366 390 378 440 372C480 366 506 356 540 334'
const TRAIL_RIGHT = 'M690 214C722 196 748 176 740 140C734 118 716 104 690 96'
const STARS = [
  [305, 212, 1.6], [359, 290, 2.4], [651, 113, 2.4], [634, 86, 1.5], [679, 379, 1.7], [354, 188, 1.4], [327, 167, 1.3],
  [394, 154, 1.1], [387, 302, 1.1], [362, 392, 1.2], [676, 96, 1.2], [742, 268, 1.1], [712, 336, 1.4], [260, 356, 0.9],
  [549, 26, 1], [610, 64, 1], [394, 104, 0.9], [358, 133, 1], [728, 300, 0.9], [716, 326, 0.9], [480, 84, 0.9],
  [436, 122, 0.8], [848, 134, 1.1], [862, 170, 1], [330, 240, 0.8], [250, 250, 0.8], [706, 150, 0.8], [395, 400, 0.8],
] as const

/** Decoration only. Whatever shows it must also say the state in words. */
export default function Orb({
  status,
  state = 'idle',
  className,
}: {
  status: BackendStatus
  state?: OrbState
  className: string
}) {
  const id = useId()
  const url = (name: string) => `url(#${id}-${name})`
  const motion = status === 'online' ? MOTION[state] : STILL
  const active = status === 'online' ? state : 'idle'

  return (
    // The trails and the light reach outside the box, so the box can stay as small as the sphere.
    <svg
      aria-hidden="true"
      data-state={active}
      viewBox="380 90 340 410"
      className={`pointer-events-none overflow-visible ${TINT[status]} ${className}`}
    >
      <Paints id={id} />

      <g className={`[transform-origin:551px_257px] ${motion.halo}`}>
        <circle cx="551" cy="257" r="330" fill={url('halo')} />
      </g>
      <g fill="#8fd8ff">
        {STARS.map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} opacity={r > 1.2 ? 1 : 0.55} />
        ))}
        {STARS.filter(([, , r]) => r > 1.5).map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r * 5} fill={url('star')} />
        ))}
      </g>

      <Platform url={url} motion={motion.platform} responding={active === 'responding'} />

      <g className={`[transform-origin:551px_257px] ${motion.trails}`}>
        <Trail d={TRAIL_WIDE} paint={url('trail-wide')} strength={0.6} />
        <Trail d={TRAIL_RIGHT} paint={url('trail-right')} strength={0.5} />
        <Trail d={TRAIL_TAIL} paint={url('trail-tail')} strength={0.8} />
        <Trail d={TRAIL_BACK} paint={url('trail')} strength={0.9} />
      </g>

      {/* The sphere: dark glass, coloured light from its edges, then crescents between the rim and the inner loop */}
      <path d={SPHERE} fill={url('glass')} />
      <path d={`${SPHERE}${INNER}`} fillRule="evenodd" fill={url('band')} />
      <path d={SPHERE} fill={url('cyan-top')} />
      <path d={SPHERE} fill={url('sky')} />
      <path d={SPHERE} fill={url('cyan-low')} />
      <path d={SPHERE} fill={url('violet')} />
      <path d={SPHERE} fill={url('lilac')} />
      <path d={SPHERE} fill={url('pink')} />
      <g fill="none" className={`[transform-origin:551px_257px] ${motion.loops}`}>
        <path d={INNER} stroke={url('loop')} strokeWidth="10" opacity="0.14" />
        <path d={INNER} stroke={url('loop')} strokeWidth="1.5" opacity="0.85" />
        <ellipse cx="546" cy="250" rx="126" ry="112" stroke={url('loop')} strokeWidth="1" opacity="0.55" transform="rotate(48 546 250)" />
        <ellipse cx="556" cy="262" rx="130" ry="119" stroke={url('loop')} strokeWidth="1.2" opacity="0.5" transform="rotate(-30 556 262)" />
        <path d="M430 330C470 372 540 386 600 370C640 352 664 322 674 286" stroke={url('loop')} strokeWidth="1.2" opacity="0.6" />
      </g>
      <g fill="none">
        <g clipPath={url('inside')} stroke={url('rim')}>
          <path d={SPHERE} strokeWidth="60" opacity="0.05" />
          <path d={SPHERE} strokeWidth="40" opacity="0.08" />
          <path d={SPHERE} strokeWidth="22" opacity="0.13" />
          <path d={SPHERE} strokeWidth="10" opacity="0.28" />
        </g>
        <path d={SPHERE} stroke={url('rim')} strokeWidth="9" opacity="0.18" />
        <path d={SPHERE} stroke={url('rim')} strokeWidth="2.4" />
        {/* A second shell, tilted up to the right, and a thin outer one */}
        <path d="M506 128C560 104 622 112 658 152C688 186 698 222 692 262A140 134 0 0 0 506 128z" fill={url('shell')} opacity="0.35" />
        <path d="M506 128C560 104 622 112 658 152C688 186 698 222 692 262" stroke={url('shell')} strokeWidth="2" />
        <ellipse cx="554" cy="252" rx="160" ry="151" stroke={url('shell')} strokeWidth="5" opacity="0.18" />
        <ellipse cx="554" cy="252" rx="160" ry="151" stroke={url('shell')} strokeWidth="1.4" opacity="0.8" />
      </g>

      <g className={`[transform-origin:551px_257px] ${motion.trails}`}>
        <Trail d={TRAIL_FRONT} paint={url('trail')} strength={0.9} />
      </g>

      <g className={`[transform-origin:551px_249px] ${motion.wings}`}>
        <ellipse cx="551" cy="246" rx="82" ry="62" fill={url('wing-light')} />
        <path d={WINGS} fill="none" stroke="#2fa8ff" strokeWidth="7" strokeLinejoin="round" opacity="0.25" />
        <path d={WINGS} fill={url('wing')} stroke="#8ff0ff" strokeWidth="1.4" strokeLinejoin="round" />
      </g>

      {active === 'listening' && (
        <g fill="none" stroke="#6fd6ff" strokeWidth="2">
          <circle cx="551" cy="257" r="146" className="[transform-origin:551px_257px] motion-safe:animate-ripple" />
          <circle cx="551" cy="257" r="146" className="[transform-origin:551px_257px] [animation-delay:-1.2s] motion-safe:animate-ripple" />
        </g>
      )}
    </svg>
  )
}

/** Wide faint strokes under a thin bright one. Blur filters would be redrawn on every frame. */
function Trail({ d, paint, strength }: { d: string; paint: string; strength: number }) {
  return (
    <g fill="none" stroke={paint} opacity={strength}>
      <path d={d} strokeWidth="22" opacity="0.05" />
      <path d={d} strokeWidth="13" opacity="0.09" />
      <path d={d} strokeWidth="7" opacity="0.18" />
      <path d={d} strokeWidth="1.6" opacity="0.9" />
      <path d={d} strokeWidth="1" opacity="0.55" transform="rotate(1.4 551 257)" />
      <path d={d} strokeWidth="0.8" opacity="0.4" transform="rotate(-1.6 551 257)" />
      <path d={d} strokeWidth="0.6" opacity="0.3" transform="rotate(3 551 257)" />
    </g>
  )
}

function Platform({ url, motion, responding }: { url: (name: string) => string; motion: string; responding: boolean }) {
  const origin = '[transform-origin:550px_441px]'
  return (
    <g fill="none">
      <ellipse cx="550" cy="446" rx="380" ry="62" fill={url('floor')} />
      <g stroke={url('ripple')}>
        <path d="M174 456C250 460 320 482 420 489C560 500 760 492 850 474C905 462 898 452 850 446" strokeWidth="7" opacity="0.14" />
        <path d="M174 456C250 460 320 482 420 489C560 500 760 492 850 474C905 462 898 452 850 446" strokeWidth="1.8" />
        <path d="M850 446C790 437 710 428 620 424" stroke={url('floor-edge')} strokeWidth="1.8" />
        <path d="M890 460C970 456 1060 470 1170 496" strokeWidth="1.2" opacity="0.3" />
        <ellipse cx="547" cy="451" rx="265" ry="32" strokeWidth="1.2" opacity="0.55" />
      </g>
      <g stroke={url('ripple')} className={`${origin} ${motion}`}>
        <ellipse cx="550" cy="447" rx="211" ry="27" strokeWidth="1.4" opacity="0.7" />
        <ellipse cx="551" cy="442" rx="174" ry="20" strokeWidth="1.6" opacity="0.7" />
        {/* The near side of the ring is the brightest */}
        <path d="M377 442A174 20 0 0 0 725 442" strokeWidth="9" opacity="0.25" />
        <path d="M377 442A174 20 0 0 0 725 442" strokeWidth="3" />
        <ellipse cx="551" cy="441" rx="157" ry="17" strokeWidth="1.2" opacity="0.7" />
        <ellipse cx="545" cy="440" rx="114" ry="10.5" strokeWidth="1.8" />
      </g>
      {responding && (
        <g stroke="#7fdcff" strokeWidth="2">
          <ellipse cx="550" cy="441" rx="150" ry="17" className={`${origin} motion-safe:animate-ripple`} />
          <ellipse cx="550" cy="441" rx="150" ry="17" className={`${origin} [animation-delay:-1.2s] motion-safe:animate-ripple`} />
        </g>
      )}
      {/* The beam that joins the sphere to the floor */}
      <ellipse cx="550" cy="440" rx="62" ry="86" fill={url('beam')} />
      <ellipse cx="550" cy="440" rx="22" ry="80" fill={url('beam')} />
      <ellipse cx="550" cy="440" rx="190" ry="16" fill={url('beam')} />
      <ellipse cx="550" cy="438" rx="90" ry="4" fill={url('spark')} />
      <ellipse cx="550" cy="438" rx="24" ry="9" fill={url('spark')} />
      <ellipse cx="550" cy="440" rx="2.5" ry="66" fill={url('beam')} />
    </g>
  )
}

function Paints({ id }: { id: string }) {
  /** A light with a soft edge, given as colour, place and size. */
  const light = (name: string, colour: string, x: number, y: number, r: number, opacity: number) => (
    <radialGradient id={`${id}-${name}`} gradientUnits="userSpaceOnUse" cx={x} cy={y} r={r}>
      <stop offset="0" stopColor={colour} stopOpacity={opacity} />
      <stop offset="0.5" stopColor={colour} stopOpacity={opacity * 0.45} />
      <stop offset="1" stopColor={colour} stopOpacity="0" />
    </radialGradient>
  )
  /** A line of colours between two points. */
  const line = (name: string, from: [number, number], to: [number, number], stops: [number, string, number?][]) => (
    <linearGradient id={`${id}-${name}`} gradientUnits="userSpaceOnUse" x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]}>
      {stops.map(([offset, colour, opacity = 1]) => (
        <stop key={offset} offset={offset} stopColor={colour} stopOpacity={opacity} />
      ))}
    </linearGradient>
  )
  /** A light that takes the shape of whatever it fills. */
  const glow = (name: string, stops: [number, string, number][]) => (
    <radialGradient id={`${id}-${name}`}>
      {stops.map(([offset, colour, opacity]) => (
        <stop key={offset} offset={offset} stopColor={colour} stopOpacity={opacity} />
      ))}
    </radialGradient>
  )

  return (
    <defs>
      {glow('halo', [[0.4, '#1286ff', 0.8], [0.47, '#0f74e6', 0.52], [0.58, '#0b5cc4', 0.28], [0.75, '#0a45a0', 0.11], [1, '#0a45a0', 0]])}
      {glow('star', [[0, '#5fc4ff', 0.55], [1, '#5fc4ff', 0]])}
      {glow('floor', [[0, '#1583ff', 0.55], [0.45, '#1158cc', 0.3], [1, '#0b3a9a', 0]])}
      {glow('beam', [[0, '#5cc8ff', 0.75], [0.4, '#2a86ff', 0.35], [1, '#1c66ff', 0]])}
      {glow('spark', [[0, '#f0fdff', 1], [0.5, '#8fe4ff', 0.7], [1, '#5cc8ff', 0]])}
      <radialGradient id={`${id}-glass`} gradientUnits="userSpaceOnUse" cx="551" cy="262" r="140">
        <stop offset="0" stopColor="#052a5e" />
        <stop offset="0.5" stopColor="#063472" />
        <stop offset="0.75" stopColor="#0c4fae" />
        <stop offset="0.92" stopColor="#2b86ee" />
        <stop offset="1" stopColor="#63baff" />
      </radialGradient>
      {light('cyan-top', '#22e2ff', 578, 146, 100, 0.95)}
      {light('cyan-low', '#45d8ff', 486, 364, 90, 1)}
      {light('violet', '#7b3ff2', 700, 286, 95, 1)}
      {light('sky', '#6cc4ff', 668, 212, 62, 0.9)}
      {light('lilac', '#9a94ff', 430, 186, 82, 0.95)}
      {light('pink', '#cf86ff', 636, 368, 78, 1)}
      {line('rim', [430, 200], [660, 375], [[0, '#c4d4ff'], [0.3, '#a5e4ff'], [0.6, '#8fdcff'], [0.84, '#d9b4ff'], [1, '#ffd0fa']])}
      {line('band', [430, 330], [680, 220], [[0, '#2f9dff', 0.55], [0.45, '#2f7fee', 0.25], [0.8, '#4fa9ff', 0.45], [1, '#7a5cf5', 0.5]])}
      <clipPath id={`${id}-inside`}>
        <path d={SPHERE} />
      </clipPath>
      {line('shell', [420, 120], [700, 360], [[0, '#4fd6ff'], [0.5, '#6cc6ff'], [0.75, '#7a6cff', 0.8], [1, '#4aa8ff', 0.5]])}
      {line('loop', [450, 180], [670, 330], [[0, '#a9b4ff'], [0.4, '#5fb6ff'], [1, '#b48cff']])}
      {line('trail', [205, 330], [840, 90], [[0, '#5b7cff'], [0.13, '#6d7dff'], [0.3, '#3f8dff'], [0.55, '#6fd8ff'], [0.75, '#5f9dff'], [1, '#6a5cf0', 0.9]])}
      {line('trail-tail', [0, 172], [0, 66], [[0, '#6a5cf0', 0.8], [0.5, '#6a49e0', 0.6], [1, '#4b35b0', 0]])}
      {line('trail-wide', [350, 150], [300, 372], [[0, '#2f6fe0', 0], [0.45, '#2f6fe0', 0.55], [0.8, '#8d5cff'], [1, '#4f7dff', 0.8]])}
      {line('trail-right', [690, 96], [735, 200], [[0, '#3f6fe0', 0], [1, '#5f7dff', 0.9]])}
      {line('ripple', [174, 440], [900, 440], [[0, '#2b6bff', 0], [0.18, '#2f8dff', 0.8], [0.52, '#6fd8ff'], [0.75, '#3b7dff', 0.7], [1, '#6a4dff', 0.9]])}
      {line('floor-edge', [630, 0], [850, 0], [[0, '#3b7dff', 0], [1, '#4f69ff', 0.85]])}
      {line('wing', [500, 210], [560, 290], [[0, '#6fe6ff'], [0.45, '#2f95f5'], [0.7, '#2a7fe6'], [1, '#7fe6ff']])}
      {glow('wing-light', [[0, '#1c8dff', 0.45], [1, '#1c8dff', 0]])}
    </defs>
  )
}
