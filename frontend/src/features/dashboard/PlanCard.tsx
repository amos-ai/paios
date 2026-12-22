import type { Dashboard } from '../../api/dashboard.ts'
import ProgressBar from '../../components/ProgressBar.tsx'
import Panel from './Panel.tsx'

export default function PlanCard({ plan }: { plan: Dashboard['plan'] }) {
  return (
    <Panel title="Today's plan">
      <div>
        <p>{plan.planned === 0 ? 'No tasks planned yet.' : `${plan.completed} of ${plan.planned} tasks done.`}</p>
        {plan.planned > 0 && <ProgressBar done={plan.completed} total={plan.planned} />}
      </div>
      {plan.outcomesSet > 0 && (
        <p className="text-sm text-muted">
          {plan.outcomesAchieved} of {plan.outcomesSet} outcomes achieved.
        </p>
      )}
      <a className="inline-block text-sm underline" href="#today">
        Open today
      </a>
    </Panel>
  )
}
