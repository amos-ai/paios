import { useId } from 'react'
import type { Dashboard } from '../../api/dashboard.ts'
import type { DayItem } from '../../api/days.ts'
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
      {plan.planned === 0 && <p className="text-muted">No tasks planned yet.</p>}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {plan.planned > 0 && tasksFailed && (
        <p className="text-sm text-muted">The task list is not available right now.</p>
      )}
      {tasks && tasks.length > 0 && (
        // About two tasks show and a longer plan scrolls, so the card does not stretch the page.
        <ul aria-label="Planned tasks" className="-m-1 max-h-[9.75rem] space-y-2 overflow-y-auto p-1">
          {tasks.map((item, index) => (
            <PlannedTask key={item.taskId ?? `removed-${index}`} item={item} onToggle={onToggle} />
          ))}
        </ul>
      )}
      {plan.outcomesSet > 0 && (
        <p className="text-sm text-muted">
          {plan.outcomesAchieved} of {plan.outcomesSet} outcomes achieved.
        </p>
      )}
      <a href="#today" onClick={toTop} className="call mt-auto flex h-14 shrink-0 items-center gap-4 rounded-full px-5 font-medium">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 shrink-0 fill-title">
          <path d="M13.5 2L5 13.5h5.5L9.5 22 19 9.5h-6z" />
        </svg>
        Open today
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="ml-auto size-5 shrink-0 fill-none stroke-current stroke-2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 5l7 7-7 7" />
        </svg>
      </a>
    </Panel>
  )
}

function PlannedTask({ item, onToggle }: { item: DayItem; onToggle: (item: DayItem) => void }) {
  const id = useId()
  return (
    <li>
      <label className="flex min-h-17 items-center gap-4 rounded-2xl border border-line bg-raised/40 px-4 py-2.5">
        <span className="relative flex size-7 shrink-0">
          {/* Named by the title alone, so the project is not read as part of the name. */}
          <input
            type="checkbox"
            aria-labelledby={`${id}-title`}
            aria-describedby={item.projectName ? `${id}-project` : undefined}
            className="peer size-7 appearance-none rounded-full border-2 border-control checked:border-success disabled:opacity-60"
            checked={item.completedOnDay}
            disabled={item.removed}
            onChange={() => onToggle(item)}
          />
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="pointer-events-none absolute inset-1 hidden size-5 fill-none stroke-success stroke-3 peer-checked:block"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
        <span className="min-w-0 flex-1">
          <span
            id={`${id}-title`}
            className={`block break-words ${item.completedOnDay ? 'text-muted line-through' : 'font-medium'}`}
          >
            {item.title}
            {item.removed && ' (deleted)'}
          </span>
          {item.projectName && (
            <span id={`${id}-project`} className="block text-sm break-words text-muted">
              {item.projectName}
            </span>
          )}
        </span>
      </label>
    </li>
  )
}
