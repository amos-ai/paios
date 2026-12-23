import { Component } from 'react'
import { BUTTON, CARD } from './styles.ts'

/** Shown instead of a blank page when drawing something fails. React offers this only as a class. */
export default class ErrorBoundary extends Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert" className={`${CARD} mx-auto max-w-3xl p-5`}>
        <h2 className="font-medium">Something went wrong</h2>
        <p className="mt-1 text-sm text-muted">This page could not be shown. What you had saved is safe.</p>
        <button type="button" className={`${BUTTON} mt-3`} onClick={() => window.location.reload()}>
          Reload
        </button>
      </div>
    )
  }
}
