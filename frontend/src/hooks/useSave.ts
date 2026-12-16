import { useState } from 'react'
import type { ApiError } from '../api/client.ts'

/** The state of a form submission: whether it is running, and why it last failed. */
export function useSave(save: () => Promise<unknown>, onSaved: () => void) {
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState<ApiError>()

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setSaving(true)
    setFailure(undefined)
    try {
      await save()
      onSaved()
    } catch (e) {
      setFailure(e as ApiError)
    } finally {
      // Not every form closes after saving, so the button must come back either way.
      setSaving(false)
    }
  }

  /** Forget the last failure, for when the draft no longer is what failed. */
  function reset() {
    setFailure(undefined)
  }

  return { saving, failure, submit, reset }
}
