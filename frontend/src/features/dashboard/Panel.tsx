import { CARD } from '../../components/styles.ts'

interface Props {
  title: string
  /** The path of a 24 by 24 outline drawing. */
  icon: string
  children: React.ReactNode
}

/** The frame of a dashboard widget. It is glass, so what goes inside must not be. */
export default function Panel({ title, icon, children }: Props) {
  return (
    <section aria-label={title} className={`${CARD} min-w-0 space-y-4 p-5`}>
      <h2 className="flex items-center gap-3 font-semibold">
        <PanelIcon path={icon} />
        {title}
      </h2>
      {children}
    </section>
  )
}

export function PanelIcon({ path }: { path: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-5 shrink-0 fill-none stroke-accent stroke-[1.5]"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  )
}
