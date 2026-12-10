import { useEffect, useState } from 'react'
import { listProjects, type Project } from '../../api/projects.ts'

interface Result {
  archived: boolean
  projects?: Project[]
  error?: string
}

/** Loads one view of the project list. Call reload after changing a project. */
export function useProjects(archived: boolean) {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState<Result>()

  useEffect(() => {
    // A slow reply for a view the user has left must not overwrite the current one.
    let stale = false
    listProjects(archived ? 'ARCHIVED' : undefined).then(
      (projects) => {
        if (!stale) setResult({ archived, projects })
      },
      (error: Error) => {
        if (!stale) setResult({ archived, error: error.message })
      },
    )
    return () => {
      stale = true
    }
  }, [archived, version])

  const current = result?.archived === archived ? result : undefined
  return {
    projects: current?.projects,
    error: current?.error,
    reload: () => setVersion((v) => v + 1),
  }
}
