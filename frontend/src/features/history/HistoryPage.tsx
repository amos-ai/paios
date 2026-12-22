import { useCallback, useState } from 'react'
import { getHistory, getToday, type DaySummary } from '../../api/days.ts'
import Badge from '../../components/Badge.tsx'
import LoadError from '../../components/LoadError.tsx'
import { CARD, INPUT, LIST } from '../../components/styles.ts'
import { addDays, formatDay } from '../../dates.ts'
import { useLoad } from '../../hooks/useLoad.ts'
import { formatRate, lastDays } from './summary.ts'

const RANGES = [30, 90, 365]

export default function HistoryPage() {
  const [range, setRange] = useState(30)
  const load = useCallback(async () => {
    // The server says what today is, so ask it first.
    const { today } = await getToday()
    return { today, days: await getHistory(addDays(today, -range), today) }
  }, [range])
  const { data, error, reload } = useLoad(load)

  return (
    <section aria-labelledby="history-heading" className="mt-8 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="history-heading" className="text-xl font-semibold">
          History
        </h2>
        <label className="flex items-center gap-2 text-sm">
          Show
          <select className={INPUT} value={range} onChange={(e) => setRange(Number(e.target.value))}>
            {RANGES.map((days) => (
              <option key={days} value={days}>
                Last {days} days
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && (
        <LoadError what="the history" error={error} onRetry={reload} />
      )}
      {!error && !data && <p className="text-muted">Loading the history…</p>}
      {data && <Days today={data.today} days={data.days} />}
    </section>
  )
}

function Days({ today, days }: { today: string; days: DaySummary[] }) {
  if (days.length === 0) return <p className="text-muted">Nothing planned or reviewed in this period.</p>

  return (
    <>
      <dl className="grid gap-3 sm:grid-cols-3">
        {[7, 30].map((length) => {
          const period = lastDays(days, today, length)
          return (
            <div key={length} className={`${CARD} p-3`}>
              <dt className="text-sm text-muted">Last {length} days</dt>
              <dd>
                <span className="block text-2xl font-semibold">{formatRate(period)}</span>
                <span className="text-sm text-muted">
                  {period.planned === 0
                    ? 'No tasks on finished days yet'
                    : `${period.completed} of ${period.planned} planned tasks done`}
                </span>
              </dd>
            </div>
          )
        })}
        <div className={`${CARD} p-3`}>
          <dt className="text-sm text-muted">Days reviewed</dt>
          <dd className="text-2xl font-semibold">{days.filter((day) => day.reviewed).length}</dd>
        </div>
      </dl>
      <p className="text-sm text-muted">The percentages cover finished days, so today is not included.</p>

      <ul aria-label="Days" className={LIST}>
        {days.map((day) => (
          <li key={day.date} className="p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <a className="underline" href={`#day/${day.date}`}>
                {formatDay(day.date)}
              </a>
              <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
                <span>
                  {day.planned === 0 ? 'No tasks planned' : `${day.completed} of ${day.planned} tasks`}
                </span>
                {day.outcomesSet > 0 && (
                  <span>
                    {day.outcomesAchieved} of {day.outcomesSet} outcomes
                  </span>
                )}
                {day.reviewed && <Badge tone="green">Reviewed</Badge>}
                {day.date === today && <Badge tone="neutral">In progress</Badge>}
              </p>
            </div>
            {day.planned > 0 && (
              // The numbers above say the same, so the bar is hidden from screen readers.
              <div aria-hidden="true" className="mt-2 h-2 rounded bg-raised">
                <div
                  className="h-2 rounded bg-accent"
                  style={{ width: `${(day.completed / day.planned) * 100}%` }}
                />
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}
