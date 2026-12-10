import { render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import App from './App.tsx'
import { stubApi } from './test/projects.ts'

afterEach(() => vi.unstubAllGlobals())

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
