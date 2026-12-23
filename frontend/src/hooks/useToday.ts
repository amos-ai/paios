import { useEffect } from 'react'
import { getToday } from '../api/days.ts'
import { useLoad } from './useLoad.ts'

/** The server's date, read again when the window regains focus. Undefined while it is unknown. */
export function useToday() {
  const { data, reload } = useLoad(getToday)

  useEffect(() => {
    window.addEventListener('focus', reload)
    return () => window.removeEventListener('focus', reload)
  })

  return data?.today
}
