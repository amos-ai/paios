import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import App from './App.tsx'
import { stubApi } from './test/projects.ts'

afterEach(() => {
  vi.unstubAllGlobals()
  window.location.hash = ''
})

test('shows that the backend is up', async () => {
  stubApi({
    'GET /actuator/health': () => Response.json({ status: 'UP' }),
    'GET /api/projects': () => Response.json([]),
  })

  render(<App />)

  expect(await screen.findByText('Backend is up')).toBeInTheDocument()
})

test('shows that the backend is unreachable', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('connection refused')))

  render(<App />)

  expect(await screen.findByText('Backend is unreachable')).toBeInTheDocument()
})

test('switches between the projects and tasks pages', async () => {
  stubApi({
    'GET /actuator/health': () => Response.json({ status: 'UP' }),
    'GET /api/projects': () => Response.json([]),
    'GET /api/projects?status=ARCHIVED': () => Response.json([]),
    'GET /api/tasks?sort=DUE_DATE': () => Response.json([]),
  })

  render(<App />)
  expect(screen.getByRole('heading', { name: 'Projects' })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('link', { name: 'Tasks' }))

  expect(await screen.findByRole('heading', { name: 'Tasks' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Tasks' })).toHaveAttribute('aria-current', 'page')
})
