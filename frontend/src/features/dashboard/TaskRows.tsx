import type { Task } from '../../api/tasks.ts'
import Badge from '../../components/Badge.tsx'
import { formatDueDate } from '../tasks/labels.ts'

interface Props {
  label: string
  tasks: Task[]
  /** Shown instead of the list when there are no tasks. */
  empty?: string
}

export default function TaskRows({ label, tasks, empty }: Props) {
  if (tasks.length === 0) return <p className="text-sm text-muted">{empty}</p>

  return (
    <div>
      <h3 className="text-sm text-muted">{label}</h3>
      <ul aria-label={label} className="divide-y divide-line">
        {tasks.map((task) => (
          <li key={task.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2">
            <span className="min-w-0 break-words">
              {task.title} <span className="text-sm text-muted">· {task.projectName}</span>
            </span>
            {task.dueDate && (
              <span className="text-sm text-muted">
                {task.overdue && <Badge tone="red">Overdue</Badge>} Due {formatDueDate(task.dueDate)}
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
