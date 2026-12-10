import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { project, stubApi } from '../../test/projects.ts'
import ProjectForm from './ProjectForm.tsx'

afterEach(() => vi.unstubAllGlobals())

const change = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })

function fillIn() {
  change('Name', 'RestOS research')
  change('Category', 'RESTOS')
  change('Priority', 'LOW')
  change('Status', 'PLANNED')
}

test('creates a project from the chosen values', async () => {
  let sent: unknown
  stubApi({
    'POST /api/projects': (body) => {
      sent = body
      return Response.json(project(), { status: 201 })
    },
  })
  const onSaved = vi.fn()

  render(<ProjectForm onSaved={onSaved} onCancel={() => {}} />)
  fillIn()
  fireEvent.click(screen.getByRole('button', { name: 'Create project' }))

  await vi.waitFor(() => expect(onSaved).toHaveBeenCalled())
  expect(sent).toEqual({
    name: 'RestOS research',
    category: 'RESTOS',
    priority: 'LOW',
    status: 'PLANNED',
    objective: '',
  })
})

test('does not submit until the required choices are made', () => {
  const fetch = stubApi({})

  render(<ProjectForm onSaved={() => {}} onCancel={() => {}} />)
  change('Name', 'RestOS research')
  fireEvent.click(screen.getByRole('button', { name: 'Create project' }))

  expect(fetch).not.toHaveBeenCalled()
  expect(screen.getByLabelText('Priority')).toBeInvalid()
})

test('does not offer to create an archived project', () => {
  render(<ProjectForm onSaved={() => {}} onCancel={() => {}} />)

  expect(screen.queryByRole('option', { name: 'Archived' })).not.toBeInTheDocument()
})

test('starts an edit with the current values and saves with PUT', async () => {
  const fetch = stubApi({ 'PUT /api/projects/5': () => Response.json(project({ id: 5 })) })
  const onSaved = vi.fn()

  render(
    <ProjectForm
      project={project({ id: 5, status: 'ARCHIVED', objective: 'Get interviews' })}
      onSaved={onSaved}
      onCancel={() => {}}
    />,
  )
  expect(screen.getByLabelText('Name')).toHaveValue('Portfolio')
  expect(screen.getByLabelText('Status')).toHaveValue('ARCHIVED')
  expect(screen.getByLabelText('Objective (optional)')).toHaveValue('Get interviews')
  change('Status', 'ACTIVE')
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

  await vi.waitFor(() => expect(onSaved).toHaveBeenCalled())
  expect(fetch).toHaveBeenCalledOnce()
})

test('shows server errors beside their fields and lets the user retry', async () => {
  stubApi({
    'POST /api/projects': () =>
      Response.json({ detail: 'Validation failed', errors: { name: 'must not be blank' } }, { status: 400 }),
  })
  const onSaved = vi.fn()

  render(<ProjectForm onSaved={onSaved} onCancel={() => {}} />)
  fillIn()
  fireEvent.click(screen.getByRole('button', { name: 'Create project' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Validation failed')
  expect(screen.getByLabelText('Name')).toHaveAccessibleDescription('must not be blank')
  expect(screen.getByRole('button', { name: 'Create project' })).toBeEnabled()
  expect(onSaved).not.toHaveBeenCalled()
})

test('cannot be submitted twice while saving', () => {
  vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})))

  render(<ProjectForm onSaved={() => {}} onCancel={() => {}} />)
  fillIn()
  fireEvent.click(screen.getByRole('button', { name: 'Create project' }))

  expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled()
})
