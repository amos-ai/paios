import { useEffect, useState } from 'react'
import { isBackendUp } from './api/health.ts'
import ProjectsPage from './features/projects/ProjectsPage.tsx'

export default function App() {
  const [up, setUp] = useState<boolean | null>(null)

  useEffect(() => {
    isBackendUp().then(setUp)
  }, [])

  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="text-2xl font-semibold">PAIOS</h1>
      <p role="status" className="mt-2 text-slate-600">
        {up === null ? 'Checking backend…' : up ? 'Backend is up' : 'Backend is unreachable'}
      </p>
      <ProjectsPage />
    </main>
  )
}
