import { useState } from 'react'
import {
  CATEGORIES,
  PRIORITIES,
  STATUSES,
  createProject,
  updateProject,
  type Project,
  type ProjectInput,
} from '../../api/projects.ts'
import { Field, FormPanel, Options } from '../../components/Form.tsx'
import { PRIORITY_LABELS } from '../../components/priority.ts'
import { useSave } from '../../hooks/useSave.ts'
import { useUnsaved } from '../../unsaved.ts'
import { CATEGORY_LABELS, STATUS_LABELS } from './labels.ts'

interface Props {
  /** The project to edit. Leave out to create one. */
  project?: Project
  onSaved: () => void
  onCancel: () => void
}

export default function ProjectForm({ project, onSaved, onCancel }: Props) {
  // Choices start empty on a new project, so nothing is classified by accident.
  const [values, setValues] = useState({
    name: project?.name ?? '',
    category: project?.category ?? '',
    priority: project?.priority ?? '',
    status: project?.status ?? '',
    objective: project?.objective ?? '',
  })
  useUnsaved(values)
  const { saving, failure, submit } = useSave(() => {
    // The selects are required, so the browser only submits allowed values.
    const input = values as ProjectInput
    return project ? updateProject(project.id, input) : createProject(input)
  }, onSaved)

  const bind = (name: keyof typeof values) => ({
    value: values[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setValues({ ...values, [name]: e.target.value }),
  })
  const errors = failure?.fieldErrors ?? {}

  return (
    <FormPanel
      title={project ? `Edit ${project.name}` : 'New project'}
      submitLabel={project ? 'Save changes' : 'Create project'}
      saving={saving}
      failure={failure}
      onSubmit={submit}
      onCancel={onCancel}
    >
      <Field label="Name" error={errors.name}>
        {(control) => <input {...control} {...bind('name')} required maxLength={120} autoFocus />}
      </Field>

      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Category" error={errors.category}>
          {(control) => (
            <select {...control} {...bind('category')} required>
              <Options values={CATEGORIES} labels={CATEGORY_LABELS} />
            </select>
          )}
        </Field>
        <Field label="Priority" error={errors.priority}>
          {(control) => (
            <select {...control} {...bind('priority')} required>
              <Options values={PRIORITIES} labels={PRIORITY_LABELS} />
            </select>
          )}
        </Field>
        <Field label="Status" error={errors.status}>
          {(control) => (
            <select {...control} {...bind('status')} required>
              {/* A new project cannot start out archived. */}
              <Options values={project ? STATUSES : STATUSES.filter((s) => s !== 'ARCHIVED')} labels={STATUS_LABELS} />
            </select>
          )}
        </Field>
      </div>

      <Field label="Objective (optional)" error={errors.objective}>
        {(control) => <textarea {...control} {...bind('objective')} rows={3} maxLength={2000} />}
      </Field>
    </FormPanel>
  )
}
