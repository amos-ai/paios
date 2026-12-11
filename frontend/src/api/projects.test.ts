import { afterEach, expect, test, vi } from 'vitest'
import { ApiError, request } from './client.ts'
import { archiveProject, createProject, listProjects, updateProject, type ProjectInput } from './projects.ts'

const input: ProjectInput = {
  name: 'Portfolio',
  category: 'SOFTWARE_ENGINEERING',
  priority: 'HIGH',
  status: 'ACTIVE',
  objective: null,
}

afterEach(() => vi.unstubAllGlobals())

function stubFetch(response: Response | Error) {
  const fetch = vi.fn(async (_path: string, _init: RequestInit) => {
    if (response instanceof Error) throw response
    return response.clone()
  })
  vi.stubGlobal('fetch', fetch)
  return fetch
}

test('sends each operation to its endpoint', async () => {
  const fetch = stubFetch(Response.json({}))

  await listProjects()
  await listProjects('ARCHIVED')
  await createProject(input)
  await updateProject(3, input)
  await archiveProject(3)

  expect(fetch.mock.calls.map(([path, init]) => `${init.method} ${path}`)).toEqual([
    'GET /api/projects',
    'GET /api/projects?status=ARCHIVED',
    'POST /api/projects',
    'PUT /api/projects/3',
    'PUT /api/projects/3/archive',
  ])
  expect(fetch.mock.calls[2][1].headers).toEqual({ 'Content-Type': 'application/json' })
  expect(JSON.parse(fetch.mock.calls[2][1].body as string)).toEqual(input)
})

test('keeps the field errors of a rejected request', async () => {
  stubFetch(Response.json({ detail: 'Validation failed', errors: { name: 'must not be blank' } }, { status: 400 }))

  await expect(createProject(input)).rejects.toMatchObject({
    status: 400,
    message: 'Validation failed',
    fieldErrors: { name: 'must not be blank' },
  })
})

test('copes with an error that is not JSON', async () => {
  stubFetch(new Response('', { status: 500 }))

  await expect(listProjects()).rejects.toThrow('The request failed (500)')
})

test('returns nothing for a reply without a body', async () => {
  stubFetch(new Response(null, { status: 204 }))

  await expect(request('/api/tasks/1', 'DELETE')).resolves.toBeUndefined()
})

test('reports a network failure as an ApiError', async () => {
  stubFetch(new TypeError('connection refused'))

  await expect(listProjects()).rejects.toBeInstanceOf(ApiError)
})
