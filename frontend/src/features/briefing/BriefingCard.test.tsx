import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { briefing } from '../../test/briefings.ts'
import BriefingCard from './BriefingCard.tsx'

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())

const two = [
  { taskId: 7, title: 'Send the offer', reason: 'It is late.', nextAction: 'Check the price.' },
  { taskId: 3, title: 'Write CV', reason: 'It is next.', nextAction: 'Open the file.' },
]

test('shows every part in the given order, and says who wrote it', () => {
  render(
    <BriefingCard
      briefing={briefing({ focus: two, risks: ['You may run out of time.'], concerns: ['The CV is due sooner.'] })}
      today="2026-01-15"
      focusIds={[7, 3]}
    />,
  )

  const card = within(screen.getByRole('region', { name: 'AI briefing' }))
  expect(card.getByText('A short day.')).toBeInTheDocument()
  const tasks = within(card.getByRole('list', { name: 'Briefing on each task' })).getAllByRole('listitem')
  expect(tasks.map((item) => item.textContent)).toEqual([
    '1. Send the offerIt is late.Next step: Check the price.',
    '2. Write CVIt is next.Next step: Open the file.',
  ])
  expect(card.getByText('You may run out of time.')).toBeInTheDocument()
  expect(card.getByText('The CV is due sooner.')).toBeInTheDocument()
  expect(card.getByText(/Written by AI, can be wrong/)).toBeInTheDocument()
  expect(card.queryByText(/has changed|not today/)).not.toBeInTheDocument()
})

test('stays minimized after a reload, until there is a new briefing', () => {
  const card = (id: number) => <BriefingCard briefing={briefing({ id })} today="2026-01-15" focusIds={[1]} />
  const { unmount } = render(card(1))
  fireEvent.click(screen.getByRole('button', { name: 'Minimize AI briefing' }))
  expect(screen.queryByText('A short day.')).not.toBeInTheDocument()
  unmount()

  const { rerender } = render(card(1))
  expect(screen.queryByText('A short day.')).not.toBeInTheDocument()
  rerender(card(2))
  expect(screen.getByText('A short day.')).toBeInTheDocument()

  rerender(card(1))
  fireEvent.click(screen.getByRole('button', { name: 'Expand AI briefing' }))
  expect(screen.getByText('A short day.')).toBeInTheDocument()
})

test('works when the browser refuses storage', () => {
  vi.stubGlobal('localStorage', undefined)
  render(<BriefingCard briefing={briefing()} today="2026-01-15" focusIds={[1]} />)

  fireEvent.click(screen.getByRole('button', { name: 'Minimize AI briefing' }))

  expect(screen.queryByText('A short day.')).not.toBeInTheDocument()
})

test('leaves out empty risks and doubts', () => {
  render(<BriefingCard briefing={briefing()} today="2026-01-15" focusIds={[1]} />)

  expect(screen.queryByRole('heading', { name: 'Risks' })).not.toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'Doubts about the order' })).not.toBeInTheDocument()
})

test.each([
  ['another task', [7, 4]],
  ['another order', [3, 7]],
  ['fewer tasks', [7]],
])('says that the focus has changed: %s', (_, focusIds) => {
  render(<BriefingCard briefing={briefing({ focus: two })} today="2026-01-15" focusIds={focusIds} />)

  expect(screen.getByText('Your focus has changed since this briefing.')).toBeInTheDocument()
})

test('says when it is from an earlier day', () => {
  render(<BriefingCard briefing={briefing()} today="2026-01-16" focusIds={[1]} />)

  expect(screen.getByText('This briefing is from 15 Jan 2026, not today.')).toBeInTheDocument()
})

test('shows what the AI wrote as plain text', () => {
  const summary = '<img src=x onerror=alert(1)> [click](https://example.com)'
  const { container } = render(<BriefingCard briefing={briefing({ summary })} today="2026-01-15" focusIds={[1]} />)

  expect(screen.getByText(summary)).toBeInTheDocument()
  expect(container.querySelector('img, a')).toBeNull()
})
