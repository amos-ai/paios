import { fireEvent, render, screen, within } from '@testing-library/react'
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
const saved = () => item({ taskId: 1, title: 'Write CV' })

function chosen() {
  const list = screen.getByRole('list', { name: 'Chosen tasks' })
  return within(list)
    .getAllByRole('listitem')
    .map((li) => li.querySelector('p')!.textContent)
}

test('adds, reorders and removes tasks and saves the whole plan', async () => {
  let sent: unknown
  stubApi({
    'GET /api/days/today': () =>
      Response.json(day({ outcomes: [{ position: 2, text: 'Ship it', achieved: false }], tasks: [saved()] })),
    [OPEN]: () =>
      Response.json([
        task(),
        task({ id: 2, title: 'Apply' }),
        task({ id: 3, title: 'Practise' }),
        task({ id: 4, title: 'Archived', projectStatus: 'ARCHIVED' }),
      ]),
    'PUT /api/days/2026-01-15/plan': (body) => {
      sent = body
      return Response.json(day())
    },
  })

  render(<DayPage />)
  fireEvent.click(await screen.findByRole('button', { name: 'Edit plan' }))
  await screen.findByRole('option', { name: /^Apply/ })
  expect(screen.queryByRole('option', { name: /^Write CV/ })).not.toBeInTheDocument()
  expect(screen.queryByRole('option', { name: /^Archived/ })).not.toBeInTheDocument()

  for (const id of ['2', '3']) {
    fireEvent.change(screen.getByLabelText('Add a task'), { target: { value: id } })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
  }
  fireEvent.click(screen.getByRole('button', { name: 'Move Practise up' }))
  fireEvent.click(screen.getByRole('button', { name: 'Remove Write CV' }))
  fireEvent.change(screen.getByLabelText('Outcome 1'), { target: { value: 'Send applications' } })
  expect(chosen()).toEqual(['Practise', 'Apply'])
  fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

  await screen.findByRole('button', { name: 'Edit plan' })
  expect(sent).toEqual({ outcomes: ['Send applications', 'Ship it', ''], taskIds: [3, 2] })
})

test('saves a task that was picked but not added', async () => {
  let sent: unknown
  stubApi({
    'GET /api/days/today': () => Response.json(day({ outcomes: [{ position: 1, text: 'Ship it', achieved: false }] })),
    [OPEN]: () => Response.json([task({ id: 2, title: 'Apply' })]),
    'PUT /api/days/2026-01-15/plan': (body) => {
      sent = body
      return Response.json(day())
    },
  })

  render(<DayPage />)
  expect(await screen.findByText(/click "Edit plan"/)).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Edit plan' }))
  await screen.findByRole('option', { name: /^Apply/ })
  fireEvent.change(screen.getByLabelText('Add a task'), { target: { value: '2' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

  await screen.findByRole('button', { name: 'Edit plan' })
  expect(sent).toEqual({ outcomes: ['Ship it', '', ''], taskIds: [2] })
})

test('keeps the draft and shows why saving was refused', async () => {
  stubApi({
    'GET /api/days/today': () => Response.json(day({ tasks: [saved()] })),
    [OPEN]: () => Response.json([]),
    'PUT /api/days/2026-01-15/plan': () =>
      Response.json({ detail: 'Invalid request', errors: { taskIds: '"Apply" is already done' } }, { status: 400 }),
  })

  render(<DayPage />)
  fireEvent.click(await screen.findByRole('button', { name: 'Edit plan' }))
  fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

  expect(await screen.findByText('"Apply" is already done')).toBeInTheDocument()
  expect(chosen()).toEqual(['Write CV'])
  expect(screen.getByRole('button', { name: 'Save plan' })).toBeEnabled()
})

test('links today to planning tomorrow', async () => {
  stubApi({ 'GET /api/days/today': () => Response.json(day()) })

  render(<DayPage />)

  expect(await screen.findByRole('link', { name: 'Plan tomorrow' })).toHaveAttribute(
    'href',
    '#day/2026-01-16/carry',
  )
})

test('prefills tomorrow with what is unfinished and saves nothing by itself', async () => {
  const fetch = stubApi({
    'GET /api/days/2026-01-16': () =>
      Response.json(day({ date: '2026-01-16', tasks: [item({ taskId: 9, title: 'Already planned' })] })),
    'GET /api/days/2026-01-15': () =>
      Response.json(
        day({
          tasks: [
            item({ taskId: 1, title: 'Unfinished' }),
            item({ taskId: 2, title: 'Finished', status: 'DONE', completedOnDay: true }),
            item({ taskId: 3, title: 'Shelved', projectStatus: 'ARCHIVED' }),
            item({ taskId: null, title: 'Deleted', removed: true, status: null }),
            item({ taskId: 9, title: 'Already planned' }),
          ],
        }),
      ),
    [OPEN]: () => Response.json([]),
  })

  render(<DayPage date="2026-01-16" carry />)

  await screen.findByRole('list', { name: 'Chosen tasks' })
  expect(chosen()).toEqual(['Already planned', 'Unfinished'])
  expect(fetch.mock.calls.every(([, init]) => !init?.method || init.method === 'GET')).toBe(true)

  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(window.location.hash).toBe('#day/2026-01-16')
})

test('says when the unfinished tasks cannot be loaded, and can try again or give up', async () => {
  let broken = true
  stubApi({
    'GET /api/days/2026-01-16': () => Response.json(day({ date: '2026-01-16' })),
    'GET /api/days/2026-01-15': () => (broken ? new Response('{}', { status: 500 }) : Response.json(day({ tasks: [item()] }))),
    'GET /api/tasks?sort=PRIORITY': () => Response.json([]),
    'GET /api/focus?date=2026-01-16': () => Response.json({ date: '2026-01-16', items: [] }),
  })
  render(<DayPage date="2026-01-16" carry />)

  expect(await screen.findByText(/Could not load the unfinished tasks/)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
  broken = false
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

  expect(await screen.findByRole('list', { name: 'Chosen tasks' })).toHaveTextContent('Write CV')
})
