import { CARD } from '../../components/styles.ts'
import { toTop } from '../../scroll.ts'

const LINKS = [
  { hash: '#today', name: 'Plan my day' },
  { hash: '#tasks', name: 'Show my tasks' },
  { hash: '#projects', name: 'Open my projects' },
  { hash: '#history', name: 'Look back' },
]

/** Plain links to pages that exist, not commands. */
export default function Shortcuts() {
  return (
    <nav aria-label="Shortcuts" className={`${CARD} flex flex-wrap items-center gap-3 p-4 lg:rounded-full lg:px-8`}>
      <span aria-hidden="true" className="text-sm text-muted">
        Go to:
      </span>
      {LINKS.map(({ hash, name }) => (
        <a
          key={hash}
          href={hash}
          onClick={toTop}
          className="rounded-full border border-control px-4 py-2 text-sm hover:border-accent hover:bg-raised"
        >
          {name}
        </a>
      ))}
    </nav>
  )
}
