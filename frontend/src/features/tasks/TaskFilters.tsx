import { PRIORITIES, type Project } from '../../api/projects.ts'
import { TASK_SORTS, TASK_STATUSES } from '../../api/tasks.ts'
import { Field } from '../../components/Form.tsx'
import { PRIORITY_LABELS } from '../../components/priority.ts'
import { CARD } from '../../components/styles.ts'
import type { Filters } from './filters.ts'
import { SORT_LABELS, TASK_STATUS_LABELS } from './labels.ts'

interface Props {
  filters: Filters
  projects: Project[]
  onChange: (filters: Filters) => void
}

export default function TaskFilters({ filters, projects, onChange }: Props) {
  const bind = (name: keyof Filters) => ({
    value: filters[name],
    onChange: (e: React.ChangeEvent<HTMLSelectElement>) => onChange({ ...filters, [name]: e.target.value }),
  })

  return (
    <fieldset className={`${CARD} grid grid-cols-2 gap-3 p-4 sm:grid-cols-4`}>
      <legend className="sr-only">Filter and sort tasks</legend>
      <Field label="Project">
        {(control) => (
          <select {...control} {...bind('projectId')}>
            <option value="">All projects</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
                {project.status === 'ARCHIVED' && ' (archived)'}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Status">
        {(control) => (
          <select {...control} {...bind('status')}>
            <option value="OPEN">Open</option>
            {TASK_STATUSES.map((status) => (
              <option key={status} value={status}>
                {TASK_STATUS_LABELS[status]}
              </option>
            ))}
            <option value="ALL">All</option>
          </select>
        )}
      </Field>
      <Field label="Priority">
        {(control) => (
          <select {...control} {...bind('priority')}>
            <option value="">Any priority</option>
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {PRIORITY_LABELS[priority]}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Sort by">
        {(control) => (
          <select {...control} {...bind('sort')}>
            {TASK_SORTS.map((sort) => (
              <option key={sort} value={sort}>
                {SORT_LABELS[sort]}
              </option>
            ))}
          </select>
        )}
      </Field>
    </fieldset>
  )
}
