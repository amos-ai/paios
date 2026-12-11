import { useState } from 'react'
import { setAchieved, type DayItem } from '../../api/days.ts'
import { setTaskStatus } from '../../api/tasks.ts'
import { BUTTON } from '../../components/styles.ts'
import { addDays, formatDay } from '../../dates.ts'
import PlanView from './PlanView.tsx'
import { useDay } from './useDay.ts'

interface Props {
  /** Leave out for today. */
  date?: string
}

export default function DayPage({ date }: Props) {
  const { day, error, reload } = useDay(date)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  async function act(what: string, action: () => Promise<unknown>) {
    setBusy(true)
    setActionError(null)
    try {
      await action()
      reload()
    } catch (e) {
      setActionError(`Could not update ${what}: ${(e as Error).message}`)
    } finally {
      setBusy(false)
    }
  }

  function toggle(item: DayItem) {
    // The task module does the work; the day is only reloaded.
    act(item.title, () => setTaskStatus(item.taskId!, item.status === 'DONE' ? 'TODO' : 'DONE'))
  }

  if (error) {
    return (
      <div role="alert" className="mt-8 text-sm text-red-700">
        Could not load the day: {error}{' '}
        <button type="button" className="underline" onClick={reload}>
          Try again
        </button>
      </div>
    )
  }
  if (!day) return <p className="mt-8 text-slate-600">Loading the day…</p>

  const isToday = day.date === day.today

  return (
    <section aria-labelledby="day-heading" className="mt-8 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="day-heading" className="text-xl font-semibold">
          {isToday ? 'Today, ' : ''}
          {formatDay(day.date)}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <a className={BUTTON} href={`#day/${addDays(day.date, -1)}`}>
            Previous day
          </a>
          <input
            type="date"
            aria-label="Go to date"
            className={BUTTON}
            min="2000-01-01"
            max="2099-12-31"
            value={day.date}
            onChange={(e) => {
              if (e.target.value) window.location.hash = `#day/${e.target.value}`
            }}
          />
          <a className={BUTTON} href={`#day/${addDays(day.date, 1)}`}>
            Next day
          </a>
          {!isToday && (
            <a className={BUTTON} href="#today">
              Today
            </a>
          )}
        </div>
      </div>

      {actionError && (
        <p role="alert" className="text-sm text-red-700">
          {actionError}
        </p>
      )}

      <PlanView
        day={day}
        busy={busy}
        onAchieved={(position, achieved) => act('the outcome', () => setAchieved(day.date, position, achieved))}
        onToggle={toggle}
      />
    </section>
  )
}
