import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import type { TaskStatus } from '../../api/tasks.ts'
import { dashboard, focusItem } from '../../test/dashboard.ts'
import { day, item } from '../../test/days.ts'
import { stubApi } from '../../test/projects.ts'
import { task } from '../../test/tasks.ts'
import DashboardPage from './DashboardPage.tsx'

afterEach(() => vi.unstubAllGlobals())

const DASHBOARD = 'GET /api/dashboard'

test('shows each recommendation with its reason', async () => {
  stubApi({
    [DASHBOARD]: () =>
      Response.json(
        dashboard({
          focus: [
            focusItem({
              task: task({ status: 'IN_PROGRESS' }),
              facts: { area: 'SOFTWARE_ENGINEERING', projectPriority: 'HIGH', daysOverdue: 0, dueOnDate: true },
              inPlan: true,
            }),
            focusItem({
              slot: 2,
              slotRule: 'URGENT_ELSEWHERE',
              task: task({ id: 2, title: 'Interview', priority: 'LOW' }),
              facts: { area: 'RESTOS', projectPriority: 'LOW', daysOverdue: 2, dueOnDate: false },
            }),
          ],
        }),
      ),
  })

  render(<DashboardPage />)

  const rows = within(await screen.findByRole('list', { name: 'Recommended tasks' })).getAllByRole('listitem')
  expect(rows[0]).toHaveTextContent(
    'Top Software Engineering task: due today, high-priority project, high priority task, already in progress.',
  )
  expect(rows[0]).toHaveTextContent("In today's plan")
  expect(rows[0]).toHaveTextContent('Due today. Why?')
  expect(rows[1]).toHaveTextContent('Overdue by 2 days. Why?')
  expect(rows[1]).toHaveTextContent('Urgent RestOS task: overdue by 2 days, low priority task.')
  expect(screen.getByText('No other task is eligible.')).toBeInTheDocument()
})

test('adds a recommendation to today only when asked', async () => {
  let added = false
  let sent: unknown
  const fetch = stubApi({
    [DASHBOARD]: () => Response.json(dashboard({ focus: [focusItem({ inPlan: added })] })),
    'POST /api/days/2026-01-15/tasks': (body) => {
      added = true
      sent = body
      return Response.json(day())
    },
  })

  render(<DashboardPage />)
  const button = await screen.findByRole('button', { name: "Add Write CV to today's plan" })
  // The dashboard, the day and the open tasks, once each. Nothing is written before the click.
  expect(fetch.mock.calls.map(([path]) => path)).toEqual(['/api/dashboard', '/api/days/today', '/api/tasks?sort=DUE_DATE'])
  fireEvent.click(button)

  expect(await screen.findByText("In today's plan")).toBeInTheDocument()
  expect(sent).toEqual({ taskId: 1 })
})

