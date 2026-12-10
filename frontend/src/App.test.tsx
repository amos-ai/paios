import { render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import App from './App.tsx'

afterEach(() => vi.unstubAllGlobals())

test('shows that the backend is up', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ status: 'UP' })))

  render(<App />)

  expect(await screen.findByText('Backend is up')).toBeInTheDocument()
})

test('shows that the backend is unreachable', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('connection refused')))

  render(<App />)

  expect(await screen.findByText('Backend is unreachable')).toBeInTheDocument()
})
