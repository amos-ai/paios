import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import LoadError from './LoadError.tsx'

test('says what failed and why, and retries', () => {
  const retry = vi.fn()

  render(
    <LoadError what="the day" error="Could not reach the server" onRetry={retry}>
      <button type="button">Cancel</button>
    </LoadError>,
  )

  expect(screen.getByRole('alert')).toHaveTextContent('Could not load the day: Could not reach the server')
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(retry).toHaveBeenCalledOnce()
})
