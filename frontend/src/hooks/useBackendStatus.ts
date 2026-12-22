import { useEffect, useState } from 'react'
import { isBackendUp } from '../api/health.ts'

export type BackendStatus = 'checking' | 'online' | 'unreachable'

/** Checked on load and whenever the window regains focus, so it does not go stale in an open tab. */
export function useBackendStatus() {
  const [status, setStatus] = useState<BackendStatus>('checking')

  useEffect(() => {
    // Only the newest check counts: a slow earlier one must not overwrite it.
    let latest = 0
    async function check() {
      const current = ++latest
      const up = await isBackendUp()
      if (current === latest) setStatus(up ? 'online' : 'unreachable')
    }
    check()
    window.addEventListener('focus', check)
    return () => {
      latest = -1
      window.removeEventListener('focus', check)
    }
  }, [])

  return status
}
