import { dashboard } from './test/dashboard.ts'
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import App from './App.tsx'
import { latestBriefing } from './test/briefings.ts'
import { stubApi } from './test/projects.ts'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  window.location.hash = ''
})

const emptyDay = {
  date: '2026-01-15',
  today: '2026-01-15',
  planEditable: true,
  reviewEditable: true,
  outcomes: [],
  tasks: [],
  review: { accomplishments: null, blockers: null, lessons: null, unfinishedWork: null, reflections: null },
  planned: 0,
  completed: 0,
}

const routes = {
  'GET /api/dashboard': () => Response.json(dashboard()),
  'GET /actuator/health': () => Response.json({ status: 'UP' }),
  'GET /api/briefings/latest': () => Response.json(latestBriefing()),
  'GET /api/days/today': () => Response.json(emptyDay),
  'GET /api/days?from=2025-12-16&to=2026-01-15': () => Response.json([]),
  'GET /api/projects': () => Response.json([]),
  'GET /api/projects?status=ARCHIVED': () => Response.json([]),
  'GET /api/tasks?sort=DUE_DATE': () => Response.json([]),
}

test('shows that the backend is up', async () => {
  stubApi(routes)

  render(<App />)

  expect(await screen.findByText('Online')).toBeInTheDocument()
})

test('shows that the backend is unreachable', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('connection refused')))

  render(<App />)

  expect(await screen.findByText('Offline')).toBeInTheDocument()
})

test('starts on the dashboard and switches between the pages', async () => {
  stubApi(routes)

  render(<App />)
  expect(await screen.findByRole('heading', { name: 'Your Focus' })).toBeInTheDocument()

  fireEvent.click(screen.getByRole('link', { name: 'Planning' }))
  expect(await screen.findByRole('heading', { name: /^Today, Thu,? 15 Jan 2026$/ })).toBeInTheDocument()

  fireEvent.click(screen.getByRole('link', { name: 'History' }))
  expect(await screen.findByRole('heading', { name: 'History' })).toBeInTheDocument()

  fireEvent.click(screen.getByRole('link', { name: 'Projects' }))
  expect(await screen.findByRole('heading', { name: 'Projects' })).toBeInTheDocument()

  fireEvent.click(screen.getByRole('link', { name: 'Tasks' }))
  expect(await screen.findByRole('heading', { name: 'Tasks' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Tasks' })).toHaveAttribute('aria-current', 'page')
})

test('checks the backend again when the window regains focus', async () => {
  let up = true
  stubApi({ ...routes, 'GET /actuator/health': () => Response.json({ status: up ? 'UP' : 'DOWN' }) })

  render(<App />)
  await screen.findByText('Online')
  up = false
  fireEvent.focus(window)

  expect(await screen.findByText('Offline')).toBeInTheDocument()
})

test('skips the menu without leaving the page', async () => {
  stubApi(routes)
  window.location.hash = '#tasks'

  render(<App />)
  await screen.findByText('No tasks match.')
  fireEvent.click(screen.getByRole('button', { name: 'Skip to content' }))

  expect(screen.getByRole('main')).toHaveFocus()
  expect(window.location.hash).toBe('#tasks')
})

test('scrolls to the top for a new page, but not when the link opens in a new tab', async () => {
  stubApi(routes)
  render(<App />)
  const link = screen.getByRole('link', { name: 'Tasks' })

  document.documentElement.scrollTop = 200
  fireEvent.click(link, { metaKey: true })
  expect(document.documentElement.scrollTop).toBe(200)

  fireEvent.click(link)
  expect(document.documentElement.scrollTop).toBe(0)
  expect(await screen.findByText('No tasks match.')).toBeInTheDocument()
})

test('offers shortcuts to real pages on the dashboard', async () => {
  stubApi(routes)
  render(<App />)

  fireEvent.click(screen.getByRole('link', { name: 'Open my projects' }))

  expect(await screen.findByRole('heading', { name: 'Projects' })).toBeInTheDocument()
  expect(screen.queryByRole('navigation', { name: 'Shortcuts' })).not.toBeInTheDocument()
})

test('checks the backend again when the dashboard is retried', async () => {
  let up = false
  stubApi({
    ...routes,
    'GET /actuator/health': () => Response.json({ status: up ? 'UP' : 'DOWN' }),
    'GET /api/dashboard': () => (up ? Response.json(dashboard()) : new Response('', { status: 500 })),
  })

  render(<App />)
  await screen.findByText('Systems offline')
  up = true
  fireEvent.click(await screen.findByRole('button', { name: 'Try again' }))

  expect(await screen.findByText('Online')).toBeInTheDocument()
  expect(screen.queryByText('Systems offline')).not.toBeInTheDocument()
})

test.each(['#dashboard', '#projects', '#tasks', '#today', '#history'])(
  'shows the backend and the date again after a retry on %s',
  async (hash) => {
    let up = false
    stubApi(
      Object.fromEntries(
        Object.entries(routes).map(([key, reply]) => [
          key,
          () => (up ? reply() : new Response('{}', { status: 503 })),
        ]),
      ),
    )
    window.location.hash = hash

    render(<App />)
    await screen.findByText('Offline')
    const retry = await screen.findByRole('button', { name: 'Try again' })
    up = true
    fireEvent.click(retry)

    expect(await screen.findByText('Online')).toBeInTheDocument()
    expect(await screen.findByText('Thursday, 15 Jan 2026')).toBeInTheDocument()
  },
)

test('loads the dashboard again when the date has changed', async () => {
  let today = '2026-01-15'
  const fetch = stubApi({
    ...routes,
    'GET /api/dashboard': () => Response.json(dashboard({ today })),
    'GET /api/days/today': () => Response.json({ ...emptyDay, date: today, today }),
  })
  render(<App />)
  expect(await screen.findByText('15 Jan')).toBeInTheDocument()

  today = '2026-01-16'
  fireEvent.focus(window)

  expect(await screen.findByText('16 Jan')).toBeInTheDocument()
  expect(fetch.mock.calls.filter(([path]) => path === '/api/dashboard')).toHaveLength(2)
})

test("shows the server's date, and who you are only when that is set", async () => {
  stubApi(routes)
  vi.stubEnv('VITE_USER_NAME', '')
  vi.stubEnv('VITE_USER_INITIALS', '')
  const { unmount } = render(<App />)
  expect(await screen.findByText('Thursday, 15 Jan 2026')).toBeInTheDocument()
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
  unmount()

  vi.stubEnv('VITE_USER_NAME', 'Sam')
  render(<App />)
  expect(screen.getByRole('img', { name: 'Sam' })).toHaveTextContent('S')
  expect(await screen.findByText('Online')).toBeInTheDocument()
})
