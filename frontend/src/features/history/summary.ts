import type { DaySummary } from '../../api/days.ts'
import { addDays } from '../../dates.ts'

export interface Period {
  planned: number
  completed: number
}

/**
 * The last `length` days before today. Today is left out because it is not over. The totals are
 * added up before dividing, so a day with one task does not weigh as much as a day with ten.
 */
export function lastDays(days: DaySummary[], today: string, length: number): Period {
  const first = addDays(today, -length)
  return days
    .filter((day) => day.date >= first && day.date < today)
    .reduce(
      (sum, day) => ({ planned: sum.planned + day.planned, completed: sum.completed + day.completed }),
      { planned: 0, completed: 0 },
    )
}

/** A dash when nothing was planned: that is not the same as doing none of it. */
export function formatRate({ planned, completed }: Period) {
  return planned === 0 ? '–' : `${Math.round((completed / planned) * 100)}%`
}
