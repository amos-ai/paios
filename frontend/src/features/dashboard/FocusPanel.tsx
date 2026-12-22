import type { Dashboard, FocusItem } from '../../api/dashboard.ts'
import Badge from '../../components/Badge.tsx'
import { BUTTON, CARD } from '../../components/styles.ts'
import { formatDay } from '../../dates.ts'
import { reason } from './reasons.ts'

interface Props {
  data: Dashboard
  /** True while a task is being added. */
  busy: boolean
  /** Why the last task could not be added. */
  error: string | null
  onAdd: (item: FocusItem) => void
}

/** The server's picks, in the server's order. */
export default function FocusPanel({ data, busy, error, onAdd }: Props) {
  const open = data.areas.reduce((sum, area) => sum + area.open, 0)
  const inactive = data.notConsidered.inactiveProjectTasks

  return (
    <section aria-labelledby="focus-heading" className={`${CARD} space-y-3 p-4`}>
      <h2 id="focus-heading" className="text-xl font-semibold">
        Focus for {formatDay(data.today)}
      </h2>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {data.focus.length === 0 ? (
        <p className="text-muted">
          {open === 0 ? (
            <>
              No open tasks.{' '}
              <a className="underline" href="#tasks">
                Create one
              </a>
            </>
          ) : (
            'Nothing can be recommended. A task must be to do or in progress, in an active project outside Trading.'
          )}
        </p>
      ) : (
        <ol aria-label="Recommended tasks" className="space-y-2">
          {data.focus.map((item) => (
            <li key={item.task.id} className="flex flex-wrap items-start justify-between gap-3 rounded border border-line bg-canvas/50 p-4 first:border-accent/60 first:bg-accent/10">
              <div className="min-w-0 flex-1 basis-64">
                <h3 className="text-lg font-semibold break-words">
                  {item.slot}. {item.task.title}
                </h3>
                <p className="text-sm break-words text-muted">{item.task.projectName}</p>
                <p className="mt-1 text-sm">{reason(item, true)}</p>
              </div>
              {item.inPlan ? (
                <Badge tone="green">In today's plan</Badge>
              ) : (
                <button
                  type="button"
                  className={BUTTON}
                  disabled={busy}
                  aria-label={`Add ${item.task.title} to today's plan`}
                  onClick={() => onAdd(item)}
                >
                  Add to today's plan
                </button>
              )}
            </li>
          ))}
        </ol>
      )}
      {data.focus.length > 0 && data.focus.length < 3 && (
        <p className="text-sm text-muted">No other task is eligible.</p>
      )}
      {inactive > 0 && (
        <p className="text-sm text-muted">
          {inactive === 1 ? '1 open task is' : `${inactive} open tasks are`} not recommended because the project is not
          active.{' '}
          <a className="underline" href="#projects">
            See projects
          </a>
        </p>
      )}
    </section>
  )
}
