import type { Dashboard } from '../../api/dashboard.ts'
import ProgressBar from '../../components/ProgressBar.tsx'
import { toTop } from '../../scroll.ts'
import Panel from './Panel.tsx'

export default function PlanCard({ plan }: { plan: Dashboard['plan'] }) {
  return (
    <Panel title="Today's plan" icon="M4 4h16v16H4zM8 12l3 3 5-6">
      <div>
        <p>{plan.planned === 0 ? 'No tasks planned yet.' : `${plan.completed} of ${plan.planned} tasks done.`}</p>
        {plan.planned > 0 && <ProgressBar done={plan.completed} total={plan.planned} />}
      </div>
      {plan.outcomesSet > 0 && (
        <p className="text-sm text-muted">
          {plan.outcomesAchieved} of {plan.outcomesSet} outcomes achieved.
        </p>
      )}
      <a href="#today" onClick={toTop} className="call flex items-center justify-between rounded-full px-5 py-3 text-sm font-medium">
        Open today
        <span aria-hidden="true">→</span>
      </a>
    </Panel>
  )
}
