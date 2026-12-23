import type { Route } from '../routes.ts'
import { toTop } from '../scroll.ts'

/** icon is the path of a 24 by 24 outline drawing. */
const PAGES: { page: Route['page']; hash: string; name: string; icon: string }[] = [
  { page: 'dashboard', hash: '#dashboard', name: 'Home', icon: 'M3 11l9-8 9 8M5.5 9v11h4.5v-6h4v6h4.5V9' },
  { page: 'projects', hash: '#projects', name: 'Projects', icon: 'M3 5h6l2 2.5h10V19H3z' },
  { page: 'tasks', hash: '#tasks', name: 'Tasks', icon: 'M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM8.5 12l2.5 2.5 4.5-5' },
  { page: 'day', hash: '#today', name: 'Planning', icon: 'M4 6h16v14H4zM4 10.5h16M8 3v4M16 3v4M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01' },
  { page: 'history', hash: '#history', name: 'History', icon: 'M4 12a8 8 0 1 0 3-6.2M4 4v4h4M12 8v4l3 2' },
]

/** One menu for every width: a bar at the bottom of a phone, a column in the sidebar otherwise. */
export default function Navigation({ current }: { current: Route['page'] }) {
  return (
    <nav
      aria-label="Pages"
      className="max-md:glass flex border-line max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-10 max-md:border-t md:flex-col md:gap-[0.2rem]"
    >
      {PAGES.map(({ page, hash, name, icon }) => (
        <a
          key={hash}
          href={hash}
          aria-current={page === current ? 'page' : undefined}
          onClick={toTop}
          className="flex items-center gap-4 text-muted -outline-offset-2 hover:text-ink aria-[current=page]:text-ink max-md:flex-1 max-md:flex-col max-md:gap-1 max-md:border-t-2 max-md:border-transparent max-md:py-2 max-md:text-xs max-md:aria-[current=page]:border-accent md:h-[3.375rem] md:rounded-2xl md:border md:border-transparent md:px-4 md:hover:bg-raised/60 md:aria-[current=page]:nav-lit"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-5 shrink-0 fill-none md:size-6 stroke-current stroke-[1.6]"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d={icon} />
          </svg>
          {name}
        </a>
      ))}
    </nav>
  )
}
