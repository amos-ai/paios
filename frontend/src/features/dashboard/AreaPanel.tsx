import type { Dashboard } from '../../api/dashboard.ts'
import { CATEGORY_LABELS } from '../projects/labels.ts'
import AreaRing from './AreaRing.tsx'
import { AREA_COLOURS } from './areas.ts'
import Panel from './Panel.tsx'

export default function AreaPanel({ areas }: { areas: Dashboard['areas'] }) {
  return (
    <Panel title="Open tasks by area" icon="M5 20v-6M12 20V4M19 20v-9">
      <div className="flex flex-1 flex-wrap items-center justify-center gap-x-9 gap-y-4 xl:px-3">
        <AreaRing areas={areas} />
        <dl className="min-w-44 flex-1 space-y-4">
          {areas.map((area) => (
            <div key={area.category} className="flex min-h-8 items-start justify-between gap-3">
              <dt className="flex items-center gap-2 text-sm">
                <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${AREA_COLOURS[area.category].dot}`} />
                {CATEGORY_LABELS[area.category]}
              </dt>
              <dd className="text-right text-sm font-semibold">
                {area.open}
                {area.urgent > 0 && (
                  <span className="block text-xs font-normal whitespace-nowrap text-muted">{area.urgent} overdue or due</span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </Panel>
  )
}
