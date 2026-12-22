import DashboardPage from './features/dashboard/DashboardPage.tsx'
import DayPage from './features/day/DayPage.tsx'
import HistoryPage from './features/history/HistoryPage.tsx'
import ProjectsPage from './features/projects/ProjectsPage.tsx'
import TasksPage from './features/tasks/TasksPage.tsx'
import { useBackendStatus } from './hooks/useBackendStatus.ts'
import { useHash } from './hooks/useHash.ts'
import { parseRoute } from './routes.ts'
import AppShell from './shell/AppShell.tsx'

export default function App() {
  const status = useBackendStatus()
  const hash = useHash()
  const route = parseRoute(hash)

  return (
    <AppShell page={route.page} status={status}>
      {route.page === 'dashboard' && <DashboardPage />}
      {/* The key gives each date a fresh page, so nothing typed for one day reaches another. */}
      {route.page === 'day' && <DayPage key={hash} date={route.date} carry={route.carry} />}
      {route.page === 'history' && <HistoryPage />}
      {route.page === 'projects' && <ProjectsPage />}
      {route.page === 'tasks' && <TasksPage />}
    </AppShell>
  )
}
