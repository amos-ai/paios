import { useSyncExternalStore } from 'react'
import { mayLeave } from '../unsaved.ts'

/** The hash of the page on screen. It differs from the address while the user is asked about unsaved changes. */
let shown = ''
let listeners = 0

function subscribe(onChange: () => void) {
  function changed() {
    if (window.location.hash === shown) return
    if (!mayLeave()) {
      // The address has already changed. Putting it back this way does not count as another change.
      window.history.replaceState(null, '', shown || window.location.pathname + window.location.search)
      return
    }
    shown = window.location.hash
    onChange()
  }
  listeners++
  window.addEventListener('hashchange', changed)
  return () => {
    listeners--
    window.removeEventListener('hashchange', changed)
  }
}

function read() {
  if (listeners === 0) shown = window.location.hash
  return shown
}

/** The #part of the URL. Enough routing for this app, and Back and refresh work. */
export function useHash() {
  return useSyncExternalStore(subscribe, read)
}
