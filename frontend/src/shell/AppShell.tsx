import { useRef } from 'react'
import Logo from '../components/Logo.tsx'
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
        <div className="flex items-center gap-3 md:flex-col md:gap-2 md:py-2">
          <Logo className="size-8 md:size-14" />
          <h1 className="text-xl font-medium tracking-widest text-accent">PAIOS</h1>
        </div>
        <Navigation current={page} />
        {/* In the sidebar, below the menu, so the lines never run behind text. They shrink in a low window. */}
        <svg
          aria-hidden="true"
          viewBox="0 0 224 160"
          className="-mx-4 mt-auto -mb-4 min-h-0 fill-none stroke-2 opacity-60 max-md:hidden"
        >
          <path d="M0 80C50 10 100 30 140 75S200 125 224 118" className="stroke-glow" />
          <path d="M0 100C55 30 105 50 145 92S200 140 224 134" className="stroke-accent" />
          <path d="M0 120C60 55 110 75 150 110S205 152 224 148" className="stroke-glow/50" />
        </svg>
      </header>
      <div className="min-w-0 flex-1">
        {/* One status for every width: beside the title on a phone, above the page otherwise. */}
        <div className="flex justify-end max-md:absolute max-md:top-5 max-md:right-4 md:px-8 md:pt-6">
          <SystemStatus status={status} />
        </div>
        <main ref={main} tabIndex={-1} className="p-4 outline-none max-md:pb-24 md:px-8 md:pt-4 md:pb-8">
          {/* The dashboard is a grid. Text and forms are easier to read in a narrow column. */}
          <div className={`mx-auto ${page === 'dashboard' ? 'max-w-7xl' : 'max-w-3xl'}`}>{children}</div>
        </main>
      </div>
    </div>
  )
}
