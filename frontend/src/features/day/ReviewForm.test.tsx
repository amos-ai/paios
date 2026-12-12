import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { day } from '../../test/days.ts'
import { stubApi } from '../../test/projects.ts'
import DayPage from './DayPage.tsx'

afterEach(() => vi.unstubAllGlobals())

test('saves the review and stays open', async () => {
  let sent: unknown
  const review = { accomplishments: 'Sent two', blockers: null, lessons: null, unfinishedWork: null, reflections: null }
  stubApi({
    'GET /api/days/today': () => Response.json(day({ review })),
    'PUT /api/days/2026-01-15/review': (body) => {
      sent = body
      return Response.json(day())
    },
  })

  render(<DayPage />)
  expect(await screen.findByLabelText('Accomplishments')).toHaveValue('Sent two')
  fireEvent.change(screen.getByLabelText('Blockers'), { target: { value: 'Tired' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save review' }))

  expect(await screen.findByText('Review saved.')).toBeInTheDocument()
  expect(sent).toEqual({ ...review, blockers: 'Tired' })
  expect(screen.getByRole('button', { name: 'Save review' })).toBeEnabled()
})

test('keeps a past plan read-only but its review open', async () => {
  stubApi({ 'GET /api/days/2026-01-14': () => Response.json(day({ date: '2026-01-14' })) })

  render(<DayPage date="2026-01-14" />)

  expect(await screen.findByText('Past plans are read-only.')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Edit plan' })).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Save review' })).toBeInTheDocument()
})

test('does not offer a review for a future day', async () => {
  stubApi({ 'GET /api/days/2026-01-16': () => Response.json(day({ date: '2026-01-16' })) })

  render(<DayPage date="2026-01-16" />)

  expect(await screen.findByText('You can review this day once it arrives.')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Save review' })).not.toBeInTheDocument()
})
