import { useState } from 'react'
import { getToday, savePlan, type Day } from '../../api/days.ts'
import { listTasks, type Task } from '../../api/tasks.ts'
import { Field, FormPanel } from '../../components/Form.tsx'
import { BUTTON, INNER_LIST } from '../../components/styles.ts'
import { formatDay } from '../../dates.ts'
import { useSave } from '../../hooks/useSave.ts'
import { useUnsaved } from '../../unsaved.ts'
import { mergeDraft, toPlanEntry, type PlanEntry } from './plan.ts'
import SuggestedTasks from './SuggestedTasks.tsx'
import TaskPicker from './TaskPicker.tsx'

interface Props {
  day: Day
  /** The tasks to start with. Read once: later changes to the day do not overwrite the draft. */
  initial: PlanEntry[]
  /** Given the date saved to, which changes if the draft was moved to a new day. */
  onSaved: (date: string) => void
  onCancel: () => void
}

export default function PlanEditor({ day, initial, onSaved, onCancel }: Props) {
  const [outcomes, setOutcomes] = useState(() =>
    [1, 2, 3].map((position) => day.outcomes.find((o) => o.position === position)?.text ?? ''),
  )
  const [entries, setEntries] = useState(initial)
  const [selected, setSelected] = useState<Task | null>(null)
  // The day being saved to. It only differs from the day shown after a move past midnight.
  const [target, setTarget] = useState(day)
  const [leftOut, setLeftOut] = useState<string[]>([])
  const [dropped, setDropped] = useState<string[]>([])
  const [moveError, setMoveError] = useState<string | null>(null)
  // A task picked in the list counts, even if "Add" was not clicked.
  const planned = selected ? [...entries, toPlanEntry(selected)] : entries
  const done = useUnsaved([outcomes, planned.map((entry) => entry.taskId)])
  const { saving, failure, submit, reset } = useSave(
    () => savePlan(target.date, { outcomes, taskIds: planned.map((entry) => entry.taskId) }),
    () => {
      done()
      onSaved(target.date)
    },
  )
  // The server refuses a plan with 409 only when its day is over.
  const ended = failure?.status === 409

  async function moveToToday() {
    setMoveError(null)
    try {
      const [today, open] = await Promise.all([getToday(), listTasks({ sort: 'PRIORITY' })])
      // Every draft task is checked, saved or not. The open list holds exactly what the server
      // still lets you plan: not done, not deleted, not in an archived project.
      const plannable = planned.filter((entry) => open.some((task) => task.id === entry.taskId))
      setDropped(planned.filter((entry) => !plannable.includes(entry)).map((entry) => entry.title))
      const merged = mergeDraft(today, outcomes, plannable)
      setTarget(today)
      setOutcomes(merged.outcomes)
      setEntries(merged.entries)
      setSelected(null)
      setLeftOut(merged.leftOut)
      reset()
    } catch (e) {
      setMoveError((e as Error).message)
    }
  }

  function move(index: number, by: number) {
    const next = [...entries]
    const [entry] = next.splice(index, 1)
    next.splice(index + by, 0, entry)
    setEntries(next)
  }

  return (
    <FormPanel
      title={`Plan for ${formatDay(target.date)}`}
      submitLabel="Save plan"
      saving={saving}
      failure={failure}
      onSubmit={submit}
      onCancel={() => {
        done()
        onCancel()
      }}
    >
      {ended && (
        <div role="alert" className="rounded border border-warning/40 bg-warning/10 p-3 text-sm">
          <p>This day has ended, so its plan can no longer be changed. Your draft is still here.</p>
          <button type="button" className={`${BUTTON} mt-2`} onClick={moveToToday}>
            Move my draft to today
          </button>
          {moveError && <p className="mt-2 text-danger">Could not load today: {moveError}</p>}
        </div>
      )}
      {target !== day && (
        <p role="status" className="text-sm text-muted">
          Your draft is now with today's plan. Check it, then save.
          {dropped.length > 0 && ` Left out as finished or no longer plannable: ${dropped.join('; ')}.`}
          {leftOut.length > 0 && ` No free outcome for: ${leftOut.join('; ')}`}
        </p>
      )}

      <p className="text-sm text-muted">
        Outcomes are results in your own words. Tasks are picked from your task list below.
      </p>

      {outcomes.map((text, index) => (
        <Field key={index} label={`Outcome ${index + 1}`}>
          {(control) => (
            <input
              {...control}
              value={text}
              maxLength={200}
              onChange={(e) => setOutcomes(outcomes.map((old, i) => (i === index ? e.target.value : old)))}
            />
          )}
        </Field>
      ))}

      {entries.length === 0 ? (
        <p className="text-sm text-muted">No tasks chosen yet.</p>
      ) : (
        <ol aria-label="Chosen tasks" className={INNER_LIST}>
          {entries.map((entry, index) => (
            <li key={entry.taskId} className="flex flex-wrap items-center justify-between gap-2 p-3">
              <div className="min-w-0 flex-1 max-sm:basis-full">
                <p className="break-words">{entry.title}</p>
                <p className="text-sm break-all text-muted">{entry.projectName}</p>
              </div>
              <div className="flex gap-1">
                <button
                  type="button"
                  className={BUTTON}
                  disabled={index === 0}
                  aria-label={`Move ${entry.title} up`}
                  onClick={() => move(index, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className={BUTTON}
                  disabled={index === entries.length - 1}
                  aria-label={`Move ${entry.title} down`}
                  onClick={() => move(index, 1)}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className={BUTTON}
                  aria-label={`Remove ${entry.title}`}
                  onClick={() => setEntries(entries.filter((e) => e.taskId !== entry.taskId))}
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}

      <SuggestedTasks
        date={target.date}
        isToday={target.date === target.today}
        chosen={entries.map((entry) => entry.taskId)}
        onAdd={(task) => {
          setEntries([...entries, toPlanEntry(task)])
          // Otherwise saving would add the same task a second time.
          if (selected?.id === task.id) setSelected(null)
        }}
      />

      <TaskPicker
        chosen={entries.map((entry) => entry.taskId)}
        error={failure?.fieldErrors.taskIds}
        selected={selected}
        onSelect={setSelected}
        onAdd={(task) => {
          setEntries([...entries, toPlanEntry(task)])
          setSelected(null)
        }}
      />
    </FormPanel>
  )
}
