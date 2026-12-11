import type { Day, DayItem } from '../../api/days.ts'
import Badge from '../../components/Badge.tsx'
import { PRIORITY_LABELS, PRIORITY_TONES } from '../../components/priority.ts'
import { BUTTON } from '../../components/styles.ts'
import { formatDueDate, TASK_STATUS_LABELS, TASK_STATUS_TONES } from '../tasks/labels.ts'

interface Props {
  day: Day
  /** True while a change is being saved. */
  busy: boolean
  onAchieved: (position: number, achieved: boolean) => void
  onToggle: (item: DayItem) => void
}

export default function PlanView({ day, busy, onAchieved, onToggle }: Props) {
  const isToday = day.date === day.today
  const unfinished = day.planned - day.completed

  return (
    <div className="space-y-4">
      <section aria-labelledby="outcomes-heading">
        <h3 id="outcomes-heading" className="font-semibold">
          Outcomes
        </h3>
        {day.outcomes.length === 0 ? (
          <p className="text-slate-600">No outcomes set.</p>
        ) : (
          <ul className="mt-2 space-y-1">
            {day.outcomes.map((outcome) => (
              <li key={outcome.position}>
                <label className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    className="mt-1.5"
                    checked={outcome.achieved}
                    disabled={busy || !day.reviewEditable}
                    onChange={(e) => onAchieved(outcome.position, e.target.checked)}
                  />
                  <span className="break-words">{outcome.text}</span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="planned-heading">
        <h3 id="planned-heading" className="font-semibold">
          Planned tasks
        </h3>
        {day.planned === 0 ? (
          <p className="text-slate-600">
            No tasks planned.
            {day.planEditable && day.outcomes.length > 0 && ' To add tasks from your task list, click "Edit plan".'}
          </p>
        ) : (
          <>
            <p className="text-sm text-slate-600">
              {day.completed} of {day.planned} done
              {day.date < day.today && unfinished > 0 && `, ${unfinished} unfinished`}
            </p>
            <ol className="mt-2 divide-y divide-slate-200 rounded-lg border border-slate-200">
              {day.tasks.map((item, index) => (
                <li key={item.taskId ?? `removed-${index}`} className="flex flex-wrap items-start justify-between gap-3 p-3">
                  <div className="min-w-0 flex-1">
                    <h4 className="break-words">{item.title}</h4>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                      {item.projectName && (
                        <span className="break-all">
                          {item.projectName}
                          {item.projectStatus === 'ARCHIVED' && ' (archived)'}
                        </span>
                      )}
                      {item.priority && (
                        <Badge tone={PRIORITY_TONES[item.priority]}>{PRIORITY_LABELS[item.priority]} priority</Badge>
                      )}
                      {item.status && (
                        <Badge tone={TASK_STATUS_TONES[item.status]}>{TASK_STATUS_LABELS[item.status]}</Badge>
                      )}
                      {item.dueDate && <span>Due {formatDueDate(item.dueDate)}</span>}
                      {item.removed && <Badge tone="neutral">Task deleted</Badge>}
                      {item.completedOnDay && <Badge tone="green">Done on this day</Badge>}
                    </p>
                  </div>
                  {/* Only today: completing from another day would not count for that day. */}
                  {isToday && !item.removed && (
                    <button
                      type="button"
                      className={BUTTON}
                      disabled={busy}
                      aria-label={`${item.status === 'DONE' ? 'Reopen' : 'Complete'} ${item.title}`}
                      onClick={() => onToggle(item)}
                    >
                      {item.status === 'DONE' ? 'Reopen' : 'Complete'}
                    </button>
                  )}
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
    </div>
  )
}
