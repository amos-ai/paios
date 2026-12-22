import type { Project, ProjectStatus } from '../../api/projects.ts'
import { CARD } from '../../components/styles.ts'
import { STATUS_LABELS } from './labels.ts'

const SHOWN: ProjectStatus[] = ['ACTIVE', 'PLANNED', 'ON_HOLD', 'COMPLETED']

export default function ProjectSummary({ projects }: { projects: Project[] }) {
  return (
    <dl aria-label="Projects by status" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {SHOWN.map((status) => (
        <div key={status} className={`${CARD} p-3`}>
          <dt className="text-sm text-muted">{STATUS_LABELS[status]}</dt>
          <dd className="text-2xl font-semibold">{projects.filter((p) => p.status === status).length}</dd>
        </div>
      ))}
    </dl>
  )
}
