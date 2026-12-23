import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { day, item } from '../../test/days.ts'
import type { TaskStatus } from '../../api/tasks.ts'
import { stubApi } from '../../test/projects.ts'
import { task } from '../../test/tasks.ts'
import DayPage from './DayPage.tsx'

afterEach(() => {
  vi.unstubAllGlobals()
  window.location.hash = ''
})

const TODAY = 'GET /api/days/today'

test('shows outcomes, planned tasks and how many are done', async () => {
  stubApi({
    [TODAY]: () =>
      Response.json(
        day({
          outcomes: [{ position: 1, text: 'Send applications', achieved: true }],
          tasks: [item(), item({ taskId: 2, title: 'Apply', status: 'DONE', completedOnDay: true })],
        }),
      ),
  })

  render(<DayPage />)

  expect(await screen.findByLabelText('Send applications')).toBeChecked()
  expect(screen.getByText('1 of 2 done')).toBeInTheDocument()
  expect(screen.getByText('Done on this day')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Complete Write CV' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Reopen Apply' })).toBeInTheDocument()
})

test('completes a task through the task API and reloads the day', async () => {
  let done = false
  let sent: unknown
  stubApi({
    [TODAY]: () => Response.json(day({ tasks: [item(done ? { status: 'DONE', completedOnDay: true } : {})] })),
    'PATCH /api/tasks/1/status': (body) => {
      done = true
      sent = body
      return Response.json(task({ status: 'DONE' }))
    },
  })

  render(<DayPage />)
  fireEvent.click(await screen.findByRole('button', { name: 'Complete Write CV' }))

  expect(await screen.findByText('1 of 1 done')).toBeInTheDocument()
  expect(sent).toEqual({ status: 'DONE' })
})

test('reopening gives a task back the status it had', async () => {
  let status: TaskStatus = 'IN_PROGRESS'
  stubApi({
    [TODAY]: () => Response.json(day({ tasks: [item({ status, completedOnDay: status === 'DONE' })] })),
    'PATCH /api/tasks/1/status': (body) => {
      status = (body as { status: TaskStatus }).status
      return Response.json(task({ status }))
    },
  })

  render(<DayPage />)
  fireEvent.click(await screen.findByRole('button', { name: 'Complete Write CV' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Reopen Write CV' }))

  expect(await screen.findByText('In progress')).toBeInTheDocument()
  expect(status).toBe('IN_PROGRESS')
})

test('ticks an outcome', async () => {
  let achieved = false
  stubApi({
    [TODAY]: () => Response.json(day({ outcomes: [{ position: 2, text: 'Ship it', achieved }] })),
    'PUT /api/days/2026-01-15/outcomes/2': (body) => {
      achieved = (body as { achieved: boolean }).achieved
      return Response.json(day())
    },
  })

  render(<DayPage />)
  fireEvent.click(await screen.findByLabelText('Ship it'))

  await vi.waitFor(() => expect(screen.getByLabelText('Ship it')).toBeChecked())
})

test('offers no task actions on a past day and marks deleted tasks', async () => {
  stubApi({
    'GET /api/days/2026-01-14': () =>
      Response.json(
        day({
          date: '2026-01-14',
          tasks: [item(), item({ taskId: null, title: 'Gone', removed: true, status: null, priority: null })],
        }),
      ),
  })

  render(<DayPage date="2026-01-14" />)

  expect(await screen.findByText('Task deleted')).toBeInTheDocument()
  expect(screen.getByText('0 of 2 done, 2 unfinished')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Complete Write CV' })).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Previous day' })).toHaveAttribute('href', '#day/2026-01-13')
  expect(screen.getByRole('link', { name: 'Next day' })).toHaveAttribute('href', '#day/2026-01-15')
})

test('goes to the date picked', async () => {
  stubApi({ [TODAY]: () => Response.json(day()) })

  render(<DayPage />)
  fireEvent.change(await screen.findByLabelText('Go to date'), { target: { value: '2026-03-01' } })

  expect(window.location.hash).toBe('#day/2026-03-01')
})

test('offers to retry when the day cannot be loaded', async () => {
  let attempts = 0
  stubApi({ [TODAY]: () => (attempts++ === 0 ? new Response('', { status: 500 }) : Response.json(day())) })

  render(<DayPage />)
  fireEvent.click(await screen.findByRole('button', { name: 'Try again' }))

  expect(await screen.findByText('No tasks planned.')).toBeInTheDocument()
})
