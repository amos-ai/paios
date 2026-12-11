import { useEffect, useState } from 'react'

interface Result<T> {
  load: () => Promise<T>
  data?: T
  error?: string
}

/**
 * Runs load, and runs it again when it changes or on reload. Wrap load in useCallback.
 * data and error are both undefined while the current load is still running.
 */
export function useLoad<T>(load: () => Promise<T>) {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState<Result<T>>()

  useEffect(() => {
    // A slow reply to an earlier request must not overwrite a newer one.
    let stale = false
    load().then(
      (data) => {
        if (!stale) setResult({ load, data })
      },
      (error: Error) => {
        if (!stale) setResult({ load, error: error.message })
      },
    )
    return () => {
      stale = true
    }
  }, [load, version])

  const current = result?.load === load ? result : undefined
  return { data: current?.data, error: current?.error, reload: () => setVersion((v) => v + 1) }
}
