import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { project, stubApi } from '../../test/projects.ts'
import ProjectsPage from './ProjectsPage.tsx'

afterEach(() => vi.unstubAllGlobals())

test('lists projects with their badges and counts them by status', async () => {
  stubApi({
    'GET /api/projects': () =>
      Response.json([project(), project({ id: 2, name: 'RestOS', status: 'PLANNED', priority: 'LOW' })]),
  })

  render(<ProjectsPage />)
  expect(screen.getByText('Loading projects…')).toBeInTheDocument()

  const row = (await screen.findByRole('heading', { name: 'Portfolio' })).closest('li')!
  expect(within(row).getByText('High priority')).toBeInTheDocument()
  expect(within(row).getByText('Active')).toBeInTheDocument()
  expect(within(row).getByText('Software Engineering')).toBeInTheDocument()
  const summary = screen.getByLabelText('Projects by status')
  expect(summary).toHaveTextContent('Active1Planned1On hold0Completed0')
})

test('says when there are no projects', async () => {
  stubApi({ 'GET /api/projects': () => Response.json([]) })

  render(<ProjectsPage />)

  expect(await screen.findByText('No projects yet.')).toBeInTheDocument()
})

test('offers to retry when loading fails', async () => {
  let attempts = 0
  stubApi({
    'GET /api/projects': () => (attempts++ === 0 ? new Response('', { status: 500 }) : Response.json([project()])),
  })

  render(<ProjectsPage />)
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load projects')
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

  expect(await screen.findByRole('heading', { name: 'Portfolio' })).toBeInTheDocument()
})

test('shows archived projects on request', async () => {
  stubApi({
    'GET /api/projects': () => Response.json([]),
    'GET /api/projects?status=ARCHIVED': () => Response.json([project({ name: 'Old', status: 'ARCHIVED' })]),
  })

  render(<ProjectsPage />)
  await screen.findByText('No projects yet.')
  fireEvent.click(screen.getByLabelText('Show archived'))

  expect(await screen.findByRole('heading', { name: 'Old' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Archive Old' })).not.toBeInTheDocument()
})

test('archives a project and reloads the list', async () => {
  let archived = false
  stubApi({
    'GET /api/projects': () => Response.json(archived ? [] : [project()]),
    'PUT /api/projects/1/archive': () => {
      archived = true
      return Response.json(project({ status: 'ARCHIVED' }))
    },
  })

  render(<ProjectsPage />)
  fireEvent.click(await screen.findByRole('button', { name: 'Archive Portfolio' }))

  expect(await screen.findByText('No projects yet.')).toBeInTheDocument()
})

test('says when archiving fails and keeps the project', async () => {
  stubApi({
    'GET /api/projects': () => Response.json([project()]),
    'PUT /api/projects/1/archive': () => new Response('', { status: 500 }),
  })

  render(<ProjectsPage />)
  fireEvent.click(await screen.findByRole('button', { name: 'Archive Portfolio' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Could not archive Portfolio')
  expect(screen.getByRole('heading', { name: 'Portfolio' })).toBeInTheDocument()
})

test('creates a project and shows it in the list', async () => {
  let projects: unknown[] = []
  stubApi({
    'GET /api/projects': () => Response.json(projects),
    'POST /api/projects': () => {
      projects = [project()]
      return Response.json(project(), { status: 201 })
    },
  })

  render(<ProjectsPage />)
  await screen.findByText('No projects yet.')
  fireEvent.click(screen.getByRole('button', { name: 'New project' }))
  const form = within(screen.getByRole('form', { name: 'New project' }))
  fireEvent.change(form.getByLabelText('Name'), { target: { value: 'Portfolio' } })
  fireEvent.change(form.getByLabelText('Category'), { target: { value: 'SOFTWARE_ENGINEERING' } })
  fireEvent.change(form.getByLabelText('Priority'), { target: { value: 'HIGH' } })
  fireEvent.change(form.getByLabelText('Status'), { target: { value: 'ACTIVE' } })
  fireEvent.click(form.getByRole('button', { name: 'Create project' }))

  expect(await screen.findByRole('heading', { name: 'Portfolio' })).toBeInTheDocument()
  expect(screen.queryByRole('form')).not.toBeInTheDocument()
})

test('closes the edit form when its project is archived', async () => {
  stubApi({
    'GET /api/projects': () => Response.json([project()]),
    'PUT /api/projects/1/archive': () => Response.json(project({ status: 'ARCHIVED' })),
  })

  render(<ProjectsPage />)
  fireEvent.click(await screen.findByRole('button', { name: 'Edit Portfolio' }))
  expect(screen.getByRole('form', { name: 'Edit Portfolio' })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Archive Portfolio' }))

  await vi.waitFor(() => expect(screen.queryByRole('form')).not.toBeInTheDocument())
})

test('deletes only after confirmation, and closes the form of the deleted project', async () => {
  let deleted = false
  const confirm = vi.fn(() => false)
  vi.stubGlobal('confirm', confirm)
  const fetch = stubApi({
    'GET /api/projects': () => Response.json(deleted ? [] : [project()]),
    'DELETE /api/projects/1': () => {
      deleted = true
      return new Response(null, { status: 204 })
    },
  })

  render(<ProjectsPage />)
  fireEvent.click(await screen.findByRole('button', { name: 'Edit Portfolio' }))
  fireEvent.click(screen.getByRole('button', { name: 'Delete Portfolio' }))
  expect(confirm).toHaveBeenCalledWith('Delete "Portfolio"? This cannot be undone.')
  expect(fetch.mock.calls.some(([, init]) => init?.method === 'DELETE')).toBe(false)

  confirm.mockReturnValue(true)
  fireEvent.click(screen.getByRole('button', { name: 'Delete Portfolio' }))

  expect(await screen.findByText('No projects yet.')).toBeInTheDocument()
  expect(screen.queryByRole('form')).not.toBeInTheDocument()
})

test('says why a project with tasks cannot be deleted', async () => {
  vi.stubGlobal('confirm', () => true)
  stubApi({
    'GET /api/projects': () => Response.json([project()]),
    'DELETE /api/projects/1': () => Response.json({ detail: 'It still has 2 tasks' }, { status: 409 }),
  })

  render(<ProjectsPage />)
  fireEvent.click(await screen.findByRole('button', { name: 'Delete Portfolio' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Could not delete Portfolio: It still has 2 tasks')
  expect(screen.getByRole('heading', { name: 'Portfolio' })).toBeInTheDocument()
})
