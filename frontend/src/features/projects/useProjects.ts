import { useCallback } from 'react'
import { listProjects } from '../../api/projects.ts'
import { useLoad } from '../../hooks/useLoad.ts'

/** Loads one view of the project list. Call reload after changing a project. */
export function useProjects(archived: boolean) {
  const load = useCallback(() => listProjects(archived ? 'ARCHIVED' : undefined), [archived])
  const { data, error, reload } = useLoad(load)
  return { projects: data, error, reload }
}
