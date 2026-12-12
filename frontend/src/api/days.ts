import { request } from './client.ts'
import type { Priority, ProjectStatus } from './projects.ts'
import type { TaskStatus } from './tasks.ts'

export interface Outcome {
  /** 1 to 3 */
  position: number
  text: string
  achieved: boolean
}

/** A planned task. When removed is true the task was deleted and only its title remains. */
export interface DayItem {
  taskId: number | null
  title: string
  projectName: string | null
  projectStatus: ProjectStatus | null
  priority: Priority | null
  status: TaskStatus | null
  dueDate: string | null
  completedOnDay: boolean
  removed: boolean
}

export interface Review {
  accomplishments: string | null
  blockers: string | null
  lessons: string | null
  unfinishedWork: string | null
  reflections: string | null
}

export interface Day {
  date: string
  /** The server's date. The browser never decides what day it is. */
  today: string
  planEditable: boolean
  reviewEditable: boolean
  outcomes: Outcome[]
  tasks: DayItem[]
  review: Review
  planned: number
  completed: number
}

export interface DaySummary {
  date: string
  planned: number
  completed: number
  outcomesSet: number
  outcomesAchieved: number
  reviewed: boolean
}

export interface PlanInput {
  /** By position. An empty string leaves that position empty. */
  outcomes: string[]
  /** In plan order. */
  taskIds: number[]
}

export function getToday() {
  return request<Day>('/api/days/today')
}

export function getDay(date: string) {
  return request<Day>(`/api/days/${date}`)
}

export function savePlan(date: string, plan: PlanInput) {
  return request<Day>(`/api/days/${date}/plan`, 'PUT', plan)
}

export function saveReview(date: string, review: Review) {
  return request<Day>(`/api/days/${date}/review`, 'PUT', review)
}

export function setAchieved(date: string, position: number, achieved: boolean) {
  return request<Day>(`/api/days/${date}/outcomes/${position}`, 'PUT', { achieved })
}

export function getHistory(from: string, to: string) {
  return request<DaySummary[]>(`/api/days?from=${from}&to=${to}`)
}
