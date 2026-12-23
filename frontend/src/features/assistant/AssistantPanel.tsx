import { useEffect, useState } from 'react'
import type { BackendStatus } from '../../hooks/useBackendStatus.ts'
import type { BriefingState } from '../../hooks/useBriefing.ts'
import { userName } from '../../user.ts'
import BriefingControl from '../briefing/BriefingControl.tsx'
import CommandBar, { Shade } from './CommandBar.tsx'
import { greeting } from './greeting.ts'
import Orb from './Orb.tsx'

function words(status: BackendStatus, hour: number) {
  if (status === 'checking') return ['Connecting…', 'Looking for the PAIOS backend.']
  if (status === 'unreachable') {
    return ['Systems offline', 'PAIOS cannot reach its backend. It checks again when you return to this window.']
  }
  // A question, so it is true whether or not the dashboard has loaded.
  const name = userName()
  return [name ? `${greeting(hour)}, ${name}` : greeting(hour), 'What should we focus on today?']
}

interface Props {
  status: BackendStatus
  briefing: BriefingState
}

/** Says only what is true today. The briefing is the one thing the AI does. */
export default function AssistantPanel({ status, briefing }: Props) {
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
      className="grid min-w-0 grid-cols-[auto_1fr] items-center gap-x-4 gap-y-4 md:gap-x-8 lg:gap-x-10 xl:grid-cols-[56.5%_1fr] xl:grid-rows-[minmax(13.75rem,auto)_auto] xl:items-start xl:gap-0"
    >
      <Orb status={status} state={briefing.generating ? 'thinking' : 'idle'} className="w-28 md:row-span-2 md:mx-3 md:w-40 lg:mx-6 lg:w-56 xl:mx-0 xl:-mt-[1.8rem] xl:ml-[30.5%] xl:w-[60.4%]" />
      {/* Not a live region: the header already announces the same change. */}
      <div className="relative min-w-0 md:self-end xl:self-start xl:pt-[4.6rem] xl:pb-3">
        <p className="text-2xl text-title md:text-3xl lg:text-4xl xl:text-[clamp(1.75rem,3.9vw-1.35rem,2.9rem)] xl:leading-tight">{headline}</p>
        <p className="mt-1 text-muted md:mt-2 md:text-lg xl:text-[clamp(1.05rem,1.43vw,1.5rem)]">{detail}</p>
      </div>
      <div className="relative max-md:col-span-2 md:self-start xl:-ml-7 [&_p]:text-sm">
        <CommandBar />
        <p className="px-5 text-muted xl:px-7">
          <Shade>Focus is chosen by fixed rules, not by AI.</Shade>
        </p>
        <div className="mt-4 px-5 xl:px-7">
          <BriefingControl status={status} state={briefing} />
        </div>
      </div>
    </section>
  )
}
