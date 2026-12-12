import type { Day } from '../../api/days.ts'
import { BUTTON } from '../../components/styles.ts'
import { addDays } from '../../dates.ts'
import { withCarried } from './plan.ts'
import PlanEditor from './PlanEditor.tsx'
import { useDay } from './useDay.ts'

interface Props {
  day: Day
  onSaved: (date: string) => void
  onCancel: () => void
}

/** The plan editor, prefilled with the previous day's unfinished tasks. Nothing is saved yet. */
export default function CarryEditor({ day, onSaved, onCancel }: Props) {
  const previous = useDay(addDays(day.date, -1))

  if (previous.error) {
    return (
      <p role="alert" className="text-sm text-red-700">
        Could not load the unfinished tasks: {previous.error}{' '}
        <button type="button" className="underline" onClick={previous.reload}>
          Try again
        </button>{' '}
        <button type="button" className={BUTTON} onClick={onCancel}>
          Cancel
        </button>
      </p>
    )
  }
  if (!previous.day) return <p className="text-slate-600">Loading unfinished tasks…</p>

  return <PlanEditor day={day} initial={withCarried(day, previous.day)} onSaved={onSaved} onCancel={onCancel} />
}
