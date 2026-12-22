import type { Dashboard } from '../../api/dashboard.ts'
import Panel from './Panel.tsx'
import TaskRows from './TaskRows.tsx'

export default function AttentionPanel({ attention }: { attention: Dashboard['attention'] }) {
  return (
    <Panel title="Needs attention" icon="M12 8v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z">
      <TaskRows label="Overdue or due today" tasks={attention.urgent} empty="Nothing overdue or due today." />
      {attention.blocked.length > 0 && <TaskRows label="Blocked" tasks={attention.blocked} />}
    </Panel>
  )
}
