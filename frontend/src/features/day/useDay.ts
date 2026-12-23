import { useCallback } from 'react'
import { getDay, getToday } from '../../api/days.ts'
import { useLoad } from '../../hooks/useLoad.ts'

/** One day, or today when no date is given. Reloading keeps the current data on screen, also if it fails: a form may be open. */
export function useDay(date?: string) {
  const load = useCallback(() => (date ? getDay(date) : getToday()), [date])
  const { last, error, reload } = useLoad(load)
  return { day: last, error, reload }
}
