import { useEffect, useState } from 'react'
import type { BackendStatus } from '../../hooks/useBackendStatus.ts'
import CommandBar from './CommandBar.tsx'
import { greeting } from './greeting.ts'
import Orb from './Orb.tsx'

function words(status: BackendStatus, hour: number) {
  if (status === 'checking') return ['Connecting…', 'Looking for the PAIOS backend.']
  if (status === 'unreachable') {
    return ['Systems offline', 'PAIOS cannot reach its backend. It checks again when you return to this window.']
  }
  return [greeting(hour), 'PAIOS is connected to its backend.']
}

/** Says only what is true today. The briefing line changes when M5 is built. */
export default function AssistantPanel({ status }: { status: BackendStatus }) {
  const [hour, setHour] = useState(() => new Date().getHours())
  const [headline, detail] = words(status, hour)

  // A tab can stay open all day. This draws again only when the hour changes.
  useEffect(() => {
    const timer = setInterval(() => setHour(new Date().getHours()), 60_000)
    return () => clearInterval(timer)
  }, [])

  return (
    <section
      aria-label="Assistant"
      className="grid min-w-0 grid-cols-[auto_1fr] items-center gap-x-4 gap-y-4 md:gap-x-10 xl:grid-cols-[56.5%_1fr] xl:gap-x-0"
    >
      <Orb status={status} className="w-28 md:row-span-2 md:mx-6 md:w-44 lg:w-56 xl:mx-0 xl:-mt-[1.8rem] xl:ml-[30.5%] xl:w-[60.4%]" />
      {/* Not a live region: the header already announces the same change. */}
      <div className="relative min-w-0 md:self-end">
        <p className="text-2xl font-light md:text-4xl">{headline}</p>
        <p className="mt-1 text-muted md:mt-2 md:text-lg">{detail}</p>
        <p className="mt-1 text-sm text-muted">Focus is chosen by fixed rules. AI briefing: not available yet.</p>
      </div>
      <div className="relative max-md:col-span-2 md:self-start">
        <CommandBar />
      </div>
    </section>
  )
}
