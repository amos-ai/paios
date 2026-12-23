import type { BackendStatus } from '../hooks/useBackendStatus.ts'
import { formatLongDay } from '../dates.ts'
import { useToday } from '../hooks/useToday.ts'
import { userInitials, userName } from '../user.ts'
import SystemStatus from './SystemStatus.tsx'

/** The date, the backend status and you. On a phone it shares the first line with the logo. */
export default function TopBar({ status }: { status: BackendStatus }) {
  const today = useToday()
  const initials = userInitials()

  return (
    <div className="flex items-center gap-5 max-md:absolute max-md:top-4 max-md:right-4 max-md:gap-3 md:h-12">
      {today && (
        <p className="glass flex h-12 items-center gap-3 rounded-full border border-line px-5 pr-6 max-md:hidden">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-6 fill-none stroke-warning stroke-2"
            strokeLinecap="round"
          >
            <circle cx="12" cy="12" r="4" className="fill-warning" />
            <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M19 5l-1.4 1.4M6.4 17.6L5 19" />
          </svg>
          <time dateTime={today}>{formatLongDay(today)}</time>
        </p>
      )}
      <div className="ml-auto flex items-center gap-3 md:gap-6">
        <SystemStatus status={status} />
        {initials && (
          <>
            <span aria-hidden="true" className="h-8 w-px bg-line max-md:hidden" />
            <span
              role="img"
              aria-label={userName() ?? initials}
              className="flex size-8 items-center justify-center rounded-full border border-line bg-raised text-xs font-medium md:size-12 md:text-base"
            >
              {initials}
            </span>
          </>
        )}
      </div>
    </div>
  )
}
