import { dashboard } from './test/dashboard.ts'
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import App from './App.tsx'
import { stubApi } from './test/projects.ts'

afterEach(() => {
  vi.unstubAllGlobals()
  window.location.hash = ''
})

const emptyDay = {
  date: '2026-01-15',
  today: '2026-01-15',
  planEditable: true,
  reviewEditable: true,
  outcomes: [],
  tasks: [],
  review: { accomplishments: null, blockers: null, lessons: null, unfinishedWork: null, reflections: null },
  planned: 0,
  completed: 0,
}

const routes = {
  'GET /api/dashboard': () => Response.json(dashboard()),
  'GET /actuator/health': () => Response.json({ status: 'UP' }),
  'GET /api/days/today': () => Response.json(emptyDay),
  'GET /api/days?from=2025-12-16&to=2026-01-15': () => Response.json([]),
  'GET /api/projects': () => Response.json([]),
  'GET /api/projects?status=ARCHIVED': () => Response.json([]),
  'GET /api/tasks?sort=DUE_DATE': () => Response.json([]),
}

test('shows that the backend is up', async () => {
  stubApi(routes)

  render(<App />)

  expect(await screen.findByText('Backend is up')).toBeInTheDocument()
})

test('shows that the backend is unreachable', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('connection refused')))

  render(<App />)

  expect(await screen.findByText('Backend is unreachable')).toBeInTheDocument()
})

test('starts on the dashboard and switches between the pages', async () => {
  stubApi(routes)

  render(<App />)
  expect(await screen.findByRole('heading', { name: /^Focus for Thu,? 15 Jan 2026$/ })).toBeInTheDocument()

  fireEvent.click(screen.getByRole('link', { name: 'Today' }))
  expect(await screen.findByRole('heading', { name: /^Today, Thu,? 15 Jan 2026$/ })).toBeInTheDocument()

  fireEvent.click(screen.getByRole('link', { name: 'History' }))
  expect(await screen.findByRole('heading', { name: 'History' })).toBeInTheDocument()

  fireEvent.click(screen.getByRole('link', { name: 'Projects' }))
  expect(await screen.findByRole('heading', { name: 'Projects' })).toBeInTheDocument()

  fireEvent.click(screen.getByRole('link', { name: 'Tasks' }))
  expect(await screen.findByRole('heading', { name: 'Tasks' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Tasks' })).toHaveAttribute('aria-current', 'page')
})
