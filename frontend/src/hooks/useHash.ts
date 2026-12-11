import { useSyncExternalStore } from 'react'

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

/** The #part of the URL. Enough routing for two pages, and Back and refresh work. */
export function useHash() {
  return useSyncExternalStore(subscribe, () => window.location.hash)
}
