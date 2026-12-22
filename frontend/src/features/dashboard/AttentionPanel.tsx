import type { Dashboard } from '../../api/dashboard.ts'
import Panel from './Panel.tsx'
import TaskRows from './TaskRows.tsx'

export default function AttentionPanel({ attention }: { attention: Dashboard['attention'] }) {
  return (
    <Panel title="Needs attention">
      <TaskRows label="Overdue or due today" tasks={attention.urgent} empty="Nothing overdue or due today." />
      {attention.blocked.length > 0 && <TaskRows label="Blocked" tasks={attention.blocked} />}
    </Panel>
  )
}
