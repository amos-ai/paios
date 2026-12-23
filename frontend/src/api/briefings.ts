import { request } from './client.ts'

export interface Briefing {
  id: number
  /** The day it was written for. */
  date: string
  createdAt: string
  model: string
  summary: string
  /** The server's picks in the server's order, with the titles they had then. The AI wrote only the reasons and actions. */
  focus: { taskId: number; title: string; reason: string; nextAction: string }[]
  risks: string[]
  concerns: string[]
}

export interface LatestBriefing {
  today: string
  /** Whether the server has an API key. */
  configured: boolean
  remainingToday: number
  /** The newest one, which may be from an earlier day. */
  briefing: Briefing | null
}

export function getLatestBriefing() {
  return request<LatestBriefing>('/api/briefings/latest')
}

/** Longer than the server's own worst case: two attempts of 90 seconds and a short wait. */
const TIMEOUT = 240_000

/** Sends task data to the AI provider, so call it only when the user asks. The server insists on a JSON body. */
export function generateBriefing() {
  return request<Briefing>('/api/briefings', 'POST', {}, TIMEOUT)
}
