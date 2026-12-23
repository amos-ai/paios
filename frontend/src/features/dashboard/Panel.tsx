import { CARD } from '../../components/styles.ts'

interface Props {
  title: string
  /** The path of a 24 by 24 outline drawing. */
  icon: string
  /** Short text at the right of the title. */
  aside?: React.ReactNode
  children: React.ReactNode
}

/** The frame of a dashboard widget. It is glass, so what goes inside must not be. */
export default function Panel({ title, icon, aside, children }: Props) {
  return (
    <section aria-label={title} className={`${CARD} flex min-w-0 flex-col gap-4 p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 className="flex items-center gap-3 text-lg font-medium">
          <PanelIcon path={icon} />
          {title}
        </h2>
        {aside && <p className="text-sm text-muted">{aside}</p>}
      </div>
      {children}
    </section>
  )
}

export function PanelIcon({ path }: { path: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-6 shrink-0 fill-none stroke-title stroke-[1.5]"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  )
}
