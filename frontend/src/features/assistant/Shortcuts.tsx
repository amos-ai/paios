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
    <nav aria-label="Shortcuts" className={`${CARD} flex flex-wrap items-center gap-3 p-4 lg:min-h-[5.85rem] lg:gap-4.5 lg:rounded-full lg:px-9`}>
      <span aria-hidden="true" className="flex items-center gap-4 text-muted max-lg:text-sm">
        <svg
          viewBox="0 0 36 24"
          className="w-9 fill-none stroke-accent stroke-2 max-lg:hidden"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M1 12h5l3-4 4 9 5-15 5 20 4-13 3 3h5" />
        </svg>
        Go to:
      </span>
      {LINKS.map(({ hash, name }) => (
        <a
          key={hash}
          href={hash}
          onClick={toTop}
          className="rounded-full border border-control px-4 py-2 text-sm lg:px-6 lg:py-3 lg:text-base hover:border-accent hover:bg-raised"
        >
          {name}
        </a>
      ))}
    </nav>
  )
}
