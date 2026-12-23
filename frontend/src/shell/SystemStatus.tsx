import type { BackendStatus } from '../hooks/useBackendStatus.ts'

const STATES: Record<BackendStatus, { text: string; dot: string }> = {
  checking: { text: 'Connecting…', dot: 'border-muted' },
  online: { text: 'Online', dot: 'border-success' },
  unreachable: { text: 'Offline', dot: 'border-danger bg-danger' },
}

export default function SystemStatus({ status }: { status: BackendStatus }) {
  const { text, dot } = STATES[status]
  return (
    <p role="status" className="flex items-center gap-2.5 text-ink max-md:text-sm">
      <span aria-hidden="true" className={`size-3 shrink-0 rounded-full border-2 ${dot}`} />
      {text}
    </p>
  )
}
