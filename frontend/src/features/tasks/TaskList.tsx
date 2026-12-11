import type { Task } from '../../api/tasks.ts'
import Badge from '../../components/Badge.tsx'
import { PRIORITY_LABELS, PRIORITY_TONES } from '../../components/priority.ts'
import { TASK_STATUS_LABELS, TASK_STATUS_TONES, formatDueDate } from './labels.ts'

export default function TaskList({ tasks }: { tasks: Task[] }) {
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
        </li>
      ))}
    </ul>
  )
}
