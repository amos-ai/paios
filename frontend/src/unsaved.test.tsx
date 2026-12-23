import { act, fireEvent, render, screen, waitForElementToBeRemoved } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App.tsx'
import { latestBriefing } from './test/briefings.ts'
import { dashboard } from './test/dashboard.ts'
import { day, item } from './test/days.ts'
import { project, stubApi } from './test/projects.ts'
import { task } from './test/tasks.ts'

let answer: boolean
const confirm = vi.fn(() => answer)
let dayFails: boolean

beforeEach(() => {
  answer = false
  dayFails = false
  confirm.mockClear()
  vi.stubGlobal('confirm', confirm)
  const today = () => (dayFails ? new Response('{}', { status: 500 }) : Response.json(day({ tasks: [item()] })))
  stubApi({
    'GET /actuator/health': () => Response.json({ status: 'UP' }),
    'GET /api/briefings/latest': () => Response.json(latestBriefing()),
    'GET /api/dashboard': () => Response.json(dashboard()),
    'GET /api/days/today': today,
    'GET /api/days/2026-01-16': () => Response.json(day({ date: '2026-01-16' })),
    'GET /api/days/2026-01-15': today,
    'GET /api/focus?date=2026-01-15': () => Response.json({ date: '2026-01-15', items: [] }),
    'GET /api/focus?date=2026-01-16': () => Response.json({ date: '2026-01-16', items: [] }),
    'GET /api/projects': () => Response.json([project()]),
    'GET /api/projects?status=ARCHIVED': () => Response.json([]),
    'GET /api/tasks?sort=DUE_DATE': () => Response.json([task(), task({ id: 2, title: 'Apply' })]),
    'GET /api/tasks?sort=PRIORITY': () => Response.json([task()]),
    'PATCH /api/tasks/1/status': () => Response.json(task()),
    'PUT /api/days/2026-01-15/review': () => Response.json(day()),
    'PUT /api/days/2026-01-16/plan': () => Response.json(day({ date: '2026-01-16' })),
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  window.location.hash = ''
})

function open(hash: string) {
  window.location.hash = hash
  render(<App />)
}

/** True if the browser would ask before closing the tab. */
function asksOnClose() {
  return !window.dispatchEvent(new Event('beforeunload', { cancelable: true }))
}

async function goTo(hash: string) {
  await act(async () => {
    window.location.hash = hash
    await new Promise((resolve) => setTimeout(resolve, 20))
  })
}

const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })

test('keeps a half-written review when you choose to stay', async () => {
  open('#today')
  await screen.findByLabelText('Lessons')
  expect(asksOnClose()).toBe(false)
  type('Lessons', 'Half a thought')
  expect(asksOnClose()).toBe(true)

  await goTo('#projects')

  expect(confirm).toHaveBeenCalledTimes(1)
  expect(window.location.hash).toBe('#today')
  expect(screen.getByLabelText('Lessons')).toHaveValue('Half a thought')

  answer = true
  await goTo('#projects')
  expect(await screen.findByRole('heading', { name: 'Projects' })).toBeInTheDocument()
  expect(asksOnClose()).toBe(false)
})

test('does not ask when nothing changed, or after saving', async () => {
  open('#today')
  await screen.findByLabelText('Lessons')
  type('Lessons', 'Text')
  type('Lessons', '')
  type('Lessons', 'Text')
  fireEvent.click(screen.getByRole('button', { name: 'Save review' }))
  await screen.findByText('Review saved.')

  expect(asksOnClose()).toBe(false)
  await goTo('#projects')
  expect(await screen.findByRole('heading', { name: 'Projects' })).toBeInTheDocument()
  expect(confirm).not.toHaveBeenCalled()
})

test('saving or cancelling a plan that changes the address does not ask', async () => {
  open('#day/2026-01-16/carry')
  await screen.findByLabelText('Outcome 1')
  type('Outcome 1', 'Send the offer')
  fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))
  expect(await screen.findByRole('button', { name: 'Edit plan' })).toBeInTheDocument()

  await goTo('#day/2026-01-16/carry')
  await screen.findByLabelText('Outcome 1')
  type('Outcome 1', 'Something else')
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(await screen.findByRole('button', { name: 'Edit plan' })).toBeInTheDocument()
  expect(confirm).not.toHaveBeenCalled()
})

test('asks before another form takes the place of a changed one', async () => {
  open('#tasks')
  fireEvent.click(await screen.findByRole('button', { name: 'Edit Write CV' }))
  type('Title', 'Write a better CV')

  fireEvent.click(screen.getByRole('button', { name: 'Edit Apply' }))
  expect(confirm).toHaveBeenCalledTimes(1)
  expect(screen.getByLabelText('Title')).toHaveValue('Write a better CV')

  answer = true
  fireEvent.click(screen.getByRole('button', { name: 'Edit Apply' }))
  expect(screen.getByLabelText('Title')).toHaveValue('Apply')
})

test('a failed reload does not take away a half-written review', async () => {
  open('#today')
  await screen.findByLabelText('Lessons')
  type('Lessons', 'Half a thought')
  dayFails = true
  fireEvent.click(screen.getByRole('button', { name: 'Complete Write CV' }))

  expect(await screen.findByText(/Could not load the day/)).toBeInTheDocument()
  expect(screen.getByLabelText('Lessons')).toHaveValue('Half a thought')
})

test('asks before a change from the list closes the changed form of the same task', async () => {
  open('#tasks')
  fireEvent.click(await screen.findByRole('button', { name: 'Edit Write CV' }))
  type('Title', 'Write a better CV')

  fireEvent.click(screen.getByRole('button', { name: 'Complete Write CV' }))
  expect(confirm).toHaveBeenCalledTimes(1)
  expect(screen.getByLabelText('Title')).toHaveValue('Write a better CV')

  answer = true
  fireEvent.click(screen.getByRole('button', { name: 'Complete Write CV' }))
  await waitForElementToBeRemoved(() => screen.queryByLabelText('Title'))
})
