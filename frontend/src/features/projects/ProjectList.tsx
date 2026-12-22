import type { Project } from '../../api/projects.ts'
import Badge from '../../components/Badge.tsx'
import { PRIORITY_LABELS, PRIORITY_TONES } from '../../components/priority.ts'
import { BUTTON } from '../../components/styles.ts'
import { CATEGORY_LABELS, STATUS_LABELS, STATUS_TONES } from './labels.ts'

interface Props {
  projects: Project[]
  /** The project currently being archived or deleted, if any. */
  busyId: number | null
  onEdit: (project: Project) => void
  onArchive: (project: Project) => void
  onDelete: (project: Project) => void
}

export default function ProjectList({ projects, busyId, onEdit, onArchive, onDelete }: Props) {
  return (
    <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200">
      {projects.map((project) => (
        <li key={project.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
          <div className="min-w-0 flex-1">
            <h3 className="font-medium break-words">{project.name}</h3>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600">
              <span>{CATEGORY_LABELS[project.category]}</span>
              <Badge tone={PRIORITY_TONES[project.priority]}>{PRIORITY_LABELS[project.priority]} priority</Badge>
              <Badge tone={STATUS_TONES[project.status]}>{STATUS_LABELS[project.status]}</Badge>
            </p>
            {project.objective && (
              <p className="mt-2 text-sm break-words whitespace-pre-line text-slate-700">{project.objective}</p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={BUTTON}
              aria-label={`Edit ${project.name}`}
              onClick={() => onEdit(project)}
            >
              Edit
            </button>
            {project.status !== 'ARCHIVED' && (
              <button
                type="button"
                className={BUTTON}
                aria-label={`Archive ${project.name}`}
                disabled={busyId === project.id}
                onClick={() => onArchive(project)}
              >
                Archive
              </button>
            )}
            <button
              type="button"
              className={`${BUTTON} text-red-700`}
              aria-label={`Delete ${project.name}`}
              disabled={busyId === project.id}
              onClick={() => onDelete(project)}
            >
              Delete
            </button>
          </div>
        </li>
      ))}
    </ul>
  )
}
