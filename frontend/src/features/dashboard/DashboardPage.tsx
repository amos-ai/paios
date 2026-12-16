import { useState } from 'react'
import { addTaskToDay, getDashboard, type Dashboard, type FocusItem } from '../../api/dashboard.ts'
import type { Task } from '../../api/tasks.ts'
import Badge from '../../components/Badge.tsx'
import { BUTTON } from '../../components/styles.ts'
import { formatDay } from '../../dates.ts'
import { useLoad } from '../../hooks/useLoad.ts'
import { CATEGORY_LABELS } from '../projects/labels.ts'
import { formatDueDate } from '../tasks/labels.ts'
import { reason } from './reasons.ts'

export default function DashboardPage() {
  const { data, error, reload } = useLoad(getDashboard)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  async function add(item: FocusItem, today: string) {
    setBusy(true)
    setActionError(null)
    try {
      await addTaskToDay(today, item.task.id)
    } catch (e) {
      setActionError(`Could not add ${item.task.title}: ${(e as Error).message}`)
    } finally {
      // Also after a failure: the date or the task may have changed meanwhile.
      reload()
      setBusy(false)
    }
  }

  if (error) {
    return (
      <div role="alert" className="mt-8 text-sm text-red-700">
        Could not load the dashboard: {error}{' '}
        <button type="button" className="underline" onClick={reload}>
          Try again
        </button>
      </div>
    )
  }
  if (!data) return <p className="mt-8 text-slate-600">Loading the dashboard…</p>

  const { plan } = data

  return (
    <div className="mt-8 space-y-8">
      <section aria-labelledby="focus-heading">
        <h2 id="focus-heading" className="text-xl font-semibold">
          Focus for {formatDay(data.today)}
        </h2>
        {actionError && (
          <p role="alert" className="mt-2 text-sm text-red-700">
            {actionError}
          </p>
        )}
        <Focus data={data} busy={busy} onAdd={(item) => add(item, data.today)} />
      </section>

      <Section title="Today's plan">
        <p>
          {plan.planned === 0 ? 'No tasks planned yet.' : `${plan.completed} of ${plan.planned} tasks done.`}
          {plan.outcomesSet > 0 && ` ${plan.outcomesAchieved} of ${plan.outcomesSet} outcomes achieved.`}{' '}
          <a className="underline" href="#today">
            Open today
          </a>
        </p>
      </Section>

      <Section title="Needs attention">
        <TaskRows label="Overdue or due today" tasks={data.attention.urgent} empty="Nothing overdue or due today." />
        {data.attention.blocked.length > 0 && <TaskRows label="Blocked" tasks={data.attention.blocked} />}
      </Section>

      <Section title="Trading commitments">
        <TaskRows label="Open trading tasks" tasks={data.attention.trading} empty="No open trading tasks." />
      </Section>

      <Section title="Open tasks by area">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {data.areas.map((area) => (
            <div key={area.category} className="rounded-lg border border-slate-200 p-3">
              <dt className="text-sm text-slate-600">{CATEGORY_LABELS[area.category]}</dt>
              <dd>
                <span className="block text-2xl font-semibold">{area.open}</span>
                {area.urgent > 0 && <span className="text-sm text-slate-600">{area.urgent} overdue or due</span>}
              </dd>
            </div>
          ))}
        </dl>
      </Section>
    </div>
  )
}

function Focus({ data, busy, onAdd }: { data: Dashboard; busy: boolean; onAdd: (item: FocusItem) => void }) {
  const open = data.areas.reduce((sum, area) => sum + area.open, 0)
  const inactive = data.notConsidered.inactiveProjectTasks

  return (
    <div className="mt-2 space-y-2">
      {data.focus.length === 0 ? (
        <p className="text-slate-600">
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
            <li key={item.task.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-slate-300 p-3">
              <div className="min-w-0 flex-1 basis-64">
                <h3 className="font-semibold break-words">
                  {item.slot}. {item.task.title}
                </h3>
                <p className="text-sm break-words text-slate-600">{item.task.projectName}</p>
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
        <p className="text-sm text-slate-600">No other task is eligible.</p>
      )}
      {inactive > 0 && (
        <p className="text-sm text-slate-600">
          {inactive === 1 ? '1 open task is' : `${inactive} open tasks are`} not recommended because the project is not
          active.{' '}
          <a className="underline" href="#projects">
            See projects
          </a>
        </p>
      )}
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="space-y-2">
      <h2 className="font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function TaskRows({ label, tasks, empty }: { label: string; tasks: Task[]; empty?: string }) {
  if (tasks.length === 0) return <p className="text-slate-600">{empty}</p>

  return (
    <div>
      <h3 className="text-sm text-slate-600">{label}</h3>
      <ul aria-label={label} className="divide-y divide-slate-200 rounded-lg border border-slate-200">
        {tasks.map((task) => (
          <li key={task.id} className="flex flex-wrap items-center justify-between gap-2 p-2">
            <span className="min-w-0 break-words">
              {task.title} <span className="text-sm text-slate-600">· {task.projectName}</span>
            </span>
            {task.dueDate && (
              <span className="text-sm text-slate-600">
                {task.overdue && <Badge tone="red">Overdue</Badge>} Due {formatDueDate(task.dueDate)}
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
