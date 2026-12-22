import { CARD } from '../../components/styles.ts'

/** The frame of a dashboard widget. It is glass, so what goes inside must not be. */
export default function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className={`${CARD} space-y-3 p-4`}>
      <h2 className="font-semibold">{title}</h2>
      {children}
    </section>
  )
}
