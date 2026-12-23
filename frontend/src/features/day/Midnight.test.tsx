import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { day, item } from '../../test/days.ts'
import { stubApi } from '../../test/projects.ts'
import { task } from '../../test/tasks.ts'
import DayPage from './DayPage.tsx'

afterEach(() => {
  vi.unstubAllGlobals()
  window.location.hash = ''
})

const OPEN = 'GET /api/tasks?sort=PRIORITY'
const refused = () => Response.json({ detail: 'Past plans cannot be changed' }, { status: 409 })
const outcome = (position: number, text: string) => ({ position, text, achieved: false })

test('moves a draft to the new day without overwriting what is already there', async () => {
  let midnight = false
  let sent: unknown
  stubApi({
    'GET /api/days/today': () =>
      Response.json(
        midnight
          ? day({
              date: '2026-01-16',
              today: '2026-01-16',
              outcomes: [outcome(1, 'Planned yesterday')],
              tasks: [item({ taskId: 9, title: 'Already there' })],
            })
          : day(),
      ),
    [OPEN]: () => Response.json([task({ id: 2, title: 'Apply' })]),
    'PUT /api/days/2026-01-15/plan': () => {
      midnight = true
      return refused()
    },
    'PUT /api/days/2026-01-16/plan': (body) => {
      sent = body
      return Response.json(day())
    },
  })

  render(<DayPage />)
  fireEvent.click(await screen.findByRole('button', { name: 'Edit plan' }))
  fireEvent.change(screen.getByLabelText('Outcome 1'), { target: { value: 'Typed late' } })
  await screen.findByRole('option', { name: /^Apply/ })
  fireEvent.change(screen.getByLabelText('Add a task'), { target: { value: '2' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

  expect(await screen.findByText(/This day has ended/)).toBeInTheDocument()
  expect(screen.getByLabelText('Outcome 1')).toHaveValue('Typed late')
  fireEvent.click(screen.getByRole('button', { name: 'Move my draft to today' }))

  expect(await screen.findByRole('form', { name: /^Plan for Fri,? 16 Jan 2026$/ })).toBeInTheDocument()
  expect(screen.getByLabelText('Outcome 1')).toHaveValue('Planned yesterday')
  expect(screen.getByLabelText('Outcome 2')).toHaveValue('Typed late')
  expect(screen.queryByText(/This day has ended/)).not.toBeInTheDocument()
  expect(screen.queryByText(/Could not save/)).not.toBeInTheDocument()
  expect(sent).toBeUndefined()

  fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

  await screen.findByRole('button', { name: 'Edit plan' })
  expect(sent).toEqual({ outcomes: ['Planned yesterday', 'Typed late', ''], taskIds: [9, 2] })
})

test('leaves finished tasks behind when moving a draft', async () => {
  let midnight = false
  let sent: unknown
  const planned = [
    item({ taskId: 1, title: 'Finished', status: 'DONE', completedOnDay: true }),
    item({ taskId: 2, title: 'Still open' }),
  ]
  stubApi({
    'GET /api/days/today': () =>
      Response.json(midnight ? day({ date: '2026-01-16', today: '2026-01-16' }) : day({ tasks: planned })),
    [OPEN]: () => Response.json([task({ id: 2, title: 'Still open' })]),
    'PUT /api/days/2026-01-15/plan': () => {
      midnight = true
      return refused()
    },
    'PUT /api/days/2026-01-16/plan': (body) => {
      sent = body
      return Response.json(day())
    },
  })

  render(<DayPage />)
  fireEvent.click(await screen.findByRole('button', { name: 'Edit plan' }))
  fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Move my draft to today' }))
  expect(await screen.findByText(/Left out as finished or no longer plannable: Finished\./)).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

  await screen.findByRole('button', { name: 'Edit plan' })
  expect(sent).toEqual({ outcomes: ['', '', ''], taskIds: [2] })
})

test('also leaves behind a task added to the unsaved draft and finished elsewhere before midnight', async () => {
  let midnight = false
  let sent: unknown
  const saved = [
    item({ taskId: 1, title: 'Finished', status: 'DONE', completedOnDay: true }),
    item({ taskId: 2, title: 'Still open' }),
  ]
  const stillOpen = task({ id: 2, title: 'Still open' })
  const addedThenDone = task({ id: 3, title: 'Fix login' })
  const addedOpen = task({ id: 4, title: 'Write docs' })
  stubApi({
    'GET /api/days/today': () =>
      Response.json(
        midnight
          ? day({ date: '2026-01-16', today: '2026-01-16' })
          : day({ outcomes: [outcome(1, 'Ship M4')], tasks: saved }),
      ),
    // "Fix login" is completed in another tab: from midnight it is no longer open.
    [OPEN]: () => Response.json(midnight ? [stillOpen, addedOpen] : [stillOpen, addedThenDone, addedOpen]),
    'PUT /api/days/2026-01-15/plan': () => {
      midnight = true
      return refused()
    },
    'PUT /api/days/2026-01-16/plan': (body) => {
      sent = body
      return Response.json(day())
    },
  })

  render(<DayPage />)
  fireEvent.click(await screen.findByRole('button', { name: 'Edit plan' }))
  await screen.findByRole('option', { name: /^Fix login/ })
  fireEvent.change(screen.getByLabelText('Add a task'), { target: { value: '3' } })
  fireEvent.click(screen.getByRole('button', { name: 'Add' }))
  fireEvent.change(screen.getByLabelText('Add a task'), { target: { value: '4' } })
  fireEvent.click(screen.getByRole('button', { name: 'Add' }))
  fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Move my draft to today' }))

  expect(
    await screen.findByText(/Left out as finished or no longer plannable: Finished; Fix login\./),
  ).toBeInTheDocument()
  expect(screen.getByLabelText('Outcome 1')).toHaveValue('Ship M4')
  fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

  // Saved without a refusal: open tasks kept in their order, the outcome kept.
  await screen.findByRole('button', { name: 'Edit plan' })
  expect(sent).toEqual({ outcomes: ['Ship M4', '', ''], taskIds: [2, 4] })
})

test('lists the outcomes that do not fit', async () => {
  let midnight = false
  stubApi({
    'GET /api/days/today': () =>
      Response.json(
        midnight
          ? day({
              date: '2026-01-16',
              today: '2026-01-16',
              outcomes: [outcome(1, 'One'), outcome(2, 'Two'), outcome(3, 'Three')],
            })
          : day(),
      ),
    [OPEN]: () => Response.json([]),
    'PUT /api/days/2026-01-15/plan': () => {
      midnight = true
      return refused()
    },
  })

  render(<DayPage />)
  fireEvent.click(await screen.findByRole('button', { name: 'Edit plan' }))
  fireEvent.change(screen.getByLabelText('Outcome 1'), { target: { value: 'No room for me' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Move my draft to today' }))

  expect(await screen.findByText(/No free outcome for: No room for me/)).toBeInTheDocument()
})

test('a review begun before midnight is still saved to the day it was written for', async () => {
  let midnight = false
  let savedTo = ''
  const save = (date: string) => () => {
    savedTo = date
    return Response.json(day())
  }
  stubApi({
    'GET /api/days/today': () =>
      Response.json(
        midnight
          ? day({ date: '2026-01-16', today: '2026-01-16' })
          : day({ tasks: [item()] }),
      ),
    'PATCH /api/tasks/1/status': () => {
      midnight = true
      return Response.json(task({ status: 'DONE' }))
    },
    'PUT /api/days/2026-01-15/review': save('2026-01-15'),
    'PUT /api/days/2026-01-16/review': save('2026-01-16'),
  })

  render(<DayPage />)
  fireEvent.change(await screen.findByLabelText('Reflections'), { target: { value: 'About yesterday' } })
  fireEvent.click(screen.getByRole('button', { name: 'Complete Write CV' }))
  expect(await screen.findByText('No tasks planned.')).toBeInTheDocument()

  expect(screen.getByRole('form', { name: /^Review for Thu,? 15 Jan 2026$/ })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Save review' }))

  expect(await screen.findByText('Review saved.')).toBeInTheDocument()
  expect(savedTo).toBe('2026-01-15')
})

test('says that the date has changed, and only reloads when asked', async () => {
  let today = '2026-01-15'
  stubApi({
    'GET /api/days/today': () => Response.json(day({ date: today, today })),
    'GET /api/focus?date=2026-01-15': () => Response.json({ date: '2026-01-15', items: [] }),
    [OPEN]: () => Response.json([]),
  })
  const { rerender } = render(<DayPage serverToday="2026-01-15" />)
  fireEvent.change(await screen.findByLabelText('Reflections'), { target: { value: 'About yesterday' } })
  fireEvent.click(screen.getByRole('button', { name: 'Edit plan' }))
  fireEvent.change(screen.getByLabelText('Outcome 1'), { target: { value: 'Typed late' } })
  expect(screen.queryByText(/The date has changed to/)).not.toBeInTheDocument()

  today = '2026-01-16'
  rerender(<DayPage serverToday="2026-01-16" />)

  // While a plan is open there is nothing to click that could lose it.
  expect(screen.getByText(/The date has changed to Fri,? 16 Jan 2026/)).toBeInTheDocument()
  expect(screen.getByLabelText('Outcome 1')).toHaveValue('Typed late')
  expect(screen.queryByRole('button', { name: 'Update this page' })).not.toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  fireEvent.click(screen.getByRole('button', { name: 'Update this page' }))

  expect(await screen.findByRole('heading', { name: /^Today, Fri,? 16 Jan 2026$/ })).toBeInTheDocument()
  expect(screen.queryByText(/The date has changed to/)).not.toBeInTheDocument()
  // The review keeps its text and its own date.
  expect(screen.getByRole('form', { name: /^Review for Thu,? 15 Jan 2026$/ })).toBeInTheDocument()
  expect(screen.getByLabelText('Reflections')).toHaveValue('About yesterday')
})

test('keeps the draft when today cannot be loaded', async () => {
  let midnight = false
  stubApi({
    'GET /api/days/today': () => (midnight ? new Response('{}', { status: 500 }) : Response.json(day())),
    [OPEN]: () => Response.json([]),
    'PUT /api/days/2026-01-15/plan': () => {
      midnight = true
      return refused()
    },
  })
  render(<DayPage />)
  fireEvent.click(await screen.findByRole('button', { name: 'Edit plan' }))
  fireEvent.change(screen.getByLabelText('Outcome 1'), { target: { value: 'Typed late' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Move my draft to today' }))

  expect(await screen.findByText(/Could not load today/)).toBeInTheDocument()
  expect(screen.getByLabelText('Outcome 1')).toHaveValue('Typed late')
})
