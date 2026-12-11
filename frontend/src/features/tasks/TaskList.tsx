import { TASK_STATUSES, type Task, type TaskStatus } from '../../api/tasks.ts'
import Badge from '../../components/Badge.tsx'
import { PRIORITY_LABELS, PRIORITY_TONES } from '../../components/priority.ts'
import { BUTTON } from '../../components/styles.ts'
import { TASK_STATUS_LABELS, TASK_STATUS_TONES, formatDueDate } from './labels.ts'

interface Props {
  tasks: Task[]
  /** The task currently being changed, if any. */
  busyId: number | null
  onStatus: (task: Task, status: TaskStatus) => void
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
}

export default function TaskList({ tasks, busyId, onStatus, onEdit, onDelete }: Props) {
  return (
    <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200">
      {tasks.map((task) => (
        <li key={task.id} className="p-4">
          <h3 className="font-medium break-words">{task.title}</h3>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600">
            <span className="break-all">
              {task.projectName}
              {task.projectStatus === 'ARCHIVED' && ' (archived)'}
            </span>
            <Badge tone={PRIORITY_TONES[task.priority]}>{PRIORITY_LABELS[task.priority]} priority</Badge>
            <Badge tone={TASK_STATUS_TONES[task.status]}>{TASK_STATUS_LABELS[task.status]}</Badge>
            {task.dueDate && <span>Due {formatDueDate(task.dueDate)}</span>}
            {task.overdue && <Badge tone="red">Overdue</Badge>}
            {task.dueToday && <Badge tone="amber">Due today</Badge>}
            {task.completedAt && (
              <span>Completed {new Date(task.completedAt).toLocaleDateString('en-GB', { dateStyle: 'medium' })}</span>
            )}
          </p>
          {task.description && (
            <p className="mt-2 text-sm break-words whitespace-pre-line text-slate-700">{task.description}</p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className={BUTTON}
              aria-label={`${task.status === 'DONE' ? 'Reopen' : 'Complete'} ${task.title}`}
              disabled={busyId === task.id}
              onClick={() => onStatus(task, task.status === 'DONE' ? 'TODO' : 'DONE')}
            >
              {task.status === 'DONE' ? 'Reopen' : 'Complete'}
            </button>
            <select
              className={BUTTON}
              aria-label={`Status of ${task.title}`}
              value={task.status}
              disabled={busyId === task.id}
              onChange={(e) => onStatus(task, e.target.value as TaskStatus)}
            >
              {TASK_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {TASK_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
            <button type="button" className={BUTTON} aria-label={`Edit ${task.title}`} onClick={() => onEdit(task)}>
              Edit
            </button>
            <button
              type="button"
              className={`${BUTTON} text-red-700`}
              aria-label={`Delete ${task.title}`}
              disabled={busyId === task.id}
              onClick={() => onDelete(task)}
            >
              Delete
            </button>
          </div>
        </li>
      ))}
    </ul>
  )
}
