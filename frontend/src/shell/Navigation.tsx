import type { Route } from '../routes.ts'

/** icon is the path of a 24 by 24 outline drawing. */
const PAGES: { page: Route['page']; hash: string; name: string; icon: string }[] = [
  { page: 'dashboard', hash: '#dashboard', name: 'Dashboard', icon: 'M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z' },
  { page: 'day', hash: '#today', name: 'Today', icon: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4' },
  { page: 'history', hash: '#history', name: 'History', icon: 'M4 12a8 8 0 1 0 3-6.2M4 4v4h4M12 8v4l3 2' },
  { page: 'projects', hash: '#projects', name: 'Projects', icon: 'M3 6h6l2 2h10v11H3z' },
  { page: 'tasks', hash: '#tasks', name: 'Tasks', icon: 'M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M11 6h9M11 12h9M11 18h9' },
]

/** One menu for every width: a bar at the bottom of a phone, a column in the sidebar otherwise. */
export default function Navigation({ current }: { current: Route['page'] }) {
  return (
    <nav
      aria-label="Pages"
      className="max-md:glass flex border-line max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-10 max-md:border-t md:flex-col md:gap-1"
    >
      {PAGES.map(({ page, hash, name, icon }) => (
        <a
          key={hash}
          href={hash}
          aria-current={page === current ? 'page' : undefined}
          // The menu stays in view while scrolling, so a new page would otherwise open halfway down.
          // With a key held the link opens elsewhere and this page stays as it is.
          onClick={(e) => {
            if (!e.metaKey && !e.ctrlKey && !e.shiftKey) document.documentElement.scrollTop = 0
          }}
          className="flex items-center gap-3 rounded text-muted -outline-offset-2 hover:text-ink aria-[current=page]:font-medium aria-[current=page]:text-accent max-md:flex-1 max-md:flex-col max-md:gap-1 max-md:rounded-none max-md:border-t-2 max-md:border-transparent max-md:py-2 max-md:aria-[current=page]:border-accent max-md:text-xs md:px-3 md:py-2 md:hover:bg-raised md:aria-[current=page]:bg-accent/10"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-5 shrink-0 fill-none stroke-current stroke-[1.5]"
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
