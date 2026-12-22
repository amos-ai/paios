import type { Task } from '../../api/tasks.ts'
import Panel from './Panel.tsx'
import TaskRows from './TaskRows.tsx'

/** Commitments only: trading never competes for focus. */
export default function TradingPanel({ tasks }: { tasks: Task[] }) {
  return (
    <Panel title="Trading commitments">
      <TaskRows label="Open trading tasks" tasks={tasks} empty="No open trading tasks." />
    </Panel>
  )
}
