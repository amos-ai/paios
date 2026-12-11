import type { Day, DayItem } from '../api/days.ts'

export function item(overrides: Partial<DayItem> = {}): DayItem {
  return {
    taskId: 1,
    title: 'Write CV',
    projectName: 'Portfolio',
    projectStatus: 'ACTIVE',
    priority: 'HIGH',
    status: 'TODO',
    dueDate: null,
    completedOnDay: false,
    removed: false,
    ...overrides,
  }
}

/** Today by default. The counts follow the tasks. */
export function day(overrides: Partial<Day> = {}): Day {
  const date = overrides.date ?? '2026-01-15'
  const today = overrides.today ?? '2026-01-15'
  const tasks = overrides.tasks ?? []
  return {
    date,
    today,
    planEditable: date >= today,
    reviewEditable: date <= today,
    outcomes: [],
    tasks,
    review: { accomplishments: null, blockers: null, lessons: null, unfinishedWork: null, reflections: null },
    planned: tasks.length,
    completed: tasks.filter((t) => t.completedOnDay).length,
    ...overrides,
  }
}
