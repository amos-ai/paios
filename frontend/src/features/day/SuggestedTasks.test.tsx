import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { focusItem } from '../../test/dashboard.ts'
import { day } from '../../test/days.ts'
import { stubApi } from '../../test/projects.ts'
import { task } from '../../test/tasks.ts'
import DayPage from './DayPage.tsx'

afterEach(() => vi.unstubAllGlobals())

const OPEN = 'GET /api/tasks?sort=PRIORITY'
const tomorrow = () => Response.json(day({ date: '2026-01-16' }))

test('suggests the picks for the day being planned and adds only to the draft', async () => {
  let sent: unknown
  stubApi({
    'GET /api/days/2026-01-16': tomorrow,
    [OPEN]: () => Response.json([task({ id: 2, title: 'Apply' })]),
    'GET /api/focus?date=2026-01-16': () =>
      Response.json({ date: '2026-01-16', items: [focusItem({ task: task({ id: 2, title: 'Apply' }) })] }),
    'PUT /api/days/2026-01-16/plan': (body) => {
      sent = body
      return Response.json(day())
    },
  })

  render(<DayPage date="2026-01-16" />)
  fireEvent.click(await screen.findByRole('button', { name: 'Edit plan' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Add suggested Apply' }))

  const chosen = screen.getByRole('list', { name: 'Chosen tasks' })
  expect(within(chosen).getByText('Apply')).toBeInTheDocument()
  expect(screen.queryByRole('list', { name: 'Suggested tasks' })).not.toBeInTheDocument()
  expect(sent).toBeUndefined()

  fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))
  await screen.findByRole('button', { name: 'Edit plan' })
  expect(sent).toEqual({ outcomes: ['', '', ''], taskIds: [2] })
})

test('does not add a task twice when it was also picked in the list', async () => {
  let sent: unknown
  stubApi({
    'GET /api/days/2026-01-16': tomorrow,
    [OPEN]: () => Response.json([task({ id: 2, title: 'Apply' })]),
    'GET /api/focus?date=2026-01-16': () =>
      Response.json({ date: '2026-01-16', items: [focusItem({ task: task({ id: 2, title: 'Apply' }) })] }),
    'PUT /api/days/2026-01-16/plan': (body) => {
      sent = body
      return Response.json(day())
    },
  })

  render(<DayPage date="2026-01-16" />)
  fireEvent.click(await screen.findByRole('button', { name: 'Edit plan' }))
  await screen.findByRole('option', { name: /^Apply/ })
  fireEvent.change(screen.getByLabelText('Add a task'), { target: { value: '2' } })
  fireEvent.click(await screen.findByRole('button', { name: 'Add suggested Apply' }))
  fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

  await screen.findByRole('button', { name: 'Edit plan' })
  expect(sent).toEqual({ outcomes: ['', '', ''], taskIds: [2] })
})

test('keeps the editor working when suggestions cannot be loaded', async () => {
  stubApi({
    'GET /api/days/2026-01-16': tomorrow,
    [OPEN]: () => Response.json([]),
    'GET /api/focus?date=2026-01-16': () => new Response('', { status: 500 }),
  })

  render(<DayPage date="2026-01-16" />)
  fireEvent.click(await screen.findByRole('button', { name: 'Edit plan' }))

  expect(await screen.findByText('Suggestions are not available right now.')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Save plan' })).toBeEnabled()
})
