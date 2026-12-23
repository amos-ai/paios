import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { BackendStatus } from '../../hooks/useBackendStatus.ts'
import AssistantPanel from './AssistantPanel.tsx'
import { greeting } from './greeting.ts'

beforeEach(() => vi.stubEnv('VITE_USER_NAME', ''))
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

test.each<[BackendStatus, RegExp]>([
  ['checking', /Connecting…/],
  ['online', /Good (morning|afternoon|evening)/],
  ['unreachable', /Systems offline/],
])('says in words that it is %s, and never claims an AI', (status, headline) => {
  const { container } = render(<AssistantPanel status={status} />)

  expect(screen.getByRole('region', { name: 'Assistant' })).toHaveTextContent(headline)
  expect(screen.getByText(/AI briefing: not available yet\./)).toBeInTheDocument()
  // The drawings repeat the state as decoration, so screen readers skip them.
  container.querySelectorAll('svg').forEach((svg) => expect(svg).toHaveAttribute('aria-hidden', 'true'))
})

test('shows that commands do not work yet', () => {
  render(<AssistantPanel status="online" />)

  const input = screen.getByRole('textbox', { name: 'Command' })
  expect(input).toBeDisabled()
  expect(input).toHaveAccessibleDescription(/Commands are not available yet/)
})

test('greets by the hour', () => {
  expect([4, 5, 11, 12, 17, 18].map(greeting)).toEqual([
    'Good evening',
    'Good morning',
    'Good morning',
    'Good afternoon',
    'Good afternoon',
    'Good evening',
  ])
})

test('keeps the greeting right in a tab that stays open', () => {
  vi.useFakeTimers({ now: new Date(2026, 0, 15, 11, 59, 30) })
  render(<AssistantPanel status="online" />)
  expect(screen.getByText('Good morning')).toBeInTheDocument()

  act(() => vi.advanceTimersByTime(60_000))

  expect(screen.getByText('Good afternoon')).toBeInTheDocument()
})

test('greets by name only when one is set', () => {
  vi.stubEnv('VITE_USER_NAME', 'Sam')
  render(<AssistantPanel status="online" />)

  expect(screen.getByText(/^Good (morning|afternoon|evening), Sam$/)).toBeInTheDocument()
})
