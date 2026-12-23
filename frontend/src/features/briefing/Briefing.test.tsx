import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import App from '../../App.tsx'
import type { LatestBriefing } from '../../api/briefings.ts'
import { briefing, latestBriefing } from '../../test/briefings.ts'
import { dashboard, focusItem } from '../../test/dashboard.ts'
import { day } from '../../test/days.ts'
import { stubApi } from '../../test/projects.ts'

afterEach(() => {
  vi.unstubAllGlobals()
  window.location.hash = ''
})

let latest: LatestBriefing
let today: string

/** The whole app, because the briefing is shared by the assistant panel and the dashboard. */
function open(generate?: (body: unknown) => Response | Promise<Response>, start: Partial<LatestBriefing> = {}) {
  latest = latestBriefing(start)
  today = '2026-01-15'
  const fetch = stubApi({
    'GET /actuator/health': () => Response.json({ status: 'UP' }),
    'GET /api/dashboard': () => Response.json(dashboard({ today, focus: [focusItem()] })),
    'GET /api/days/today': () => Response.json(day({ date: today, today })),
    'GET /api/tasks?sort=DUE_DATE': () => Response.json([]),
    'GET /api/projects': () => Response.json([]),
    'GET /api/projects?status=ARCHIVED': () => Response.json([]),
    'GET /api/briefings/latest': () => Response.json(latest),
    ...(generate && { 'POST /api/briefings': generate }),
  })
  render(<App />)
  return fetch
}

function problem(status: number, detail: string) {
  return Response.json({ detail }, { status })
}

const button = (name = 'Generate briefing') => screen.findByRole('button', { name })
const posts = (fetch: ReturnType<typeof open>) => fetch.mock.calls.filter(([, init]) => init?.method === 'POST')

test('sends nothing until you click, and says on the button what is sent and to whom', async () => {
  const fetch = open()

  const generate = await button()
  expect(generate).toHaveAccessibleDescription(/titles and project names to OpenRouter and NVIDIA.*Keep personal and client details out/)
  await screen.findByRole('heading', { name: 'Your Focus' })
  fireEvent.focus(window)
  await screen.findByText('Online')
  expect(posts(fetch)).toHaveLength(0)
  expect(screen.queryByRole('region', { name: 'AI briefing' })).not.toBeInTheDocument()
})

test('writes one briefing, also when you leave the page meanwhile', async () => {
  let answer!: (response: Response) => void
  const fetch = open(() => new Promise((resolve) => (answer = resolve)))

  fireEvent.click(await button())
  expect(await button()).toBeDisabled()
  expect(screen.getByText(/^Writing your briefing/)).toBeInTheDocument()
  fireEvent.click(await button())

  fireEvent.click(screen.getByRole('link', { name: 'Projects' }))
  await screen.findByRole('heading', { name: 'Projects' })
  fireEvent.click(screen.getByRole('link', { name: 'Home' }))
  expect(await button()).toBeDisabled()

  latest = latestBriefing({ remainingToday: 4, briefing: briefing() })
  await act(async () => answer(Response.json(briefing(), { status: 201 })))

  expect(await screen.findByRole('region', { name: 'AI briefing' })).toHaveTextContent('A short day.')
  expect(screen.getByText(/^Your briefing is ready/)).toBeInTheDocument()
  expect(await button('Generate a new briefing')).toBeEnabled()
  expect(await screen.findByText('4 left today')).toBeInTheDocument()
  expect(posts(fetch)).toHaveLength(1)
  // The backend refuses anything but JSON, which keeps other websites out.
  expect(posts(fetch)[0][1]).toMatchObject({ body: '{}', headers: { 'Content-Type': 'application/json' } })
})

test('says why it failed, keeps the earlier briefing and lets you try again', async () => {
  let failing = true
  open(
    () => (failing ? problem(502, 'The AI took too long to answer') : Response.json(briefing({ id: 2, summary: 'New.' }))),
    { briefing: briefing() },
  )

  fireEvent.click(await button('Generate a new briefing'))
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not get a briefing: The AI took too long to answer')
  expect(screen.getByText('A short day.')).toBeInTheDocument()

  failing = false
  fireEvent.click(await button('Generate a new briefing'))
  // Shown from the answer itself: the latest one read afterwards is still the old one here.
  expect(await screen.findByText('New.')).toBeInTheDocument()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

test('offers no button when it is not set up', async () => {
  open(undefined, { configured: false })

  expect(await screen.findByText(/AI briefing: not set up/)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Generate/ })).not.toBeInTheDocument()
})

test('stops at the daily limit, and starts again the next day', async () => {
  open(undefined, { remainingToday: 0, briefing: briefing() })
  expect(await screen.findByText(/today's limit is reached/)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Generate/ })).not.toBeInTheDocument()

  today = '2026-01-16'
  latest = latestBriefing({ today, briefing: briefing() })
  fireEvent.focus(window)

  expect(await button()).toBeEnabled()
  expect(await screen.findByText('This briefing is from 15 Jan 2026, not today.')).toBeInTheDocument()
})

test('the dashboard works when the briefing cannot be read, and it can be checked again', async () => {
  let broken = true
  stubApi({
    'GET /actuator/health': () => Response.json({ status: 'UP' }),
    'GET /api/dashboard': () => Response.json(dashboard({ focus: [focusItem()] })),
    'GET /api/days/today': () => Response.json(day()),
    'GET /api/tasks?sort=DUE_DATE': () => Response.json([]),
    'GET /api/briefings/latest': () => (broken ? problem(500, 'Broken') : Response.json(latestBriefing())),
  })
  render(<App />)

  expect(await screen.findByText(/AI briefing: could not be checked/)).toBeInTheDocument()
  expect(await screen.findByRole('heading', { name: 'Write CV' })).toBeInTheDocument()

  broken = false
  fireEvent.click(await button('Check again'))
  expect(await button()).toBeEnabled()
})
