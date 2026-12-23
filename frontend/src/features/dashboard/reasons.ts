import type { FocusItem, SlotRule } from '../../api/dashboard.ts'
import { CATEGORY_LABELS } from '../projects/labels.ts'

const LEADS: Record<SlotRule, (area: string) => string> = {
  TOP_AREA: (area) => `Top ${area} task`,
  URGENT_ELSEWHERE: (area) => `Urgent ${area} task`,
  NEXT_IN_AREA: (area) => `Next ${area} task`,
  SECONDARY_AREA: (area) => `Slot kept for ${area}`,
  FILL: (area) => `Next by area order, ${area}`,
}

const days = (count: number) => `${count} ${count === 1 ? 'day' : 'days'}`

/** What fits on one line: why the task is urgent today, or its area. */
export function shortReason({ facts }: FocusItem) {
  if (facts.daysOverdue > 0) return `Overdue by ${days(facts.daysOverdue)}.`
  return facts.dueOnDate ? 'Due today.' : `${CATEGORY_LABELS[facts.area]}.`
}

/** Puts the facts the server sent into one sentence. isToday says which day they were judged on. */
export function reason({ slotRule, task, facts }: FocusItem, isToday: boolean) {
  const details = [
    facts.daysOverdue > 0 && `overdue by ${days(facts.daysOverdue)}`,
    facts.dueOnDate && (isToday ? 'due today' : 'due that day'),
    facts.projectPriority === 'HIGH' && 'high-priority project',
    `${task.priority.toLowerCase()} priority task`,
    task.status === 'IN_PROGRESS' && 'already in progress',
  ].filter(Boolean)
  return `${LEADS[slotRule](CATEGORY_LABELS[facts.area])}: ${details.join(', ')}.`
}
