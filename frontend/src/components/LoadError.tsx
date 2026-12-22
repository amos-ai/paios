interface Props {
  /** What failed to load, as in "the dashboard". */
  what: string
  error: string
  onRetry: () => void
  className?: string
  /** Other ways out, next to "Try again". */
  children?: React.ReactNode
}

export default function LoadError({ what, error, onRetry, className = '', children }: Props) {
  return (
    <div role="alert" className={`text-sm text-danger ${className}`}>
      Could not load {what}: {error}{' '}
      <button type="button" className="underline" onClick={onRetry}>
        Try again
      </button>
      {children}
    </div>
  )
}
