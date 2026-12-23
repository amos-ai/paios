import { useRef } from 'react'
import Logo from '../components/Logo.tsx'
import type { BackendStatus } from '../hooks/useBackendStatus.ts'
import type { Route } from '../routes.ts'
import Navigation from './Navigation.tsx'
import Ribbon from './Ribbon.tsx'
import TopBar from './TopBar.tsx'

interface Props {
  page: Route['page']
  status: BackendStatus
  /** The server's date. Undefined while it is unknown. */
  today?: string
  children: React.ReactNode
}

/** Everything around a page: background, title, status and menu. */
export default function AppShell({ page, status, today, children }: Props) {
  const main = useRef<HTMLElement>(null)

  return (
    <div className="relative min-h-dvh md:flex">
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
      <header className="sidebar max-md:px-4 max-md:pt-4 md:sticky md:top-0 md:flex md:h-dvh md:w-[10.875rem] md:shrink-0 md:flex-col md:overflow-y-auto md:border-r md:border-line md:px-3.5 md:pt-8 md:pb-4">
        <div className="flex items-center gap-3 md:mb-[2.1rem] md:flex-col md:gap-2">
          <Logo className="size-9 md:size-[4.75rem]" />
          <h1 className="text-xl tracking-[0.14em] text-accent md:text-[1.4rem]">PAIOS</h1>
        </div>
        <Navigation current={page} />
        <div className="mx-1.5 mt-auto mb-40 rounded-2xl border border-line bg-surface/60 p-4 text-sm text-muted max-md:hidden [@media(height<56rem)]:hidden">
          <svg aria-hidden="true" viewBox="0 0 96 32" className="mb-3 w-full fill-none stroke-accent">
            <path d="M0 24h20c8 0 8-6 13-6s5 5 8 5 4-19 7-19 4 19 7 19 3-5 8-5 5 6 13 6h20" />
            <path d="M0 24c18 2 22-10 30-10s8 12 18 12 10-12 18-12 12 12 30 10" className="stroke-glow" opacity="0.7" />
          </svg>
          Your productivity companion
        </div>
      </header>
      <Ribbon />
      {/* Above the ribbon, and clipped so the orb's trails stay off the menu. Not positioned on a phone, where the top bar belongs beside the logo. */}
      <div className="min-w-0 flex-1 md:relative md:z-2 md:overflow-x-clip md:pt-8 md:pr-6 md:pl-[2.125rem]">
        <TopBar status={status} today={today} />
        <main
          ref={main}
          tabIndex={-1}
          className={`outline-none max-md:px-4 max-md:pt-4 max-md:pb-24 md:pb-14 ${page === 'dashboard' ? 'md:pt-10' : 'md:pt-6'}`}
        >
          {/* The dashboard is a grid. Text and forms are easier to read in a narrow column. */}
          <div className={`mx-auto ${page === 'dashboard' ? 'max-w-[96rem]' : 'max-w-3xl'}`}>{children}</div>
        </main>
      </div>
    </div>
  )
}
