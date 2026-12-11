import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import type { DaySummary } from '../../api/days.ts'
import { day } from '../../test/days.ts'
import { stubApi } from '../../test/projects.ts'
import HistoryPage from './HistoryPage.tsx'

afterEach(() => vi.unstubAllGlobals())

function summary(date: string, planned: number, completed: number, extra: Partial<DaySummary> = {}): DaySummary {
  return { date, planned, completed, outcomesSet: 0, outcomesAchieved: 0, reviewed: false, ...extra }
}

const TODAY = () => Response.json(day())
const LAST_30 = 'GET /api/days?from=2025-12-16&to=2026-01-15'

test('adds up finished days, leaving today out', async () => {
  stubApi({
    'GET /api/days/today': TODAY,
    [LAST_30]: () =>
      Response.json([
        summary('2026-01-15', 5, 0),
        summary('2026-01-14', 1, 1, { reviewed: true, outcomesSet: 3, outcomesAchieved: 2 }),
        // The first day that is inside the last 7, then the first that is not.
        summary('2026-01-08', 9, 0),
        summary('2026-01-07', 10, 10),
      ]),
  })

  render(<HistoryPage />)

  expect(await screen.findByText('10%')).toBeInTheDocument()
  expect(screen.getByText('1 of 10 planned tasks done')).toBeInTheDocument()
  expect(screen.getByText('55%')).toBeInTheDocument()
  expect(screen.getByText('11 of 20 planned tasks done')).toBeInTheDocument()

  const rows = within(screen.getByRole('list', { name: 'Days' })).getAllByRole('listitem')
  expect(rows[0]).toHaveTextContent('In progress')
  expect(rows[1]).toHaveTextContent('2 of 3 outcomes')
  expect(rows[1]).toHaveTextContent('Reviewed')
  expect(within(rows[1]).getByRole('link')).toHaveAttribute('href', '#day/2026-01-14')
})

test('shows a dash, not zero, when nothing was planned', async () => {
  stubApi({
    'GET /api/days/today': TODAY,
    [LAST_30]: () => Response.json([summary('2026-01-14', 0, 0, { reviewed: true })]),
  })

  render(<HistoryPage />)

  expect(await screen.findAllByText('–')).toHaveLength(2)
  expect(screen.getByText('No tasks planned')).toBeInTheDocument()
})

test('can look further back', async () => {
  stubApi({
    'GET /api/days/today': TODAY,
    [LAST_30]: () => Response.json([]),
    'GET /api/days?from=2025-10-17&to=2026-01-15': () => Response.json([summary('2025-11-01', 2, 1)]),
  })

  render(<HistoryPage />)
  expect(await screen.findByText('Nothing planned or reviewed in this period.')).toBeInTheDocument()
  fireEvent.change(screen.getByLabelText('Show'), { target: { value: '90' } })

  expect(await screen.findByText('1 of 2 tasks')).toBeInTheDocument()
})
