import { useId } from 'react'

/** Dims the orb's platform where its edge passes behind small text. */
export function Shade({ children }: { children: string }) {
  return <span className="rounded bg-canvas/80 shadow-[0_0_0.5rem_0.25rem] shadow-canvas/80">{children}</span>
}

/** Holds the place where commands will live. It is disabled, so it cannot seem to understand anything. */
export default function CommandBar() {
  const id = useId()
  return (
    <div>
      <div className="lit glass flex h-14 items-center gap-4 rounded-full pr-2 pl-5 xl:h-[4.5rem] xl:gap-3 2xl:gap-6 xl:pr-3.5 xl:pl-7">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 shrink-0 fill-accent xl:size-8">
          <path d="M11 4l2 6.5 6.5 2-6.5 2-2 6.5-2-6.5-6.5-2 6.5-2zM19 2l.8 2.2L22 5l-2.2.8L19 8l-.8-2.2L16 5l2.2-.8zM4 17l.6 1.4L6 19l-1.4.6L4 21l-.6-1.4L2 19l1.4-.6z" />
        </svg>
        <input
          disabled
          aria-label="Command"
          aria-describedby={id}
          placeholder="Ask PAIOS (coming later)"
          className="w-full min-w-0 cursor-not-allowed bg-transparent placeholder:text-muted 2xl:text-lg"
        />
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-full border border-glow/50 text-muted xl:size-[2.9rem]"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-none stroke-current stroke-[1.8]" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </span>
      </div>
      <p id={id} className="mt-2.5 px-5 text-muted xl:px-7">
        <Shade>Commands are not available yet. The shortcuts below work.</Shade>
      </p>
    </div>
  )
}
