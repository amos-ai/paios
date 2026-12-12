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
    'GET /api/days/2026-01-15': () => Response.json(day({ today: '2026-01-16' })),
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
    'GET /api/days/2026-01-15': () => Response.json(day({ today: '2026-01-16', tasks: planned })),
    [OPEN]: () => Response.json([]),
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
  expect(await screen.findByText(/Finished tasks were left out/)).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

  await screen.findByRole('button', { name: 'Edit plan' })
  expect(sent).toEqual({ outcomes: ['', '', ''], taskIds: [2] })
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
    'GET /api/days/2026-01-15': () => Response.json(day({ today: '2026-01-16' })),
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
