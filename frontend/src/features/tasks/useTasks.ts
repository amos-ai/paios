import { useCallback } from 'react'
import { listProjects } from '../../api/projects.ts'
import { listTasks } from '../../api/tasks.ts'
import { useLoad } from '../../hooks/useLoad.ts'
import { toQuery, type Filters } from './filters.ts'

export function useTasks({ projectId, status, priority, sort }: Filters) {
  const load = useCallback(
    () => listTasks(toQuery({ projectId, status, priority, sort })),
    [projectId, status, priority, sort],
  )
  const { data, error, reload } = useLoad(load)
  return { tasks: data, error, reload }
}

/** Archived projects too, so that their tasks can still be found. */
async function loadAllProjects() {
  const [current, archived] = await Promise.all([listProjects(), listProjects('ARCHIVED')])
  return [...current, ...archived]
}

export function useAllProjects() {
  const { data, error, reload } = useLoad(loadAllProjects)
  return { projects: data, error, reload }
}
