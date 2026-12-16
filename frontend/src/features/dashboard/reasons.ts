import type { FocusItem, SlotRule } from '../../api/dashboard.ts'
import { CATEGORY_LABELS } from '../projects/labels.ts'

const LEADS: Record<SlotRule, (area: string) => string> = {
  TOP_AREA: (area) => `Top ${area} task`,
  URGENT_ELSEWHERE: (area) => `Urgent ${area} task`,
  NEXT_IN_AREA: (area) => `Next ${area} task`,
  SECONDARY_AREA: (area) => `Slot kept for ${area}`,
  FILL: (area) => `Next by area order, ${area}`,
}

/** Puts the facts the server sent into one sentence. isToday says which day they were judged on. */
export function reason({ slotRule, task, facts }: FocusItem, isToday: boolean) {
  const details = [
    facts.daysOverdue > 0 && `overdue by ${facts.daysOverdue} ${facts.daysOverdue === 1 ? 'day' : 'days'}`,
    facts.dueOnDate && (isToday ? 'due today' : 'due that day'),
    facts.projectPriority === 'HIGH' && 'high-priority project',
    `${task.priority.toLowerCase()} priority task`,
    task.status === 'IN_PROGRESS' && 'already in progress',
  ].filter(Boolean)
  return `${LEADS[slotRule](CATEGORY_LABELS[facts.area])}: ${details.join(', ')}.`
}
