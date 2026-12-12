import { useEffect, useState } from 'react'
import { isBackendUp } from './api/health.ts'
import DashboardPage from './features/dashboard/DashboardPage.tsx'
import DayPage from './features/day/DayPage.tsx'
import HistoryPage from './features/history/HistoryPage.tsx'
import ProjectsPage from './features/projects/ProjectsPage.tsx'
import TasksPage from './features/tasks/TasksPage.tsx'
import { useHash } from './hooks/useHash.ts'
import { parseRoute } from './routes.ts'

const PAGES = [
  { page: 'dashboard', hash: '#dashboard', name: 'Dashboard' },
  { page: 'day', hash: '#today', name: 'Today' },
  { page: 'history', hash: '#history', name: 'History' },
  { page: 'projects', hash: '#projects', name: 'Projects' },
  { page: 'tasks', hash: '#tasks', name: 'Tasks' },
]

export default function App() {
  const [up, setUp] = useState<boolean | null>(null)
  const hash = useHash()
  const route = parseRoute(hash)

  useEffect(() => {
    isBackendUp().then(setUp)
  }, [])

  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="text-2xl font-semibold">PAIOS</h1>
      <p role="status" className="mt-2 text-slate-600">
        {up === null ? 'Checking backend…' : up ? 'Backend is up' : 'Backend is unreachable'}
      </p>
      <nav aria-label="Pages" className="mt-4 flex flex-wrap gap-x-4 border-b border-slate-200 text-sm sm:text-base">
        {PAGES.map(({ page, hash, name }) => (
          <a
            key={hash}
            href={hash}
            aria-current={route.page === page ? 'page' : undefined}
            className="border-b-2 border-transparent pb-2 text-slate-600 aria-[current=page]:border-slate-900 aria-[current=page]:font-medium aria-[current=page]:text-slate-900"
          >
            {name}
          </a>
        ))}
      </nav>
      {route.page === 'dashboard' && <DashboardPage />}
      {/* The key gives each date a fresh page, so nothing typed for one day reaches another. */}
      {route.page === 'day' && <DayPage key={hash} date={route.date} carry={route.carry} />}
      {route.page === 'history' && <HistoryPage />}
      {route.page === 'projects' && <ProjectsPage />}
      {route.page === 'tasks' && <TasksPage />}
    </main>
  )
}
