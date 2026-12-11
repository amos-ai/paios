import { useEffect, useState } from 'react'
import { isBackendUp } from './api/health.ts'
import ProjectsPage from './features/projects/ProjectsPage.tsx'
import TasksPage from './features/tasks/TasksPage.tsx'
import { useHash } from './hooks/useHash.ts'

const PAGES = [
  { hash: '#projects', name: 'Projects' },
  { hash: '#tasks', name: 'Tasks' },
]

export default function App() {
  const [up, setUp] = useState<boolean | null>(null)
  // Anything unknown, including no hash, shows the projects.
  const page = useHash() === '#tasks' ? '#tasks' : '#projects'

  useEffect(() => {
    isBackendUp().then(setUp)
  }, [])

  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="text-2xl font-semibold">PAIOS</h1>
      <p role="status" className="mt-2 text-slate-600">
        {up === null ? 'Checking backend…' : up ? 'Backend is up' : 'Backend is unreachable'}
      </p>
      <nav aria-label="Pages" className="mt-4 flex gap-4 border-b border-slate-200">
        {PAGES.map(({ hash, name }) => (
          <a
            key={hash}
            href={hash}
            aria-current={page === hash ? 'page' : undefined}
            className="border-b-2 border-transparent pb-2 text-slate-600 aria-[current=page]:border-slate-900 aria-[current=page]:font-medium aria-[current=page]:text-slate-900"
          >
            {name}
          </a>
        ))}
      </nav>
      {page === '#tasks' ? <TasksPage /> : <ProjectsPage />}
    </main>
  )
}
