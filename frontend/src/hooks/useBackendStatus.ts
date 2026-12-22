import { useCallback, useEffect, useRef, useState } from 'react'
import { isBackendUp } from '../api/health.ts'

export type BackendStatus = 'checking' | 'online' | 'unreachable'

/** Checked on load, whenever the window regains focus, and on recheck, so it does not go stale in an open tab. */
export function useBackendStatus() {
  const [status, setStatus] = useState<BackendStatus>('checking')
  const latest = useRef(0)

  const recheck = useCallback(async () => {
    // Only the newest check counts: a slow earlier one must not overwrite it.
    const current = ++latest.current
    const up = await isBackendUp()
    if (current === latest.current) setStatus(up ? 'online' : 'unreachable')
  }, [])

  useEffect(() => {
    recheck()
    window.addEventListener('focus', recheck)
    return () => window.removeEventListener('focus', recheck)
  }, [recheck])

  return { status, recheck }
}
