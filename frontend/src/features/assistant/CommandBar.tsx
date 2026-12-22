import { useId } from 'react'

/** Holds the place where commands will live. It is disabled, so it cannot seem to understand anything. */
export default function CommandBar() {
  const id = useId()
  return (
    <div>
      <div className="flex items-center gap-3 rounded-full border border-line bg-surface/70 px-5 py-3">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0 fill-accent">
          <path d="M11 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2zM19 2l.8 2.2L22 5l-2.2.8L19 8l-.8-2.2L16 5l2.2-.8z" />
        </svg>
        <input
          disabled
          aria-label="Command"
          aria-describedby={id}
          placeholder="Ask PAIOS"
          className="w-full min-w-0 cursor-not-allowed bg-transparent placeholder:text-muted"
        />
        <span aria-hidden="true" className="shrink-0 rounded-full border border-line px-2 py-0.5 text-xs text-muted">
          Coming later
        </span>
      </div>
      <p id={id} className="mt-2 px-5 text-sm text-muted">
        Commands are not available yet. The shortcuts below work.
      </p>
    </div>
  )
}
