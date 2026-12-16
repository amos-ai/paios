import { request } from './client.ts'
import type { Day } from './days.ts'
import type { Priority, ProjectCategory } from './projects.ts'
import type { Task } from './tasks.ts'

export type SlotRule = 'TOP_AREA' | 'URGENT_ELSEWHERE' | 'NEXT_IN_AREA' | 'SECONDARY_AREA' | 'FILL'

export interface FocusItem {
  /** 1 to 3 */
  slot: number
  slotRule: SlotRule
  task: Task
  /** Judged on the date asked about. */
  facts: {
    area: ProjectCategory
    projectPriority: Priority
    daysOverdue: number
    dueOnDate: boolean
  }
  inPlan: boolean
}

export interface Dashboard {
  today: string
  focus: FocusItem[]
  plan: { planned: number; completed: number; outcomesSet: number; outcomesAchieved: number }
  /** urgent is overdue or due today and not blocked. Trading tasks are only under trading. */
  attention: { urgent: Task[]; blocked: Task[]; trading: Task[] }
  areas: { category: ProjectCategory; open: number; urgent: number }[]
  notConsidered: { inactiveProjectTasks: number }
}

export function getDashboard() {
  return request<Dashboard>('/api/dashboard')
}

export function getFocus(date: string) {
  return request<{ date: string; items: FocusItem[] }>(`/api/focus?date=${date}`)
}

export function addTaskToDay(date: string, taskId: number) {
  return request<Day>(`/api/days/${date}/tasks`, 'POST', { taskId })
}
