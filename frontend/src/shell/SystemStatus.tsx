import type { BackendStatus } from '../hooks/useBackendStatus.ts'

const STATES: Record<BackendStatus, { text: string; dot: string }> = {
  checking: { text: 'Checking backend…', dot: 'bg-muted' },
  online: { text: 'Backend is up', dot: 'bg-success' },
  unreachable: { text: 'Backend is unreachable', dot: 'bg-danger' },
}

export default function SystemStatus({ status }: { status: BackendStatus }) {
  const { text, dot } = STATES[status]
  return (
    <p role="status" className="flex items-center gap-2 text-sm text-muted">
      <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${dot}`} />
      {text}
    </p>
  )
}