test('says why a task could not be added', async () => {
  stubApi({
    [DASHBOARD]: () => Response.json(dashboard({ focus: [focusItem()] })),
    'POST /api/days/2026-01-15/tasks': () => Response.json({ detail: 'Past plans cannot be changed' }, { status: 409 }),
  })

  render(<DashboardPage />)
  fireEvent.click(await screen.findByRole('button', { name: "Add Write CV to today's plan" }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Past plans cannot be changed')
})

test('lists what needs attention and what is left out', async () => {
  stubApi({
    [DASHBOARD]: () =>
      Response.json(
        dashboard({
          attention: {
            urgent: [task({ title: 'Late', dueDate: '2026-01-10', overdue: true })],
            blocked: [task({ id: 2, title: 'Stuck', status: 'BLOCKED' })],
            trading: [task({ id: 3, title: 'Journal' })],
          },
          areas: [{ category: 'WEBSITE_BUSINESS', open: 1, urgent: 0 }],
          notConsidered: { inactiveProjectTasks: 1 },
        }),
      ),
  })

  render(<DashboardPage />)

  expect(await screen.findByRole('list', { name: 'Overdue or due today' })).toHaveTextContent('Late')
  expect(screen.getByRole('list', { name: 'Blocked' })).toHaveTextContent('Stuck')
  expect(screen.getByRole('list', { name: 'Open trading tasks' })).toHaveTextContent('Journal')
  expect(screen.getByText(/Nothing can be recommended/)).toBeInTheDocument()
  expect(screen.getByText(/1 open task is not recommended/)).toBeInTheDocument()
})

test('shows late trading tasks without opening the list', async () => {
  stubApi({
    [DASHBOARD]: () =>
      Response.json(
        dashboard({
          attention: {
            urgent: [],
            blocked: [],
            trading: [
              task({ id: 1, title: 'Journal', dueDate: '2026-01-10', overdue: true }),
              task({ id: 2, title: 'Weekly review', dueDate: '2026-01-15', dueToday: true }),
              task({ id: 3, title: 'Backtest' }),
            ],
          },
        }),
      ),
  })

  render(<DashboardPage />)

  // Outside the closed list, so they are visible at once.
  expect((await screen.findByText('1 overdue')).closest('details')).toBeNull()
  expect(screen.getByText('1 due today').closest('details')).toBeNull()
  const rows = within(screen.getByRole('list', { name: 'Open trading tasks' })).getAllByRole('listitem')
  expect(rows[0]).toHaveTextContent(/Overdue$/)
  expect(rows[1]).toHaveTextContent(/Due today$/)
  expect(rows[2]).toHaveTextContent(/^Backtest$/)
  // Late commitments also need attention, in date order and labelled.
  const late = within(screen.getByRole('list', { name: 'Overdue or due today' })).getAllByRole('listitem')
  expect(late).toHaveLength(2)
  expect(late[0]).toHaveTextContent(/Journal.*Trading$/)
  expect(late[1]).toHaveTextContent(/Weekly review.*Trading$/)
})

test('shows the next three tasks to come, trading included', async () => {
  const trading = task({ id: 3, title: 'Journal', dueDate: '2026-01-16' })
  stubApi({
    [DASHBOARD]: () => Response.json(dashboard({ attention: { urgent: [], blocked: [], trading: [trading] } })),
    'GET /api/tasks?sort=DUE_DATE': () =>
      Response.json([
        task({ id: 1, title: 'Late', dueDate: '2026-01-14', overdue: true }),
        task({ id: 2, title: 'Now', dueDate: '2026-01-15', dueToday: true }),
        trading,
        task({ id: 4, title: 'Stuck', dueDate: '2026-01-16', status: 'BLOCKED' }),
        task({ id: 5, title: 'First', dueDate: '2026-01-16' }),
        task({ id: 6, title: 'Second', dueDate: '2026-01-17' }),
        task({ id: 7, title: 'Third', dueDate: '2026-01-18' }),
        task({ id: 8, title: 'Fourth', dueDate: '2026-01-19' }),
        task({ id: 9, title: 'Someday' }),
      ]),
  })

  render(<DashboardPage />)

  const rows = within(await screen.findByRole('list', { name: 'Coming up' })).getAllByRole('listitem')
  expect(rows).toHaveLength(3)
  expect(rows[0]).toHaveTextContent(/^Due 16 Jan 2026 Journal.*Trading$/)
  expect(rows[1]).toHaveTextContent('First')
  expect(rows[2]).toHaveTextContent('Second')
  expect(screen.getByRole('link', { name: 'View all tasks' })).toHaveAttribute('href', '#tasks')
})

test('keeps the rest of the dashboard when the coming tasks cannot load', async () => {
  stubApi({
    [DASHBOARD]: () =>
      Response.json(
        dashboard({
          attention: { urgent: [task({ title: 'Now', dueDate: '2026-01-15', dueToday: true })], blocked: [], trading: [] },
        }),
      ),
    'GET /api/tasks?sort=DUE_DATE': () => new Response('', { status: 500 }),
  })

  render(<DashboardPage />)

  expect(await screen.findByText('Coming tasks are not available right now.')).toBeInTheDocument()
  expect(screen.getByRole('list', { name: 'Overdue or due today' })).toHaveTextContent('Today Now')
})

test('merges trading by date, and never says nothing is late above a late blocked task', async () => {
  const blockedTrading = task({ id: 3, title: 'Broker', status: 'BLOCKED', dueDate: '2026-01-12', overdue: true })
  const lateTrading = task({ id: 2, title: 'Journal', dueDate: '2026-01-10', overdue: true })
  let trading = [lateTrading, blockedTrading]
  let urgent = [task({ id: 1, title: 'Late', dueDate: '2026-01-14', overdue: true })]
  stubApi({
    [DASHBOARD]: () => Response.json(dashboard({ attention: { urgent, blocked: [], trading } })),
  })

  const { unmount } = render(<DashboardPage />)
  const rows = within(await screen.findByRole('list', { name: 'Overdue or due today' })).getAllByRole('listitem')
  expect(rows).toHaveLength(2)
  expect(rows[0]).toHaveTextContent('Journal')
  expect(rows[1]).toHaveTextContent('Late')
  expect(rows[1]).not.toHaveTextContent('Trading')
  expect(screen.getByRole('list', { name: 'Blocked' })).toHaveTextContent(/Overdue.*Broker.*Trading$/)
  unmount()

  trading = [blockedTrading]
  urgent = []
  render(<DashboardPage />)
  expect(await screen.findByRole('list', { name: 'Blocked' })).toHaveTextContent('Broker')
  expect(screen.queryByText('Nothing overdue or due today.')).not.toBeInTheDocument()
})

test('points to creating a task when there is none, and can retry', async () => {
  let attempts = 0
  stubApi({
    [DASHBOARD]: () => (attempts++ === 0 ? new Response('', { status: 500 }) : Response.json(dashboard())),
  })

  render(<DashboardPage />)
  fireEvent.click(await screen.findByRole('button', { name: 'Try again' }))

  expect(await screen.findByRole('link', { name: 'Create one' })).toHaveAttribute('href', '#tasks')
  expect(screen.getByText('Nothing overdue or due today.')).toBeInTheDocument()
})

test("shows how far today's plan is", async () => {
  stubApi({
    [DASHBOARD]: () =>
      Response.json(dashboard({ plan: { planned: 4, completed: 1, outcomesSet: 2, outcomesAchieved: 1 } })),
  })

  render(<DashboardPage />)

  const plan = within(await screen.findByRole('region', { name: "Today's plan" }))
  expect(plan.getByText('1 of 4 tasks done')).toBeInTheDocument()
  // The day did not load here: the counts still work.
  expect(await plan.findByText(/task list is not available/)).toBeInTheDocument()
  expect(plan.getByText('1 of 2 outcomes achieved.')).toBeInTheDocument()
  expect(plan.getByRole('link', { name: 'Open today' })).toHaveAttribute('href', '#today')
})

test("ticks off the tasks of today's plan", async () => {
  let done = false
  let sent: unknown
  stubApi({
    [DASHBOARD]: () =>
      Response.json(
        dashboard({ plan: { planned: 2, completed: done ? 2 : 1, outcomesSet: 0, outcomesAchieved: 0 } }),
      ),
    'GET /api/days/today': () =>
      Response.json(
        day({
          tasks: [
            item({ completedOnDay: done, status: done ? 'DONE' : 'TODO' }),
            item({ taskId: null, title: 'Old task', status: null, completedOnDay: true, removed: true }),
          ],
        }),
      ),
    'PATCH /api/tasks/1/status': (body) => {
      done = true
      sent = body
      return Response.json(task({ status: 'DONE' }))
    },
  })

  render(<DashboardPage />)
  const box = await screen.findByRole('checkbox', { name: 'Write CV' })
  expect(box).not.toBeChecked()
  // A deleted task stays on the plan as history, but can no longer be changed.
  expect(screen.getByRole('checkbox', { name: 'Old task (deleted)' })).toBeDisabled()
  fireEvent.click(box)

  expect(await screen.findByText('2 of 2 tasks done')).toBeInTheDocument()
  expect(await screen.findByRole('checkbox', { name: 'Write CV' })).toBeChecked()
  expect(sent).toEqual({ status: 'DONE' })
})

test('saves every quick tick, one after another', async () => {
  const done = new Set<number>()
  const sent: string[] = []
  let finishFirst: (() => void) | undefined
  const tick = (id: number) => (body: unknown) => {
    sent.push(`${id} ${(body as { status: string }).status}`)
    done.add(id)
    return Response.json(task({ id, status: 'DONE' }))
  }
  stubApi({
    [DASHBOARD]: () =>
      Response.json(dashboard({ plan: { planned: 2, completed: done.size, outcomesSet: 0, outcomesAchieved: 0 } })),
    'GET /api/days/today': () =>
      Response.json(
        day({
          tasks: [1, 2].map((id) =>
            item({ taskId: id, title: `Task ${id}`, status: done.has(id) ? 'DONE' : 'TODO', completedOnDay: done.has(id) }),
          ),
        }),
      ),
    'PATCH /api/tasks/1/status': async (body) => {
      await new Promise<void>((resolve) => (finishFirst = resolve))
      return tick(1)(body)
    },
    'PATCH /api/tasks/2/status': tick(2),
  })

  render(<DashboardPage />)
  fireEvent.click(await screen.findByRole('checkbox', { name: 'Task 1' }))
  fireEvent.click(screen.getByRole('checkbox', { name: 'Task 2' }))
  // Both show at once, and the second waits for the first.
  expect(screen.getByRole('checkbox', { name: 'Task 1' })).toBeChecked()
  expect(screen.getByRole('checkbox', { name: 'Task 2' })).toBeChecked()
  await waitFor(() => expect(finishFirst).toBeDefined())
  expect(sent).toEqual([])
  finishFirst!()

  expect(await screen.findByText('2 of 2 tasks done')).toBeInTheDocument()
  expect(sent).toEqual(['1 DONE', '2 DONE'])
})

test('gives a task its status back when a tick is undone', async () => {
  let status: TaskStatus = 'BLOCKED'
  const sent: unknown[] = []
  stubApi({
    [DASHBOARD]: () =>
      Response.json(
        dashboard({ plan: { planned: 1, completed: status === 'DONE' ? 1 : 0, outcomesSet: 0, outcomesAchieved: 0 } }),
      ),
    'GET /api/days/today': () => Response.json(day({ tasks: [item({ status, completedOnDay: status === 'DONE' })] })),
    'PATCH /api/tasks/1/status': (body) => {
      sent.push(body)
      status = (body as { status: TaskStatus }).status
      return Response.json(task({ status }))
    },
  })

  render(<DashboardPage />)
  fireEvent.click(await screen.findByRole('checkbox', { name: 'Write CV' }))
  await screen.findByText('1 of 1 tasks done')
  fireEvent.click(screen.getByRole('checkbox', { name: 'Write CV' }))
  await screen.findByText('0 of 1 tasks done')

  expect(sent).toEqual([{ status: 'DONE' }, { status: 'BLOCKED' }])
})

test('says why a planned task could not be ticked off', async () => {
  stubApi({
    [DASHBOARD]: () =>
      Response.json(dashboard({ plan: { planned: 1, completed: 0, outcomesSet: 0, outcomesAchieved: 0 } })),
    'GET /api/days/today': () => Response.json(day({ tasks: [item()] })),
    'PATCH /api/tasks/1/status': () => Response.json({ detail: 'Task 1 not found' }, { status: 404 }),
  })

  render(<DashboardPage />)
  fireEvent.click(await screen.findByRole('checkbox', { name: 'Write CV' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Could not update Write CV: Task 1 not found')
  expect(screen.getByRole('checkbox', { name: 'Write CV' })).not.toBeChecked()
})
