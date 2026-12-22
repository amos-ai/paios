import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { dashboard, focusItem } from '../../test/dashboard.ts'
import { day } from '../../test/days.ts'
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
  expect(fetch).toHaveBeenCalledTimes(1)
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

test('points to creating a task when there is none, and can retry', async () => {
  let attempts = 0
  stubApi({
    [DASHBOARD]: () => (attempts++ === 0 ? new Response('', { status: 500 }) : Response.json(dashboard())),
  })

  render(<DashboardPage />)
  fireEvent.click(await screen.findByRole('button', { name: 'Try again' }))

  expect(await screen.findByRole('link', { name: 'Create one' })).toHaveAttribute('href', '#tasks')
})

test("shows how far today's plan is", async () => {
  stubApi({
    [DASHBOARD]: () =>
      Response.json(dashboard({ plan: { planned: 4, completed: 1, outcomesSet: 2, outcomesAchieved: 1 } })),
  })

  render(<DashboardPage />)

  const plan = within(await screen.findByRole('region', { name: "Today's plan" }))
  expect(plan.getByText('1 of 4 tasks done.')).toBeInTheDocument()
  expect(plan.getByText('1 of 2 outcomes achieved.')).toBeInTheDocument()
  expect(plan.getByRole('link', { name: 'Open today' })).toHaveAttribute('href', '#today')
})
