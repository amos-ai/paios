import { useId } from 'react'
import { BUTTON } from '../../components/styles.ts'
import type { BackendStatus } from '../../hooks/useBackendStatus.ts'
import type { BriefingState } from '../../hooks/useBriefing.ts'

interface Props {
  status: BackendStatus
  state: BriefingState
}

/** Asks for a briefing, and says how that is going. The briefing itself is in BriefingCard. */
export default function BriefingControl({ status, state }: Props) {
  const { generating, failure, justWritten } = state

  return (
    <div className="space-y-2 text-muted">
      <Offer status={status} state={state} />
      {/* Always there, so that screen readers announce what appears in it. */}
      <p role="status" className="empty:hidden">
        {generating && 'Writing your briefing. This can take up to a few minutes. You can use the other pages meanwhile.'}
        {justWritten && 'Your briefing is ready, further down this page.'}
      </p>
      {failure && (
        <p role="alert" className="text-danger">
          Could not get a briefing: {failure}
        </p>
      )}
    </div>
  )
}

function Offer({ status, state }: Props) {
  const noticeId = useId()
  const { latest, error, generating } = state

  if (status !== 'online') return <p>AI briefing: needs the backend.</p>
  if (error) {
    return (
      <p>
        AI briefing: could not be checked.{' '}
        <button type="button" className="underline" onClick={state.reload}>
          Check again
        </button>
      </p>
    )
  }
  if (!latest) return <p>AI briefing: checking…</p>
  if (!latest.configured) {
    return <p>AI briefing: not set up. Put an OpenRouter key in .env, restart the backend and reload this page.</p>
  }
  if (latest.remainingToday === 0 && !generating) {
    return <p>AI briefing: today's limit is reached. You can generate again tomorrow.</p>
  }
  const again = latest.briefing?.date === latest.today
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <button type="button" className={`${BUTTON} text-ink`} disabled={generating} aria-describedby={noticeId} onClick={state.generate}>
          {again ? 'Generate a new briefing' : 'Generate briefing'}
        </button>
        <span className="text-sm">{latest.remainingToday} left today</span>
      </div>
      {/* Must match what the backend sends and where. Change it together with the provider or the model. */}
      <p id={noticeId} className="!text-xs">
        Sends the titles, projects, areas, priorities, statuses and dates of your focus, urgent and blocked tasks, and
        some counts, to OpenRouter and NVIDIA. NVIDIA may use them to improve its AI, so keep personal and client details
        out of task and project names.
      </p>
    </>
  )
}
