import { vi } from 'vitest'
import type { Project } from '../api/projects.ts'

export function project(overrides: Partial<Project> = {}): Project {
  return {
    id: 1,
    name: 'Portfolio',
    category: 'SOFTWARE_ENGINEERING',
    priority: 'HIGH',
    status: 'ACTIVE',
    objective: null,
    createdAt: '2026-01-15T10:00:00Z',
    updatedAt: '2026-01-15T10:00:00Z',
    ...overrides,
  }
}

type Handler = (body: unknown) => Response | Promise<Response>

/** Replaces fetch with one reply per "METHOD /path". An unexpected request fails the call. */
export function stubApi(routes: Record<string, Handler>) {
  const fetch = vi.fn(async (path: string, init: RequestInit = {}) => {
    const key = `${init.method ?? 'GET'} ${path}`
    const handler = routes[key]
    if (!handler) throw new Error(`Unexpected request: ${key}`)
    return handler(init.body ? JSON.parse(init.body as string) : undefined)
  })
  vi.stubGlobal('fetch', fetch)
  return fetch
}
