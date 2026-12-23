import type { Day } from '../../api/days.ts'
import LoadError from '../../components/LoadError.tsx'
import { BUTTON, MESSAGE } from '../../components/styles.ts'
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
      <LoadError boxed what="the unfinished tasks" error={previous.error} onRetry={previous.reload}>
        {' '}
        <button type="button" className={BUTTON} onClick={onCancel}>
          Cancel
        </button>
      </LoadError>
    )
  }
  if (!previous.day) return <p className={MESSAGE}>Loading unfinished tasks…</p>

  return <PlanEditor day={day} initial={withCarried(day, previous.day)} onSaved={onSaved} onCancel={onCancel} />
}
