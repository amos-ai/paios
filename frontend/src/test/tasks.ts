import type { Task } from '../api/tasks.ts'

export function task(overrides: Partial<Task> = {}): Task {
  return {
    id: 1,
    projectId: 1,
    projectName: 'Portfolio',
    projectStatus: 'ACTIVE',
    title: 'Write CV',
    description: null,
    priority: 'HIGH',
    status: 'TODO',
    dueDate: null,
    overdue: false,
    dueToday: false,
    completedAt: null,
    createdAt: '2026-01-15T10:00:00Z',
    updatedAt: '2026-01-15T10:00:00Z',
    ...overrides,
  }
}
