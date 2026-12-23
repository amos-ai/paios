import { render } from '@testing-library/react'
import { expect, test } from 'vitest'
import type { BackendStatus } from '../../hooks/useBackendStatus.ts'
import Orb, { type OrbState } from './Orb.tsx'

function draw(status: BackendStatus, state?: OrbState) {
  const { container } = render(<Orb status={status} state={state} className="" />)
  return container.querySelector('svg')!
}

test.each<OrbState>(['idle', 'listening', 'thinking', 'responding'])('can look %s', (state) => {
  const orb = draw('online', state)

  expect(orb).toHaveAttribute('data-state', state)
  expect(orb.innerHTML).toContain('motion-safe:animate-')
  // Every animation must respect the system's reduced motion setting.
  expect(orb.innerHTML).not.toMatch(/(?<!motion-safe:)animate-/)
})

test.each<BackendStatus>(['checking', 'unreachable'])('is still while the backend is %s', (status) => {
  const orb = draw(status, 'thinking')

  expect(orb).toHaveAttribute('data-state', 'idle')
  expect(orb.innerHTML).not.toContain('animate-')
})
