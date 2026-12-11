import { request } from './client.ts'
import type { Priority, ProjectStatus } from './projects.ts'

// Keep these in step with the backend enums.
export const TASK_STATUSES = ['TODO', 'IN_PROGRESS', 'BLOCKED', 'DONE'] as const
export const TASK_SORTS = ['DUE_DATE', 'PRIORITY', 'NEWEST', 'TITLE', 'COMPLETED'] as const

export type TaskStatus = (typeof TASK_STATUSES)[number]
export type TaskSort = (typeof TASK_SORTS)[number]

export interface TaskInput {
  projectId: number
  title: string
  description: string | null
  priority: Priority
  status: TaskStatus
  /** YYYY-MM-DD */
  dueDate: string | null
}

export interface Task extends TaskInput {
  id: number
  projectName: string
  projectStatus: ProjectStatus
  overdue: boolean
  dueToday: boolean
  completedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface TaskQuery {
  projectId?: number
  /** Leave empty for open tasks only. */
  statuses?: readonly TaskStatus[]
  priority?: Priority
  sort: TaskSort
}

export function listTasks({ projectId, statuses = [], priority, sort }: TaskQuery) {
  const query = new URLSearchParams()
  if (projectId !== undefined) query.set('projectId', String(projectId))
  statuses.forEach((status) => query.append('status', status))
  if (priority) query.set('priority', priority)
  query.set('sort', sort)
  return request<Task[]>(`/api/tasks?${query}`)
}

export function createTask(input: TaskInput) {
  return request<Task>('/api/tasks', 'POST', input)
}

export function updateTask(id: number, input: TaskInput) {
  return request<Task>(`/api/tasks/${id}`, 'PUT', input)
}

export function setTaskStatus(id: number, status: TaskStatus) {
  return request<Task>(`/api/tasks/${id}/status`, 'PATCH', { status })
}

export function deleteTask(id: number) {
  return request<void>(`/api/tasks/${id}`, 'DELETE')
}
