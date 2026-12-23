import { useCallback, useEffect, useRef } from 'react'

/** The open forms that hold changes. Outside React, because the browser asks about them too. */
const forms = new Set<object>()

window.addEventListener('beforeunload', (event) => {
  // The browser shows its own question.
  if (forms.size > 0) event.preventDefault()
})

/** Asks only if something would be lost. */
export function mayLeave() {
  return forms.size === 0 || window.confirm('You have unsaved changes. Leave without saving them?')
}

/**
 * Marks a form as changed while its values differ from the first ones. Returns done: call it once the form is saved or
 * cancelled, before going anywhere, and from then on the current values count as the first ones.
 */
export function useUnsaved(values: unknown) {
  const current = JSON.stringify(values)
  const first = useRef(current)
  const latest = useRef(current)
  const form = useRef({})

  useEffect(() => {
    latest.current = current
    if (current === first.current) forms.delete(form.current)
    else forms.add(form.current)
  }, [current])

  useEffect(() => {
    const token = form.current
    return () => void forms.delete(token)
  }, [])

  return useCallback((saved: unknown = undefined) => {
    first.current = saved === undefined ? latest.current : JSON.stringify(saved)
    if (first.current === latest.current) forms.delete(form.current)
  }, [])
}
