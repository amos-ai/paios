const CIRCLE = 'size-7 rounded-full border-2 disabled:opacity-60'

function Mark({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`pointer-events-none absolute inset-1 size-5 fill-none stroke-success stroke-3 ${className}`}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  )
}

/** An ordinary checkbox, drawn as a circle. Name it with a label or aria-labelledby. */
export function TickBox(props: Omit<React.ComponentProps<'input'>, 'type' | 'className'>) {
  return (
    <span className="relative flex size-7 shrink-0">
      <input {...props} type="checkbox" className={`peer appearance-none border-control checked:border-success ${CIRCLE}`} />
      <Mark className="hidden peer-checked:block" />
    </span>
  )
}

interface TickButtonProps {
  done: boolean
  /** What a click does, and the button's name, because the circle has no text. */
  label: string
  disabled: boolean
  onClick: () => void
}

/** The same circle as a button, for an action with its own name. */
export function TickButton({ done, label, disabled, onClick }: TickButtonProps) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`relative shrink-0 hover:bg-raised ${done ? 'border-success' : 'border-control'} ${CIRCLE}`}
    >
      {/* The border takes 2px, and the mark is placed inside it. */}
      {done && <Mark className="-m-0.5" />}
    </button>
  )
}
