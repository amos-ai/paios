import type { Dashboard } from '../../api/dashboard.ts'
import type { DayItem } from '../../api/days.ts'
import ProgressBar from '../../components/ProgressBar.tsx'
import { toTop } from '../../scroll.ts'
import Panel from './Panel.tsx'

interface Props {
  plan: Dashboard['plan']
  /** Today's tasks in plan order. Undefined until they have loaded. */
  tasks?: DayItem[]
  /** The tasks could not be loaded. The counts still show. */
  tasksFailed: boolean
  /** Why the last task could not be changed. */
  error: string | null
  onToggle: (item: DayItem) => void
}

export default function PlanCard({ plan, tasks, tasksFailed, error, onToggle }: Props) {
  return (
    <Panel
      title="Today's plan"
      icon="M4 4h16v16H4zM8 12l3 3 5-6"
      aside={plan.planned > 0 && `${plan.completed} of ${plan.planned} tasks done`}
    >
      {plan.planned === 0 ? <p>No tasks planned yet.</p> : <ProgressBar done={plan.completed} total={plan.planned} />}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {plan.planned > 0 && tasksFailed && (
        <p className="text-sm text-muted">The task list is not available right now.</p>
      )}
      {tasks && tasks.length > 0 && (
        // A long plan scrolls here, so the card does not stretch the page.
        <ul aria-label="Planned tasks" className="-mx-1 max-h-72 overflow-y-auto px-1">
          {tasks.map((item, index) => (
            <li key={item.taskId ?? `removed-${index}`}>
              <label className="flex items-start gap-3 py-1.5">
                <input
                  type="checkbox"
                  className="mt-1 size-4 shrink-0"
                  checked={item.completedOnDay}
                  disabled={item.removed}
                  onChange={() => onToggle(item)}
                />
                <span className={`min-w-0 break-words ${item.completedOnDay ? 'text-muted line-through' : ''}`}>
                  {item.title}
                  {item.removed && ' (deleted)'}
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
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
