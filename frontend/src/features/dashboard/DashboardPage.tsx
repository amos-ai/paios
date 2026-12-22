import { useState } from 'react'
import { addTaskToDay, getDashboard, type FocusItem } from '../../api/dashboard.ts'
import LoadError from '../../components/LoadError.tsx'
import { useLoad } from '../../hooks/useLoad.ts'
import AreaPanel from './AreaPanel.tsx'
import AttentionPanel from './AttentionPanel.tsx'
import FocusPanel from './FocusPanel.tsx'
import PlanCard from './PlanCard.tsx'
import TradingPanel from './TradingPanel.tsx'

/** Makes the one request and shares it out: the widgets never load anything themselves. */
export default function DashboardPage() {
  const { data, error, reload } = useLoad(getDashboard)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  async function add(item: FocusItem, today: string) {
    setBusy(true)
    setActionError(null)
    try {
      await addTaskToDay(today, item.task.id)
    } catch (e) {
      setActionError(`Could not add ${item.task.title}: ${(e as Error).message}`)
    } finally {
      // Also after a failure: the date or the task may have changed meanwhile.
      reload()
      setBusy(false)
    }
  }

  if (error) return <LoadError what="the dashboard" error={error} onRetry={reload} />
  if (!data) return <p className="text-muted">Loading the dashboard…</p>

  return (
    <div className="grid items-start gap-4 lg:grid-cols-3">
      <div className="min-w-0 space-y-4 lg:col-span-2">
        <FocusPanel data={data} busy={busy} error={actionError} onAdd={(item) => add(item, data.today)} />
        <AttentionPanel attention={data.attention} />
      </div>
      <div className="min-w-0 space-y-4">
        <PlanCard plan={data.plan} />
        <TradingPanel tasks={data.attention.trading} />
        <AreaPanel areas={data.areas} />
      </div>
    </div>
  )
}
