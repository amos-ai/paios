import type { Dashboard, FocusItem } from '../../api/dashboard.ts'
import type { Task } from '../../api/tasks.ts'
import Badge from '../../components/Badge.tsx'
import { CARD } from '../../components/styles.ts'
import { formatDueDate } from '../tasks/labels.ts'
import { PanelIcon } from './Panel.tsx'
import { reason, shortReason } from './reasons.ts'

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
    <section aria-labelledby="focus-heading" className={`${CARD} min-w-0 p-5 xl:min-h-[23.2rem]`}>
      <div className="flex items-center justify-between gap-3 border-b border-line/60 pb-3.5">
        <h2 id="focus-heading" className="flex items-center gap-3 text-lg font-medium">
          <PanelIcon path="M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5M12 12l8-8M16 4v4h4" />
          Your Focus
        </h2>
        {/* The day the picks were made for, by the server's clock */}
        <time dateTime={data.today} className="rounded-full bg-pill px-3 py-0.5 text-sm">
          {formatDueDate(data.today).replace(/ \d{4}$/, '')}
        </time>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
      {data.focus.length === 0 ? (
        <p className="py-4 text-muted">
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
        <ol aria-label="Recommended tasks">
          {data.focus.map((item) => (
            <Row key={item.task.id} mark={item.slot} first={item.slot === 1}>
              <div className="min-w-0 flex-1">
                <h3 className="pr-9 font-medium break-words">{item.task.title}</h3>
                <details className="text-sm text-muted">
                  <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                    {shortReason(item)} <span className="underline underline-offset-2">Why?</span>
                  </summary>
                  <p className="mt-1 break-words text-ink">{reason(item, true)}</p>
                  <p className="mt-1 break-words">Project: {item.task.projectName}</p>
                </details>
              </div>
              {item.inPlan ? (
                <span title="In today's plan" className="absolute -top-1 right-0 flex size-7 items-center justify-center text-success">
                  <Symbol path="M5 12.5l4.5 4.5L19 7.5" />
                  <span className="sr-only">In today's plan</span>
                </span>
              ) : (
                <button
                  type="button"
                  title="Add to today's plan"
                  className="absolute -top-1 right-0 flex size-7 items-center justify-center rounded-full border border-control hover:border-accent hover:bg-raised disabled:opacity-50"
                  disabled={busy}
                  aria-label={`Add ${item.task.title} to today's plan`}
                  onClick={() => onAdd(item)}
                >
                  <Symbol path="M12 6v12M6 12h12" />
                </button>
              )}
            </Row>
          ))}
        </ol>
      )}
      <Trading tasks={data.attention.trading} />
      {data.focus.length > 0 && data.focus.length < 3 && (
        <p className="mt-3 text-xs text-muted">No other task is eligible.</p>
      )}
      {inactive > 0 && (
        <p className="mt-3 text-xs text-muted">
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

/**
 * Commitments only: trading never competes for focus, so it has no number and is outside the list.
 * "Needs attention" leaves trading out, so what is late must show here without opening the list.
 */
function Trading({ tasks }: { tasks: Task[] }) {
  const overdue = tasks.filter((task) => task.overdue).length
  const dueToday = tasks.filter((task) => task.dueToday).length

  return (
    <Row as="div" mark={<Symbol path="M4 17l6-6 4 4 6-8M15 7h5v5" />}>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className="font-medium">Trading</h3>
          {overdue > 0 && <Badge tone="red">{overdue} overdue</Badge>}
          {dueToday > 0 && <Badge tone="amber">{dueToday} due today</Badge>}
        </div>
        {tasks.length === 0 ? (
          <p className="text-sm text-muted">No open trading tasks.</p>
        ) : (
          <details className="text-sm text-muted">
            <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
              {tasks.length} open {tasks.length === 1 ? 'commitment' : 'commitments'}{' '}
              <span className="underline underline-offset-2">Show</span>
            </summary>
            <ul aria-label="Open trading tasks" className="mt-1 space-y-1 text-ink">
              {tasks.map((task) => (
                <li key={task.id} className="break-words">
                  {task.title}
                  {task.dueDate && <span className="text-muted"> · due {formatDueDate(task.dueDate)}</span>}{' '}
                  {task.overdue && <Badge tone="red">Overdue</Badge>}
                  {task.dueToday && <Badge tone="amber">Due today</Badge>}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </Row>
  )
}

interface RowProps {
  as?: 'li' | 'div'
  mark: React.ReactNode
  /** The server's first pick has a lit bar. Its number says the same without colour. */
  first?: boolean
  children: React.ReactNode
}

function Row({ as: Tag = 'li', mark, first = false, children }: RowProps) {
  return (
    <Tag className="relative mt-2.5 flex min-h-[3.3rem] items-start gap-3 pl-4">
      <span
        aria-hidden="true"
        className={`absolute inset-y-0 left-0 w-1 rounded-full ${first ? 'bg-accent shadow-[0_0_10px_var(--color-accent)]' : 'bg-line'}`}
      />
      <span className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-raised/70 text-lg text-title">
        {mark}
      </span>
      {children}
    </Tag>
  )
}

function Symbol({ path }: { path: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-4 fill-none stroke-current stroke-2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  )
}
