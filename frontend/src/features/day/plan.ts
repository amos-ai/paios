import type { Day, DayItem } from '../../api/days.ts'
import type { Task } from '../../api/tasks.ts'

/** A task as the plan editor holds it. */
export interface PlanEntry {
  taskId: number
  title: string
  projectName: string
}

const MAX_TASKS = 50

export function toPlanEntry(task: Task): PlanEntry {
  return { taskId: task.id, title: task.title, projectName: task.projectName }
}

function toEntry(item: DayItem): PlanEntry {
  return { taskId: item.taskId!, title: item.title, projectName: item.projectName! }
}

/** The tasks of a saved plan. Deleted ones are history: the server keeps their rows by itself. */
export function planEntries(day: Day) {
  return day.tasks.filter((item) => !item.removed).map(toEntry)
}

/** The day's own plan, followed by what the previous day left unfinished and can still be planned. */
export function withCarried(day: Day, previous: Day) {
  const own = planEntries(day)
  const carried = previous.tasks
    .filter((item) => !item.removed && item.status !== 'DONE' && item.projectStatus !== 'ARCHIVED')
    .filter((item) => !own.some((entry) => entry.taskId === item.taskId))
    .map(toEntry)
  return [...own, ...carried].slice(0, MAX_TASKS)
}

/**
 * Fits a draft made for a day that has ended into the plan of the new day. What that plan
 * already holds stays. Outcomes go to their own position or the next free one.
 */
export function mergeDraft(into: Day, outcomes: string[], entries: PlanEntry[]) {
  const merged = [1, 2, 3].map((position) => into.outcomes.find((o) => o.position === position)?.text ?? '')
  const leftOut: string[] = []
  outcomes.forEach((text, index) => {
    if (!text.trim() || merged.includes(text)) return
    const free = merged[index] ? merged.indexOf('') : index
    if (free < 0) leftOut.push(text)
    else merged[free] = text
  })
  const own = planEntries(into)
  const added = entries.filter((entry) => !own.some((o) => o.taskId === entry.taskId))
  return { outcomes: merged, entries: [...own, ...added].slice(0, MAX_TASKS), leftOut }
}
