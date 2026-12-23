import { createContext, useContext } from 'react'

/** Checks the backend and the date again. App provides it; without App it does nothing. */
export const RecheckContext = createContext<() => void>(() => {})

export function useRecheck() {
  return useContext(RecheckContext)
}
