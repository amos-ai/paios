import type { Dashboard } from '../../api/dashboard.ts'
import type { Task } from '../../api/tasks.ts'
import { toTop } from '../../scroll.ts'
import Panel from './Panel.tsx'
import TaskRows from './TaskRows.tsx'

/** More than this belongs on the Tasks page. */
const SHOWN = 3

/** Soonest first and undated last, which is the server's order. Merging the lists needs it again. */
function byDueDate(a: Task, b: Task) {
  return (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999')
}

interface Props {
  attention: Dashboard['attention']
  /** The server's date. */
  today: string
  /** Every open task, soonest due first. Undefined until loaded. */
  openTasks?: Task[]
  /** The open tasks could not be loaded. The rest of the card still works. */
  openTasksFailed: boolean
}

export default function AttentionPanel({ attention, today, openTasks, openTasksFailed }: Props) {
  // Trading is never recommended as focus, but a late commitment still needs attention.
  const tradingIds = new Set(attention.trading.map((task) => task.id))
  const blockedTrading = attention.trading.filter((task) => task.status === 'BLOCKED')
  const lateTrading = attention.trading.filter((task) => (task.overdue || task.dueToday) && task.status !== 'BLOCKED')
  const urgent = [...attention.urgent, ...lateTrading].sort(byDueDate)
  const blocked = [...attention.blocked, ...blockedTrading].sort(byDueDate)
  // A late blocked task is in the blocked list, so "nothing overdue" above it would be untrue.
  const blockedLate = blocked.some((task) => task.overdue || task.dueToday)

  const upcoming = openTasks
    ?.filter((task) => task.dueDate && task.dueDate > today && task.status !== 'BLOCKED')
    .slice(0, SHOWN)

  return (
    <Panel
      title="Needs attention"
      icon="M4 6h16v14H4zM4 10.5h16M8 3v4M16 3v4M8 14h.01M12 14h.01M16 14h.01"
      aside={
        <a href="#tasks" onClick={toTop} aria-label="View all tasks" className="inline-block py-0.5 text-accent hover:underline">
          View all <span aria-hidden="true">→</span>
        </a>
      }
    >
      {/* Beside other cards a long list scrolls, so it cannot stretch them. Focusable, so the keyboard can scroll it. */}
      <div role="group" aria-label="Tasks by date" tabIndex={0} className="-m-1 space-y-4 p-1 md:max-h-64 md:overflow-y-auto">
        {(urgent.length > 0 || !blockedLate) && (
          <TaskRows
            label="Overdue or due today"
            tasks={urgent}
            tradingIds={tradingIds}
            empty="Nothing overdue or due today."
          />
        )}
        {blocked.length > 0 && <TaskRows label="Blocked" tasks={blocked} tradingIds={tradingIds} />}
        {upcoming && upcoming.length > 0 && <TaskRows label="Coming up" tasks={upcoming} tradingIds={tradingIds} />}
        {openTasksFailed && <p className="text-sm text-muted">Coming tasks are not available right now.</p>}
      </div>
    </Panel>
  )
}
