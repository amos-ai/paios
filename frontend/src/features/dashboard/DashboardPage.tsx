import { useState } from 'react'
import { addTaskToDay, getDashboard, type FocusItem } from '../../api/dashboard.ts'
import { getToday, type DayItem } from '../../api/days.ts'
import { listTasks, setTaskStatus } from '../../api/tasks.ts'
import LoadError from '../../components/LoadError.tsx'
import { MESSAGE } from '../../components/styles.ts'
import { useLoad } from '../../hooks/useLoad.ts'
import AreaPanel from './AreaPanel.tsx'
import AttentionPanel from './AttentionPanel.tsx'
import FocusPanel from './FocusPanel.tsx'
import PlanCard from './PlanCard.tsx'

interface Props {
  /** Also called on "Try again", so the backend status outside this page is checked too. */
  onRetry?: () => void
}

// Outside the component, so that it stays the same function between renders.
const getOpenTasks = () => listTasks({ sort: 'DUE_DATE' })

/** Loads everything and shares it out: the widgets never load anything themselves. */
export default function DashboardPage({ onRetry }: Props) {
  const { data, error, reload } = useLoad(getDashboard)
  // The dashboard has only the plan's counts. The tasks come from the day, and the rest works without them.
  const day = useLoad(getToday)
  // For what is coming up: the dashboard only has what is already due.
  const openTasks = useLoad(getOpenTasks)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<{ card: 'focus' | 'plan'; text: string } | null>(null)

  async function act(card: 'focus' | 'plan', what: string, action: () => Promise<unknown>) {
    // The checkboxes stay enabled while saving, because disabling one would lose the keyboard's place.
    if (busy) return
    setBusy(true)
    setActionError(null)
    try {
      await action()
    } catch (e) {
      setActionError({ card, text: `Could not ${what}: ${(e as Error).message}` })
    } finally {
      // Also after a failure: the date or the task may have changed meanwhile.
      reload()
      day.reload()
      openTasks.reload()
      setBusy(false)
    }
  }

  function add(item: FocusItem, today: string) {
    act('focus', `add ${item.task.title}`, () => addTaskToDay(today, item.task.id))
  }

  function toggle(item: DayItem) {
    act('plan', `update ${item.title}`, () => setTaskStatus(item.taskId!, item.completedOnDay ? 'TODO' : 'DONE'))
  }

  function retry() {
    onRetry?.()
    reload()
    day.reload()
    openTasks.reload()
  }

  if (error) return <LoadError boxed what="the dashboard" error={error} onRetry={retry} />
  if (!data) return <p className={MESSAGE}>Loading the dashboard…</p>

  // No wrapper: the pieces are cells of the grid in App, so the focus can sit beside the assistant.
  return (
    <>
      <FocusPanel data={data} busy={busy} error={actionError?.card === 'focus' ? actionError.text : null} onAdd={(item) => add(item, data.today)} />
      <div className="grid gap-5 md:grid-cols-2 xl:col-span-2 xl:min-h-[18.9rem] xl:grid-cols-[minmax(0,445fr)_minmax(0,347fr)_minmax(0,475fr)]">
        <PlanCard
          plan={data.plan}
          tasks={day.data?.tasks}
          tasksFailed={Boolean(day.error)}
          error={actionError?.card === 'plan' ? actionError.text : null}
          onToggle={toggle}
        />
        <AttentionPanel
          attention={data.attention}
          today={data.today}
          openTasks={openTasks.data}
          openTasksFailed={Boolean(openTasks.error)}
        />
        <div className="grid min-w-0 md:max-xl:col-span-2">
          <AreaPanel areas={data.areas} />
        </div>
      </div>
    </>
  )
}
