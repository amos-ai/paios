import { request } from './client.ts'

// Keep these in step with the backend enums.
export const CATEGORIES = ['SOFTWARE_ENGINEERING', 'WEBSITE_BUSINESS', 'RESTOS', 'TRADING'] as const
export const PRIORITIES = ['HIGH', 'MEDIUM', 'LOW'] as const
export const STATUSES = ['PLANNED', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'ARCHIVED'] as const

export type ProjectCategory = (typeof CATEGORIES)[number]
export type Priority = (typeof PRIORITIES)[number]
export type ProjectStatus = (typeof STATUSES)[number]

export interface ProjectInput {
  name: string
  category: ProjectCategory
  priority: Priority
  status: ProjectStatus
  objective: string | null
}

export interface Project extends ProjectInput {
  id: number
  createdAt: string
  updatedAt: string
}

/** With no status, the backend leaves out archived projects. */
export function listProjects(status?: ProjectStatus) {
  return request<Project[]>(status ? `/api/projects?status=${status}` : '/api/projects')
}

export function createProject(input: ProjectInput) {
  return request<Project>('/api/projects', 'POST', input)
}

export function updateProject(id: number, input: ProjectInput) {
  return request<Project>(`/api/projects/${id}`, 'PUT', input)
}

export function archiveProject(id: number) {
  return request<Project>(`/api/projects/${id}/archive`, 'PUT')
}

/** Refused with 409 while the project still has tasks. */
export function deleteProject(id: number) {
  return request<void>(`/api/projects/${id}`, 'DELETE')
}
