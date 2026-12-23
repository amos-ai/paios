import { useState } from 'react'
import { PRIORITIES, type Project } from '../../api/projects.ts'
import { TASK_STATUSES, createTask, updateTask, type Task, type TaskInput } from '../../api/tasks.ts'
import { Field, FormPanel, Options } from '../../components/Form.tsx'
import { PRIORITY_LABELS } from '../../components/priority.ts'
import { useSave } from '../../hooks/useSave.ts'
import { useUnsaved } from '../../unsaved.ts'
import { TASK_STATUS_LABELS } from './labels.ts'

interface Props {
  /** The task to edit. Leave out to create one. */
  task?: Task
  /** Every project, archived ones included. */
  projects: Project[]
  /** Preselected on a new task, usually the project being filtered. */
  defaultProjectId?: string
  onSaved: () => void
  onCancel: () => void
}

export default function TaskForm({ task, projects, defaultProjectId, onSaved, onCancel }: Props) {
  // A task cannot be moved into an archived project, but one already there can stay.
  const choices = projects.filter((p) => p.status !== 'ARCHIVED' || p.id === task?.projectId)
  const [values, setValues] = useState({
    projectId: String(task?.projectId ?? (choices.find((p) => String(p.id) === defaultProjectId)?.id || '')),
    title: task?.title ?? '',
    description: task?.description ?? '',
    priority: task?.priority ?? '',
    status: task?.status ?? 'TODO',
    dueDate: task?.dueDate ?? '',
  })
  useUnsaved(values)
  const { saving, failure, submit } = useSave(() => {
    // The selects are required, so the browser only submits allowed values.
    const input = {
      ...values,
      projectId: Number(values.projectId),
      dueDate: values.dueDate || null,
    } as TaskInput
    return task ? updateTask(task.id, input) : createTask(input)
  }, onSaved)

  const bind = (name: keyof typeof values) => ({
    value: values[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setValues({ ...values, [name]: e.target.value }),
  })
  const errors = failure?.fieldErrors ?? {}

  return (
    <FormPanel
      title={task ? `Edit ${task.title}` : 'New task'}
      submitLabel={task ? 'Save changes' : 'Create task'}
      saving={saving}
      failure={failure}
      onSubmit={submit}
      onCancel={onCancel}
    >
      <Field label="Title" error={errors.title}>
        {(control) => <input {...control} {...bind('title')} required maxLength={200} autoFocus />}
      </Field>

      <Field label="Project" error={errors.projectId}>
        {(control) => (
          <select {...control} {...bind('projectId')} required>
            <option value="" disabled>
              Choose…
            </option>
            {choices.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
                {project.status === 'ARCHIVED' && ' (archived)'}
              </option>
            ))}
          </select>
        )}
      </Field>

      <div className="grid gap-3 sm:grid-cols-3">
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
              <Options values={TASK_STATUSES} labels={TASK_STATUS_LABELS} />
            </select>
          )}
        </Field>
        <Field label="Due date (optional)" error={errors.dueDate}>
          {(control) => <input {...control} {...bind('dueDate')} type="date" min="2000-01-01" max="2099-12-31" />}
        </Field>
      </div>

      <Field label="Description (optional)" error={errors.description}>
        {(control) => <textarea {...control} {...bind('description')} rows={3} maxLength={2000} />}
      </Field>
    </FormPanel>
  )
}
