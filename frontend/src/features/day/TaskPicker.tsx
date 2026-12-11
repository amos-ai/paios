import { useCallback, useState } from 'react'
import { listTasks, type Task } from '../../api/tasks.ts'
import { Field } from '../../components/Form.tsx'
import { PRIORITY_LABELS } from '../../components/priority.ts'
import { BUTTON } from '../../components/styles.ts'
import { useLoad } from '../../hooks/useLoad.ts'

interface Props {
  /** Ids already on the plan, which are not offered again. */
  chosen: number[]
  /** The server's message about the chosen tasks, if saving was refused. */
  error?: string
  onAdd: (task: Task) => void
}

export default function TaskPicker({ chosen, error, onAdd }: Props) {
  // Open tasks only, most important first.
  const load = useCallback(() => listTasks({ sort: 'PRIORITY' }), [])
  const tasks = useLoad(load)
  const [selected, setSelected] = useState('')

  const available = (tasks.data ?? []).filter((t) => t.projectStatus !== 'ARCHIVED' && !chosen.includes(t.id))
  const full = chosen.length >= 50

  function add() {
    const task = available.find((t) => String(t.id) === selected)
    if (!task) return
    onAdd(task)
    setSelected('')
  }

  if (tasks.error) {
    return (
      <p role="alert" className="text-sm text-red-700">
        Could not load tasks: {tasks.error}{' '}
        <button type="button" className="underline" onClick={tasks.reload}>
          Try again
        </button>
      </p>
    )
  }

  return (
    <div className="flex items-end gap-2">
      <div className="min-w-0 flex-1">
        <Field label="Add a task" error={error}>
          {(control) => (
            <select {...control} value={selected} disabled={full} onChange={(e) => setSelected(e.target.value)}>
              <option value="">{tasks.data && available.length === 0 ? 'No other open tasks' : 'Choose…'}</option>
              {available.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} — {t.projectName} ({PRIORITY_LABELS[t.priority]})
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>
      <button type="button" className={BUTTON} disabled={full || !selected} onClick={add}>
        Add
      </button>
    </div>
  )
}
