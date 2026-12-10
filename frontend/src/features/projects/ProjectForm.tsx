import { useId, useState } from 'react'
import { ApiError } from '../../api/client.ts'
import {
  CATEGORIES,
  PRIORITIES,
  STATUSES,
  createProject,
  updateProject,
  type Project,
  type ProjectInput,
} from '../../api/projects.ts'
import { CATEGORY_LABELS, PRIORITY_LABELS, STATUS_LABELS } from './labels.ts'

const INPUT = 'mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1'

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
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState<ApiError>()
  const id = useId()

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setSaving(true)
    setFailure(undefined)
    try {
      // The selects are required, so the browser only submits allowed values.
      const input = values as ProjectInput
      await (project ? updateProject(project.id, input) : createProject(input))
      onSaved()
    } catch (e) {
      setFailure(e as ApiError)
      setSaving(false)
    }
  }

  /** Props shared by every control, including the link to its error message. */
  function field(name: keyof typeof values) {
    const invalid = Boolean(failure?.fieldErrors[name])
    return {
      id: `${id}-${name}`,
      className: INPUT,
      value: values[name],
      'aria-invalid': invalid,
      'aria-describedby': invalid ? `${id}-${name}-error` : undefined,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
        setValues({ ...values, [name]: e.target.value }),
    }
  }

  function label(name: keyof typeof values, text: string) {
    return (
      <label htmlFor={`${id}-${name}`} className="text-sm font-medium">
        {text}
      </label>
    )
  }

  function fieldError(name: keyof typeof values) {
    const message = failure?.fieldErrors[name]
    return (
      message && (
        <p id={`${id}-${name}-error`} className="mt-1 text-sm text-red-700">
          {message}
        </p>
      )
    )
  }

  function select<T extends string>(
    name: 'category' | 'priority' | 'status',
    text: string,
    options: readonly T[],
    labels: Record<T, string>,
  ) {
    return (
      <div>
        {label(name, text)}
        <select {...field(name)} required>
          <option value="" disabled>
            Choose…
          </option>
          {options.map((option) => (
            <option key={option} value={option}>
              {labels[option]}
            </option>
          ))}
        </select>
        {fieldError(name)}
      </div>
    )
  }

  const title = project ? `Edit ${project.name}` : 'New project'

  return (
    <form onSubmit={submit} aria-label={title} className="space-y-3 rounded-lg border border-slate-300 bg-slate-50 p-4">
      <h3 className="font-semibold break-words">{title}</h3>

      {failure && (
        <p role="alert" className="text-sm text-red-700">
          Could not save: {failure.message}
        </p>
      )}

      <div>
        {label('name', 'Name')}
        <input {...field('name')} required maxLength={120} autoFocus />
        {fieldError('name')}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {select('category', 'Category', CATEGORIES, CATEGORY_LABELS)}
        {select('priority', 'Priority', PRIORITIES, PRIORITY_LABELS)}
        {/* A new project cannot start out archived. */}
        {select('status', 'Status', project ? STATUSES : STATUSES.filter((s) => s !== 'ARCHIVED'), STATUS_LABELS)}
      </div>

      <div>
        {label('objective', 'Objective (optional)')}
        <textarea {...field('objective')} rows={3} maxLength={2000} />
        {fieldError('objective')}
      </div>

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded bg-slate-900 px-3 py-1 text-sm text-white hover:bg-slate-700 disabled:opacity-50"
        >
          {saving ? 'Saving…' : project ? 'Save changes' : 'Create project'}
        </button>
        <button type="button" onClick={onCancel} className="rounded border border-slate-300 px-3 py-1 text-sm">
          Cancel
        </button>
      </div>
    </form>
  )
}
