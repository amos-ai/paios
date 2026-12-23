import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { BackendStatus } from '../../hooks/useBackendStatus.ts'
import { briefingState } from '../../test/briefings.ts'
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
])('says in words that it is %s, and that AI does not choose the focus', (status, headline) => {
  const { container } = render(<AssistantPanel status={status} briefing={briefingState()} />)

  expect(screen.getByRole('region', { name: 'Assistant' })).toHaveTextContent(headline)
  expect(screen.getByText('Focus is chosen by fixed rules, not by AI.')).toBeInTheDocument()
  // The drawings repeat the state as decoration, so screen readers skip them.
  container.querySelectorAll('svg').forEach((svg) => expect(svg).toHaveAttribute('aria-hidden', 'true'))
})

test('the orb thinks only while a briefing is being written', () => {
  const { container, rerender } = render(<AssistantPanel status="online" briefing={briefingState()} />)
  expect(container.querySelector('[data-state]')).toHaveAttribute('data-state', 'idle')

  rerender(<AssistantPanel status="online" briefing={briefingState({ generating: true })} />)
  expect(container.querySelector('[data-state]')).toHaveAttribute('data-state', 'thinking')
})

test('shows that commands do not work yet', () => {
  render(<AssistantPanel status="online" briefing={briefingState()} />)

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
  render(<AssistantPanel status="online" briefing={briefingState()} />)
  expect(screen.getByText('Good morning')).toBeInTheDocument()

  act(() => vi.advanceTimersByTime(60_000))

  expect(screen.getByText('Good afternoon')).toBeInTheDocument()
})

test('greets by name only when one is set', () => {
  vi.stubEnv('VITE_USER_NAME', 'Sam')
  render(<AssistantPanel status="online" briefing={briefingState()} />)

  expect(screen.getByText(/^Good (morning|afternoon|evening), Sam$/)).toBeInTheDocument()
})
