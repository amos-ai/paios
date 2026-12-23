import { useId } from 'react'

/**
 * The band of light at the bottom left. It belongs to the bottom of the page and not of the window,
 * so scrolling never moves it behind text.
 */
export default function Ribbon() {
  const id = useId()
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 760 150"
      className="pointer-events-none absolute bottom-0 left-0 z-1 h-[150px] w-[760px] max-w-full max-md:hidden"
      preserveAspectRatio="xMinYMax slice"
    >
      <defs>
        <linearGradient id={`${id}-band`} x1="0" x2="1">
          <stop offset="0" stopColor="#5b45e0" stopOpacity="0.85" />
          <stop offset="0.14" stopColor="#1d6fe0" stopOpacity="0.75" />
          <stop offset="0.4" stopColor="#7a4ff0" stopOpacity="0.6" />
          <stop offset="0.8" stopColor="#1f5fd0" stopOpacity="0.25" />
          <stop offset="1" stopColor="#1f5fd0" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-line`} x1="0" x2="1">
          <stop offset="0" stopColor="#3f8cff" stopOpacity="0.5" />
          <stop offset="0.13" stopColor="#6fd6ff" />
          <stop offset="0.5" stopColor="#5b7cff" stopOpacity="0.7" />
          <stop offset="1" stopColor="#3f8cff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M0 62C60 32 120 30 180 72C260 124 330 146 420 140C520 130 620 110 760 146L760 150L380 150C300 150 230 128 170 98C110 66 60 72 0 98Z"
        fill={`url(#${id}-band)`}
        opacity="0.85"
      />
      {/* Wide faint strokes instead of a blur filter. */}
      <g fill="none" stroke={`url(#${id}-line)`} strokeLinecap="round">
        <path d="M0 62C60 32 120 30 180 72C260 124 330 150 420 150" strokeWidth="14" opacity="0.12" />
        <path d="M0 62C60 32 120 30 180 72C260 124 330 150 420 150" strokeWidth="6" opacity="0.25" />
      </g>
      <g fill="none" stroke={`url(#${id}-line)`} strokeWidth="1.8">
        <path d="M0 62C60 32 120 30 180 72C260 124 330 150 420 150" />
        <path d="M0 98C60 72 110 66 170 98C230 128 300 150 380 150" opacity="0.7" />
        <path d="M0 78C60 48 115 46 175 84C245 126 310 150 400 150" opacity="0.4" />
        <path d="M330 150C430 112 560 110 760 148" opacity="0.6" />
      </g>
    </svg>
  )
}
