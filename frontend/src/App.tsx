import ErrorBoundary from './components/ErrorBoundary.tsx'
import OrbStates from './features/assistant/OrbStates.tsx'
import AssistantPanel from './features/assistant/AssistantPanel.tsx'
import Shortcuts from './features/assistant/Shortcuts.tsx'
import DashboardPage from './features/dashboard/DashboardPage.tsx'
import DayPage from './features/day/DayPage.tsx'
import HistoryPage from './features/history/HistoryPage.tsx'
import ProjectsPage from './features/projects/ProjectsPage.tsx'
import TasksPage from './features/tasks/TasksPage.tsx'
import { useBackendStatus } from './hooks/useBackendStatus.ts'
import { useBriefing } from './hooks/useBriefing.ts'
import { useHash } from './hooks/useHash.ts'
import { RecheckContext } from './hooks/useRecheck.ts'
import { useToday } from './hooks/useToday.ts'
import { parseRoute } from './routes.ts'
import AppShell from './shell/AppShell.tsx'

export default function App() {
  const { status, recheck } = useBackendStatus()
  const { today, reload: reloadToday } = useToday()
  const briefing = useBriefing(today)
  const hash = useHash()
  const route = parseRoute(hash)

  if (import.meta.env.DEV && hash === '#orb') return <OrbStates />

  function recheckAll() {
    recheck()
    reloadToday()
    briefing.reload()
  }

  return (
    <RecheckContext value={recheckAll}>
      <AppShell page={route.page} status={status} today={today}>
        {/* Inside the shell, so the menu still works. The key gives another page a fresh start. */}
        <ErrorBoundary key={route.page}>
          {route.page === 'dashboard' && (
            // The assistant is outside the page, so it still shows the state when the dashboard cannot load.
            <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_18rem] xl:gap-y-[1.6rem]">
              {/* Centred beside the focus card, up to a height: a very tall card must not push it off the screen. */}
              <div className="grid min-w-0 items-center xl:items-start xl:max-h-[42rem] xl:self-stretch">
                <AssistantPanel status={status} briefing={briefing} />
              </div>
              <DashboardPage serverToday={today} briefing={briefing.briefing} />
              <div className="xl:col-span-2 xl:mx-11 xl:mt-[1.15rem]">
                <Shortcuts />
              </div>
            </div>
          )}
          {/* The key gives each date a fresh page, so nothing typed for one day reaches another. */}
          {route.page === 'day' && <DayPage key={hash} date={route.date} carry={route.carry} serverToday={today} />}
          {route.page === 'history' && <HistoryPage />}
          {route.page === 'projects' && <ProjectsPage />}
          {route.page === 'tasks' && <TasksPage />}
        </ErrorBoundary>
      </AppShell>
    </RecheckContext>
  )
}
