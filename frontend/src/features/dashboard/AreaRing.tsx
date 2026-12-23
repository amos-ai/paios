import type { Dashboard } from '../../api/dashboard.ts'
import { AREA_COLOURS } from './areas.ts'

const RADIUS = 52
const LENGTH = 2 * Math.PI * RADIUS
const GAP = 3
/** Smaller shares are drawn at about this size. Without it the gap would swallow them. */
const SMALLEST_SHARE = 0.02

/** Each area's share of the open tasks. The list beside it holds the numbers, so this is decoration. */
export default function AreaRing({ areas }: { areas: Dashboard['areas'] }) {
  const total = areas.reduce((sum, area) => sum + area.open, 0)
  const shown = areas.filter((area) => area.open > 0)
  const gap = shown.length > 1 ? GAP : 0
  const sizes = shown.map((area) => Math.max(area.open, total * SMALLEST_SHARE))
  const whole = sizes.reduce((sum, size) => sum + size, 0)
  const segments = shown.map((area, i) => ({
    category: area.category,
    length: (sizes[i] / whole) * LENGTH - gap,
    start: (sizes.slice(0, i).reduce((sum, size) => sum + size, 0) / whole) * LENGTH,
  }))

  return (
    <div aria-hidden="true" className="relative size-36 shrink-0">
      <svg viewBox="0 0 120 120" className="-rotate-90 fill-none">
        <circle cx="60" cy="60" r={RADIUS} className="stroke-raised" strokeWidth="9" />
        {segments.map(({ category, length, start }) => (
          <circle
            key={category}
            cx="60"
            cy="60"
            r={RADIUS}
            strokeWidth="9"
            className={AREA_COLOURS[category].stroke}
            strokeDasharray={`${length} ${LENGTH}`}
            strokeDashoffset={-start}
          />
        ))}
      </svg>
      <p className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-semibold">{total}</span>
        <span className="text-xs text-muted">open</span>
      </p>
    </div>
  )
}
