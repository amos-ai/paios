import type { Dashboard } from '../../api/dashboard.ts'
import { CATEGORY_LABELS } from '../projects/labels.ts'
import Panel from './Panel.tsx'

export default function AreaPanel({ areas }: { areas: Dashboard['areas'] }) {
  return (
    <Panel title="Open tasks by area">
      <dl className="divide-y divide-line">
        {areas.map((area) => (
          <div key={area.category} className="flex items-center justify-between gap-3 py-2">
            <dt className="text-sm text-muted">{CATEGORY_LABELS[area.category]}</dt>
            <dd className="text-right">
              <span className="block text-xl font-semibold">{area.open}</span>
              {area.urgent > 0 && <span className="text-xs whitespace-nowrap text-muted">{area.urgent} overdue or due</span>}
            </dd>
          </div>
        ))}
      </dl>
    </Panel>
  )
}
