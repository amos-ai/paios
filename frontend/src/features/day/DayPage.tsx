import { useState } from 'react'
import { setAchieved, type DayItem } from '../../api/days.ts'
import { setTaskStatus } from '../../api/tasks.ts'
import LoadError from '../../components/LoadError.tsx'
import { BUTTON, MESSAGE, PRIMARY_BUTTON, TITLE } from '../../components/styles.ts'
import { addDays, formatDay } from '../../dates.ts'
import CarryEditor from './CarryEditor.tsx'
import { planEntries } from './plan.ts'
import PlanEditor from './PlanEditor.tsx'
import PlanView from './PlanView.tsx'
import ReviewForm from './ReviewForm.tsx'
import { useDay } from './useDay.ts'

interface Props {
  /** Leave out for today. */
  date?: string
  /** Open the editor with the previous day's unfinished tasks. */
  carry?: boolean
}

export default function DayPage({ date, carry = false }: Props) {
  const { day, error, reload } = useDay(date)
  const [editing, setEditing] = useState(carry)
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

  /** saved is the date written to, or null if nothing was. */
  function closeEditor(saved: string | null) {
    // Leaving the carry address gives a fresh page, so a reload does not open the editor again.
    if (carry) {
      window.location.hash = `#day/${saved ?? date}`
      return
    }
    setEditing(false)
    if (!saved) return
    // A draft moved past midnight was saved to another date than this page's.
    if (date && saved !== date) window.location.hash = `#day/${saved}`
    else reload()
  }

  if (error) {
    return <LoadError boxed what="the day" error={error} onRetry={reload} />
  }
  if (!day) return <p className={MESSAGE}>Loading the day…</p>

  const isToday = day.date === day.today

  return (
    <section aria-labelledby="day-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="day-heading" className={TITLE}>
          {isToday ? 'Today, ' : ''}
          {formatDay(day.date)}
        </h2>
        {/* Narrower on a phone, so the three controls fit on one line. */}
        <div className="flex flex-wrap items-center gap-2 max-sm:gap-1.5 max-sm:*:px-2">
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
        <p role="alert" className="text-sm text-danger">
          {actionError}
        </p>
      )}

      {editing && day.planEditable ? (
        carry ? (
          <CarryEditor day={day} onSaved={closeEditor} onCancel={() => closeEditor(null)} />
        ) : (
          <PlanEditor
            day={day}
            initial={planEntries(day)}
            onSaved={closeEditor}
            onCancel={() => closeEditor(null)}
          />
        )
      ) : (
        <>
          {day.planEditable ? (
            <div className="flex flex-wrap gap-2">
              <button type="button" className={PRIMARY_BUTTON} onClick={() => setEditing(true)}>
                Edit plan
              </button>
              {isToday && (
                <a className={BUTTON} href={`#day/${addDays(day.date, 1)}/carry`}>
                  Plan tomorrow
                </a>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted">Past plans are read-only.</p>
          )}
          <PlanView
            day={day}
            busy={busy}
            onAchieved={(position, achieved) => act('the outcome', () => setAchieved(day.date, position, achieved))}
            onToggle={toggle}
          />
        </>
      )}

      {/* Outside the choice above, so editing the plan does not throw away a half-written review. */}
      {day.reviewEditable ? (
        <ReviewForm day={day} />
      ) : (
        <p className={MESSAGE}>You can review this day once it arrives.</p>
      )}
    </section>
  )
}
