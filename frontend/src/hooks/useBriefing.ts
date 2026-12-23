import { useEffect, useRef, useState } from 'react'
import { generateBriefing, getLatestBriefing, type Briefing } from '../api/briefings.ts'
import { useLoad } from './useLoad.ts'

export type BriefingState = ReturnType<typeof useBriefing>

/**
 * The latest briefing, and the generating of a new one. It lives in App, because writing one can take minutes and
 * must survive a change of page. serverToday is the server's date as last read.
 */
export function useBriefing(serverToday?: string) {
  const { data: latest, error, reload } = useLoad(getLatestBriefing)
  const [generating, setGenerating] = useState(false)
  const [failure, setFailure] = useState<string>()
  /** Written since the page was opened. */
  const [written, setWritten] = useState<Briefing>()

  // After midnight, because the daily limit starts again. An unchanged reply does not ask again.
  const readOn = latest?.today
  const reloadLatest = useRef(reload)
  useEffect(() => {
    reloadLatest.current = reload
  })
  useEffect(() => {
    if (serverToday && readOn && readOn < serverToday) reloadLatest.current()
  }, [serverToday, readOn])

  async function generate() {
    setGenerating(true)
    setFailure(undefined)
    setWritten(undefined)
    try {
      setWritten(await generateBriefing())
    } catch (e) {
      setFailure((e as Error).message)
    } finally {
      setGenerating(false)
      // Also after a failure: the limit may have been reached in another tab.
      reloadLatest.current()
    }
  }

  // The new one shows at once, even if reading it again fails.
  const saved = latest?.briefing ?? undefined
  const briefing = written && written.id > (saved?.id ?? 0) ? written : saved
  return { latest, error, reload, briefing, generating, failure, justWritten: Boolean(written), generate }
}
