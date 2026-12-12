import { useState } from 'react'
import { savePlan, type Day } from '../../api/days.ts'
import type { Task } from '../../api/tasks.ts'
import { Field, FormPanel } from '../../components/Form.tsx'
import { BUTTON } from '../../components/styles.ts'
import { formatDay } from '../../dates.ts'
import { useSave } from '../../hooks/useSave.ts'
import { toPlanEntry, type PlanEntry } from './plan.ts'
import TaskPicker from './TaskPicker.tsx'

interface Props {
  day: Day
  /** The tasks to start with. Read once: later changes to the day do not overwrite the draft. */
  initial: PlanEntry[]
  onSaved: () => void
  onCancel: () => void
}

export default function PlanEditor({ day, initial, onSaved, onCancel }: Props) {
  const [outcomes, setOutcomes] = useState(() =>
    [1, 2, 3].map((position) => day.outcomes.find((o) => o.position === position)?.text ?? ''),
  )
  const [entries, setEntries] = useState(initial)
  const [selected, setSelected] = useState<Task | null>(null)
  const { saving, failure, submit } = useSave(() => {
    // A task picked in the list counts, even if "Add" was not clicked.
    const planned = selected ? [...entries, toPlanEntry(selected)] : entries
    return savePlan(day.date, { outcomes, taskIds: planned.map((entry) => entry.taskId) })
  }, onSaved)

  function move(index: number, by: number) {
    const next = [...entries]
    const [entry] = next.splice(index, 1)
    next.splice(index + by, 0, entry)
    setEntries(next)
  }

  return (
    <FormPanel
      title={`Plan for ${formatDay(day.date)}`}
      submitLabel="Save plan"
      saving={saving}
      failure={failure}
      onSubmit={submit}
      onCancel={onCancel}
    >
      <p className="text-sm text-slate-600">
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
        <p className="text-sm text-slate-600">No tasks chosen yet.</p>
      ) : (
        <ol aria-label="Chosen tasks" className="divide-y divide-slate-200 rounded border border-slate-200 bg-white">
          {entries.map((entry, index) => (
            <li key={entry.taskId} className="flex flex-wrap items-center justify-between gap-2 p-2">
              <div className="min-w-0 flex-1">
                <p className="break-words">{entry.title}</p>
                <p className="text-sm break-all text-slate-600">{entry.projectName}</p>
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
