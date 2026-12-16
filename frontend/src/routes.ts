export type Route =
  /** No date means today. carry opens the editor with the previous day's unfinished tasks. */
  | { page: 'day'; date?: string; carry: boolean }
  | { page: 'dashboard' | 'history' | 'projects' | 'tasks' }

const DAY = /^#day\/(\d{4}-\d{2}-\d{2})(\/carry)?$/

/** Anything unknown, including no hash, is the dashboard. */
export function parseRoute(hash: string): Route {
  if (hash === '#history') return { page: 'history' }
  if (hash === '#projects') return { page: 'projects' }
  if (hash === '#tasks') return { page: 'tasks' }
  if (hash === '#today') return { page: 'day', carry: false }
  const day = DAY.exec(hash)
  if (day) return { page: 'day', date: day[1], carry: Boolean(day[2]) }
  return { page: 'dashboard' }
}
