import { useId } from 'react'
import type { ApiError } from '../api/client.ts'
import { BUTTON, INPUT, PRIMARY_BUTTON } from './styles.ts'

interface PanelProps {
  title: string
  submitLabel: string
  saving: boolean
  failure?: ApiError
  onSubmit: (event: React.FormEvent) => void
  /** Leave out for a form that cannot be closed. */
  onCancel?: () => void
  children: React.ReactNode
}

export function FormPanel({ title, submitLabel, saving, failure, onSubmit, onCancel, children }: PanelProps) {
  return (
    <form onSubmit={onSubmit} aria-label={title} className="space-y-3 rounded-lg border border-slate-300 bg-slate-50 p-4">
      <h3 className="font-semibold break-words">{title}</h3>
      {failure && (
        <p role="alert" className="text-sm text-red-700">
          Could not save: {failure.message}
        </p>
      )}
      {children}
      <div className="flex gap-2">
        <button type="submit" disabled={saving} className={PRIMARY_BUTTON}>
          {saving ? 'Saving…' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className={BUTTON}>
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}

/** Spread these onto the control so it is tied to its label and error message. */
interface ControlProps {
  id: string
  className: string
  'aria-invalid': boolean
  'aria-describedby': string | undefined
}

interface FieldProps {
  label: string
  error?: string
  children: (control: ControlProps) => React.ReactNode
}

export function Field({ label, error, children }: FieldProps) {
  const id = useId()
  const errorId = error ? `${id}-error` : undefined
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children({ id, className: INPUT, 'aria-invalid': Boolean(error), 'aria-describedby': errorId })}
      {error && (
        <p id={errorId} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}

/** The options of a required select, starting with an unselectable prompt. */
export function Options<T extends string>({ values, labels }: { values: readonly T[]; labels: Record<T, string> }) {
  return (
    <>
      <option value="" disabled>
        Choose…
      </option>
      {values.map((value) => (
        <option key={value} value={value}>
          {labels[value]}
        </option>
      ))}
    </>
  )
}
