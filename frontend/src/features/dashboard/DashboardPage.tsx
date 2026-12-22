import { useState } from 'react'
import { addTaskToDay, getDashboard, type FocusItem } from '../../api/dashboard.ts'
import LoadError from '../../components/LoadError.tsx'
import { CARD } from '../../components/styles.ts'
import { useLoad } from '../../hooks/useLoad.ts'
import AreaPanel from './AreaPanel.tsx'
import AttentionPanel from './AttentionPanel.tsx'
import FocusPanel from './FocusPanel.tsx'
import PlanCard from './PlanCard.tsx'
import TradingPanel from './TradingPanel.tsx'

interface Props {
  /** Also called on "Try again", so the backend status outside this page is checked too. */
  onRetry?: () => void
}

/** Makes the one request and shares it out: the widgets never load anything themselves. */
export default function DashboardPage({ onRetry }: Props) {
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

  function retry() {
    onRetry?.()
    reload()
  }

  if (error) {
    return (
      <div className={`${CARD} min-w-0 p-5`}>
        <LoadError what="the dashboard" error={error} onRetry={retry} />
      </div>
    )
  }
  if (!data) return <p className={`${CARD} p-5 text-muted`}>Loading the dashboard…</p>

  // No wrapper: the pieces are cells of the grid in App, so the focus can sit beside the assistant.
  return (
    <>
      <FocusPanel data={data} busy={busy} error={actionError} onAdd={(item) => add(item, data.today)} />
      <div className="grid items-start gap-5 md:grid-cols-2 xl:col-span-3 xl:grid-cols-3">
        <PlanCard plan={data.plan} />
        <AttentionPanel attention={data.attention} />
        <div className="min-w-0 space-y-5 md:max-xl:col-span-2">
          <AreaPanel areas={data.areas} />
          <TradingPanel tasks={data.attention.trading} />
        </div>
      </div>
    </>
  )
}
