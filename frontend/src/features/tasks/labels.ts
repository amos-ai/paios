import type { TaskSort, TaskStatus } from '../../api/tasks.ts'
import type { Tone } from '../../components/Badge.tsx'

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: 'To do',
  IN_PROGRESS: 'In progress',
  BLOCKED: 'Blocked',
  DONE: 'Done',
}

export const TASK_STATUS_TONES: Record<TaskStatus, Tone> = {
  TODO: 'blue',
  IN_PROGRESS: 'green',
  BLOCKED: 'amber',
  DONE: 'neutral',
}

export const SORT_LABELS: Record<TaskSort, string> = {
  DUE_DATE: 'Due date',
  PRIORITY: 'Priority',
  NEWEST: 'Newest',
  TITLE: 'Title',
  COMPLETED: 'Recently completed',
}

/** A due date has no time or zone, so format it in UTC to keep the same day everywhere. */
export function formatDueDate(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}
