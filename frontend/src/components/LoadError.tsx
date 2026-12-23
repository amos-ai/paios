import { useRecheck } from '../hooks/useRecheck.ts'
import { CARD } from './styles.ts'

interface Props {
  /** What failed to load, as in "the dashboard". */
  what: string
  error: string
  onRetry: () => void
  /** In a card of its own. Leave out inside a form or another card. */
  boxed?: boolean
  /** Other ways out, next to "Try again". */
  children?: React.ReactNode
}

export default function LoadError({ what, error, onRetry, boxed = false, children }: Props) {
  const recheck = useRecheck()

  return (
    <div role="alert" className={`text-sm text-danger ${boxed ? `${CARD} min-w-0 p-5` : ''}`}>
      Could not load {what}: {error}{' '}
      <button
        type="button"
        className="underline"
        onClick={() => {
          // The backend may be back, so the status and the date outside this page are read again too.
          recheck()
          onRetry()
        }}
      >
        Try again
      </button>
      {children}
    </div>
  )
}
