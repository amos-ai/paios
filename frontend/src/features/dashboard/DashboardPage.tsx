import { useEffect, useRef, useState } from 'react'
import type { Briefing } from '../../api/briefings.ts'
import { addTaskToDay, getDashboard, type FocusItem } from '../../api/dashboard.ts'
import { getToday, type Day, type DayItem } from '../../api/days.ts'
import { listTasks, setTaskStatus } from '../../api/tasks.ts'
import LoadError from '../../components/LoadError.tsx'
import { MESSAGE } from '../../components/styles.ts'
import { useLoad } from '../../hooks/useLoad.ts'
import { useTickStatus } from '../../hooks/useTickStatus.ts'
import BriefingCard from '../briefing/BriefingCard.tsx'
import AreaPanel from './AreaPanel.tsx'
import AttentionPanel from './AttentionPanel.tsx'
import FocusPanel from './FocusPanel.tsx'
import PlanCard from './PlanCard.tsx'

interface Props {
  /** The server's date as last read. When it moves past the date shown here, everything loads again. */
  serverToday?: string
  /** The latest AI briefing. Nothing here depends on it. */
  briefing?: Briefing
}

/** A tick on its way to the server. Once saved, it counts until the plan it was made on is replaced. */
interface Tick {
  checked: boolean
  click: number
  saved: boolean
  madeOn?: Day
}

// Outside the component, so that it stays the same function between renders.
const getOpenTasks = () => listTasks({ sort: 'DUE_DATE' })

/** Loads everything and shares it out: the widgets never load anything themselves. */
export default function DashboardPage({ serverToday, briefing }: Props) {
  const { data, error, reload } = useLoad(getDashboard)
  // The dashboard has only the plan's counts. The tasks come from the day, and the rest works without them.
  const day = useLoad(getToday)
  // For what is coming up: the dashboard only has what is already due.
  const openTasks = useLoad(getOpenTasks)
  const [adding, setAdding] = useState(false)
  const [actionError, setActionError] = useState<{ card: 'focus' | 'plan'; text: string } | null>(null)
  // What the user ticked, shown at once and until the reloaded plan says the same.
  const [ticks, setTicks] = useState<ReadonlyMap<number, Tick>>(new Map())
  const clicks = useRef(0)
  const tickStatus = useTickStatus()
  // Changes run one after another, so quick clicks are all saved, and in order.
  const queue = useRef(Promise.resolve())
  const waiting = useRef(0)

  function reloadAll() {
    reload()
    day.reload()
    openTasks.reload()
  }

  // After midnight. If the reply is still the old day, the dates do not change and it is not asked again.
  const shownToday = data?.today
  const reloadLatest = useRef(reloadAll)
  const latestDay = useRef(day.data)
  useEffect(() => {
    reloadLatest.current = reloadAll
    latestDay.current = day.data
  })
  useEffect(() => {
    if (serverToday && shownToday && shownToday < serverToday) reloadLatest.current()
  }, [serverToday, shownToday])

  function act(card: 'focus' | 'plan', what: string, action: () => Promise<unknown>) {
    // An error stays while later clicks are being saved, or a quick one would hide it.
    if (waiting.current === 0) setActionError(null)
    waiting.current++
    const done = queue.current.then(async () => {
      try {
        await action()
        return true
      } catch (e) {
        setActionError({ card, text: `Could not ${what}: ${(e as Error).message}` })
        return false
      } finally {
        waiting.current--
        // Also after a failure: the date or the task may have changed meanwhile.
        reloadAll()
      }
    })
    queue.current = done.then(() => undefined)
    return done
  }

  async function add(item: FocusItem, today: string) {
    setAdding(true)
    await act('focus', `add ${item.task.title}`, () => addTaskToDay(today, item.task.id))
    setAdding(false)
  }

  function isTicked(item: DayItem) {
    const tick = ticks.get(item.taskId ?? -1)
    return tick && (!tick.saved || tick.madeOn === day.data) ? tick.checked : item.completedOnDay
  }

  async function toggle(item: DayItem, checked: boolean) {
    const id = item.taskId!
    const click = ++clicks.current
    const status = tickStatus(id, item.status, checked)
    setTicks((old) => new Map(old).set(id, { checked, click, saved: false }))
    const saved = await act('plan', `update ${item.title}`, () => setTaskStatus(id, status))
    setTicks((old) => {
      // A later click on the same task is still on its way, and decides.
      if (old.get(id)?.click !== click) return old
      const next = new Map(old)
      if (saved) next.set(id, { checked, click, saved, madeOn: latestDay.current })
      else next.delete(id)
      return next
    })
  }

  if (error) return <LoadError boxed what="the dashboard" error={error} onRetry={reloadAll} />
  if (!data) return <p className={MESSAGE}>Loading the dashboard…</p>

  // No wrapper: the pieces are cells of the grid in App, so the focus can sit beside the assistant.
  return (
    <>
      <FocusPanel data={data} busy={adding} error={actionError?.card === 'focus' ? actionError.text : null} onAdd={(item) => add(item, data.today)} />
      {briefing && (
        <div className="grid min-w-0 xl:col-span-2">
          <BriefingCard briefing={briefing} today={data.today} focusIds={data.focus.map((item) => item.task.id)} />
        </div>
      )}
      <div className="grid gap-5 md:grid-cols-2 xl:col-span-2 xl:min-h-[18.9rem] xl:grid-cols-[minmax(0,445fr)_minmax(0,347fr)_minmax(0,475fr)]">
        <PlanCard
          plan={data.plan}
          tasks={day.data?.tasks.map((item) => ({ ...item, completedOnDay: isTicked(item) }))}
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
