import { useRef } from 'react'
import type { BackendStatus } from '../hooks/useBackendStatus.ts'
import type { Route } from '../routes.ts'
import Navigation from './Navigation.tsx'
import SystemStatus from './SystemStatus.tsx'

interface Props {
  page: Route['page']
  status: BackendStatus
  children: React.ReactNode
}

/** Everything around a page: background, title, status and menu. */
export default function AppShell({ page, status, children }: Props) {
  const main = useRef<HTMLElement>(null)

  return (
    <div className="md:flex">
      <div aria-hidden="true" className="ambient pointer-events-none fixed inset-0 -z-10" />
      {/* A button, not a link to #main: the hash chooses the page. */}
      <button
        type="button"
        className="fixed top-2 left-2 z-20 -translate-y-16 rounded bg-accent px-3 py-1 text-sm font-medium text-on-accent focus:translate-y-0"
        onClick={() => main.current?.focus()}
      >
        Skip to content
      </button>
      {/* No glass on a phone: a blurred parent would trap the fixed menu inside it. */}
      <header className="md:glass border-line max-md:px-4 max-md:pt-4 md:sticky md:top-0 md:flex md:h-dvh md:w-56 md:shrink-0 md:flex-col md:gap-6 md:overflow-y-auto md:border-r md:p-4">
        <div className="flex items-center justify-between gap-3 md:block md:space-y-1 md:px-3">
          <h1 className="text-xl font-semibold tracking-widest">PAIOS</h1>
          <SystemStatus status={status} />
        </div>
        <Navigation current={page} />
      </header>
      <main ref={main} tabIndex={-1} className="min-w-0 flex-1 p-4 outline-none max-md:pb-24 md:p-8">
        {/* The dashboard is a grid. Text and forms are easier to read in a narrow column. */}
        <div className={`mx-auto ${page === 'dashboard' ? 'max-w-7xl' : 'max-w-3xl'}`}>{children}</div>
      </main>
    </div>
  )
}
