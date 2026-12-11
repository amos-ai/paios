import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { project, stubApi } from '../../test/projects.ts'
import { task } from '../../test/tasks.ts'
import TasksPage from './TasksPage.tsx'

afterEach(() => vi.unstubAllGlobals())

const OPEN = 'GET /api/tasks?sort=DUE_DATE'
const projectRoutes = {
  'GET /api/projects': () => Response.json([project()]),
  'GET /api/projects?status=ARCHIVED': () => Response.json([project({ id: 2, name: 'Old', status: 'ARCHIVED' })]),
}

const choose = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })

test('lists tasks with project, badges, due date and an overdue count', async () => {
  stubApi({
    ...projectRoutes,
    [OPEN]: () =>
      Response.json([
        task({ dueDate: '2026-01-09', overdue: true }),
        task({ id: 2, title: 'Apply', dueDate: '2026-01-15', dueToday: true }),
      ]),
  })

  render(<TasksPage />)

  const row = (await screen.findByRole('heading', { name: 'Write CV' })).closest('li')!
  expect(within(row).getByText('Portfolio')).toBeInTheDocument()
  expect(within(row).getByText('High priority')).toBeInTheDocument()
  expect(within(row).getByText('Due 9 Jan 2026')).toBeInTheDocument()
  expect(within(row).getByText('Overdue')).toBeInTheDocument()
  expect(screen.getByText('Due today')).toBeInTheDocument()
  expect(screen.getByText('2 tasks, 1 overdue')).toBeInTheDocument()
})

test('sends every filter and the sort order to the API', async () => {
  stubApi({
    ...projectRoutes,
    [OPEN]: () => Response.json([]),
    'GET /api/tasks?projectId=2&sort=DUE_DATE': () => Response.json([]),
    'GET /api/tasks?projectId=2&status=DONE&sort=DUE_DATE': () => Response.json([]),
    'GET /api/tasks?projectId=2&status=DONE&priority=LOW&sort=DUE_DATE': () => Response.json([]),
    'GET /api/tasks?projectId=2&status=DONE&priority=LOW&sort=TITLE': () =>
      Response.json([task({ title: 'Found it' })]),
  })

  render(<TasksPage />)
  await screen.findByRole('option', { name: 'Old (archived)' })
  choose('Project', '2')
  choose('Status', 'DONE')
  choose('Priority', 'LOW')
  choose('Sort by', 'TITLE')

  expect(await screen.findByRole('heading', { name: 'Found it' })).toBeInTheDocument()
})

test('asks for all four statuses when All is chosen', async () => {
  stubApi({
    ...projectRoutes,
    [OPEN]: () => Response.json([]),
    'GET /api/tasks?status=TODO&status=IN_PROGRESS&status=BLOCKED&status=DONE&sort=DUE_DATE': () =>
      Response.json([task()]),
  })

  render(<TasksPage />)
  await screen.findByText('No tasks match.')
  choose('Status', 'ALL')

  expect(await screen.findByRole('heading', { name: 'Write CV' })).toBeInTheDocument()
})

test('points to the projects page when there is no project', async () => {
  stubApi({
    'GET /api/projects': () => Response.json([]),
    'GET /api/projects?status=ARCHIVED': () => Response.json([]),
    [OPEN]: () => Response.json([]),
  })

  render(<TasksPage />)

  expect(await screen.findByRole('link', { name: 'Create a project first' })).toHaveAttribute('href', '#projects')
})

test('offers to retry when loading fails', async () => {
  let attempts = 0
  stubApi({
    ...projectRoutes,
    [OPEN]: () => (attempts++ === 0 ? new Response('', { status: 500 }) : Response.json([task()])),
  })

  render(<TasksPage />)
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load tasks')
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

  expect(await screen.findByRole('heading', { name: 'Write CV' })).toBeInTheDocument()
})
