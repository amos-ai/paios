import { render } from '@testing-library/react'
import { expect, test } from 'vitest'
import AreaRing from './AreaRing.tsx'

test('draws very small areas without breaking the ring', () => {
  const { container } = render(
    <AreaRing
      areas={[
        { category: 'SOFTWARE_ENGINEERING', open: 1200, urgent: 0 },
        { category: 'WEBSITE_BUSINESS', open: 0, urgent: 0 },
        { category: 'RESTOS', open: 1, urgent: 0 },
        { category: 'TRADING', open: 1, urgent: 0 },
      ]}
    />,
  )

  const lengths = [...container.querySelectorAll('[stroke-dasharray]')].map((segment) =>
    parseFloat(segment.getAttribute('stroke-dasharray')!),
  )
  // A negative length is invalid, and the browser would then draw that colour all the way round.
  expect(lengths).toHaveLength(3)
  expect(Math.min(...lengths)).toBeGreaterThan(1)
  expect(lengths[0]).toBe(Math.max(...lengths))
})
