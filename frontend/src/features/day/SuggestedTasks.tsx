import { useCallback } from 'react'
import { getFocus } from '../../api/dashboard.ts'
import type { Task } from '../../api/tasks.ts'
import { BUTTON } from '../../components/styles.ts'
import { useLoad } from '../../hooks/useLoad.ts'
import { reason } from '../dashboard/reasons.ts'

interface Props {
  /** The day being planned: urgency is judged on it. */
  date: string
  isToday: boolean
  /** Ids already in the draft, which are not suggested again. */
  chosen: number[]
  onAdd: (task: Task) => void
}

/** The focus picks for that day. Adding one only changes the draft. */
export default function SuggestedTasks({ date, isToday, chosen, onAdd }: Props) {
  const load = useCallback(() => getFocus(date), [date])
  const focus = useLoad(load)

  // Help, not a requirement: the editor works without it.
  if (focus.error) return <p className="text-sm text-slate-600">Suggestions are not available right now.</p>

  const suggestions = focus.data?.items.filter((item) => !chosen.includes(item.task.id)) ?? []
  if (suggestions.length === 0 || chosen.length >= 50) return null

  return (
    <div>
      <h4 className="text-sm font-medium">Suggested</h4>
      <ul aria-label="Suggested tasks" className="divide-y divide-slate-200 rounded border border-slate-200 bg-white">
        {suggestions.map((item) => (
          <li key={item.task.id} className="flex flex-wrap items-center justify-between gap-2 p-2">
            <div className="min-w-0 flex-1 basis-64">
              <p className="break-words">{item.task.title}</p>
              <p className="text-sm text-slate-600">{reason(item, isToday)}</p>
            </div>
            <button
              type="button"
              className={BUTTON}
              aria-label={`Add suggested ${item.task.title}`}
              onClick={() => onAdd(item.task)}
            >
              Add
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
