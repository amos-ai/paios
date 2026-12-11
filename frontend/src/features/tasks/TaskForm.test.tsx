import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { project, stubApi } from '../../test/projects.ts'
import { task } from '../../test/tasks.ts'
import TaskForm from './TaskForm.tsx'

afterEach(() => vi.unstubAllGlobals())

const projects = [project(), project({ id: 2, name: 'Old', status: 'ARCHIVED' })]
const noop = () => {}
const change = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })

test('creates a task, to do by default, in the preselected project', async () => {
  let sent: unknown
  stubApi({
    'POST /api/tasks': (body) => {
      sent = body
      return Response.json(task(), { status: 201 })
    },
  })
  const onSaved = vi.fn()

  render(<TaskForm projects={projects} defaultProjectId="1" onSaved={onSaved} onCancel={noop} />)
  change('Title', 'Write CV')
  change('Priority', 'HIGH')
  fireEvent.click(screen.getByRole('button', { name: 'Create task' }))

  await vi.waitFor(() => expect(onSaved).toHaveBeenCalled())
  expect(sent).toEqual({
    projectId: 1,
    title: 'Write CV',
    description: '',
    priority: 'HIGH',
    status: 'TODO',
    dueDate: null,
  })
})

test('does not offer or preselect an archived project for a new task', () => {
  render(<TaskForm projects={projects} defaultProjectId="2" onSaved={noop} onCancel={noop} />)

  expect(screen.queryByRole('option', { name: 'Old (archived)' })).not.toBeInTheDocument()
  expect(screen.getByLabelText('Project')).toHaveValue('')
})

test('does not submit without a project and priority', () => {
  const fetch = stubApi({})

  render(<TaskForm projects={projects} onSaved={noop} onCancel={noop} />)
  change('Title', 'Write CV')
  fireEvent.click(screen.getByRole('button', { name: 'Create task' }))

  expect(fetch).not.toHaveBeenCalled()
})

test('edits a task that stays in its archived project', async () => {
  let sent: unknown
  stubApi({
    'PUT /api/tasks/5': (body) => {
      sent = body
      return Response.json(task({ id: 5 }))
    },
  })
  const onSaved = vi.fn()

  render(
    <TaskForm
      task={task({ id: 5, projectId: 2, status: 'BLOCKED', dueDate: '2026-02-01', description: 'Waiting' })}
      projects={projects}
      onSaved={onSaved}
      onCancel={noop}
    />,
  )
  expect(screen.getByLabelText('Project')).toHaveValue('2')
  expect(screen.getByLabelText('Due date (optional)')).toHaveValue('2026-02-01')
  change('Due date (optional)', '')
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

  await vi.waitFor(() => expect(onSaved).toHaveBeenCalled())
  expect(sent).toMatchObject({ projectId: 2, status: 'BLOCKED', description: 'Waiting', dueDate: null })
})

test('shows server errors beside their fields', async () => {
  stubApi({
    'POST /api/tasks': () =>
      Response.json({ detail: 'Validation failed', errors: { projectId: 'project is archived' } }, { status: 400 }),
  })

  render(<TaskForm projects={projects} defaultProjectId="1" onSaved={noop} onCancel={noop} />)
  change('Title', 'Write CV')
  change('Priority', 'LOW')
  fireEvent.click(screen.getByRole('button', { name: 'Create task' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Validation failed')
  expect(screen.getByLabelText('Project')).toHaveAccessibleDescription('project is archived')
})
