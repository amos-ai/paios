import type { Priority } from '../../api/projects.ts'
import { TASK_STATUSES, type TaskQuery, type TaskSort, type TaskStatus } from '../../api/tasks.ts'

export interface Filters {
  projectId: string
  status: TaskStatus | 'OPEN' | 'ALL'
  priority: Priority | ''
  sort: TaskSort
}

export const DEFAULT_FILTERS: Filters = { projectId: '', status: 'OPEN', priority: '', sort: 'DUE_DATE' }

export function toQuery({ projectId, status, priority, sort }: Filters): TaskQuery {
  return {
    projectId: projectId ? Number(projectId) : undefined,
    // The backend returns open tasks when no status is sent.
    statuses: status === 'OPEN' ? [] : status === 'ALL' ? TASK_STATUSES : [status],
    priority: priority || undefined,
    sort,
  }
}
