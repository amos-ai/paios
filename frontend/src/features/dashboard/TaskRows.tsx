import type { Task } from '../../api/tasks.ts'
import Badge from '../../components/Badge.tsx'
import { formatDueDate } from '../tasks/labels.ts'

interface Props {
  label: string
  tasks: Task[]
  /** The tasks to label as trading. */
  tradingIds: Set<number>
  /** Shown instead of the list when there are no tasks. */
  empty?: string
}

/** Tasks along a line, each with its due date first. */
export default function TaskRows({ label, tasks, tradingIds, empty }: Props) {
  if (tasks.length === 0) return <p className="text-sm text-muted">{empty}</p>

  return (
    <div>
      <h3 className="text-sm text-muted">{label}</h3>
      <ul aria-label={label} className="mt-2 ml-1 space-y-3 border-l border-line">
        {tasks.map((task) => (
          <li key={task.id} className="relative pl-5">
            <span aria-hidden="true" className="absolute top-1.5 -left-[5px] size-2.5 rounded-full bg-accent shadow-[0_0_8px_var(--color-accent)]" />
            {task.dueDate && (
              <p className="flex flex-wrap items-center gap-2 text-sm text-accent">
                {task.dueToday ? 'Today' : `Due ${formatDueDate(task.dueDate)}`} {task.overdue && <Badge tone="red">Overdue</Badge>}
              </p>
            )}
            <p className="break-words">
              {task.title} <span className="text-sm text-muted">· {task.projectName}</span>{' '}
              {tradingIds.has(task.id) && <Badge tone="neutral">Trading</Badge>}
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}
