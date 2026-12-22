/** The PAIOS wing, drawn in a 100 by 100 box. */
export const WING = 'M18 28c18 5 28 18 32 42 4-24 14-37 32-42-4 20-18 30-32 50-14-20-28-30-32-50z'

export default function Logo({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className={className}>
      <circle cx="50" cy="50" r="46" className="fill-accent/15 stroke-accent" strokeWidth="3" />
      <path d="M50 4a46 46 0 0 1 46 46" fill="none" className="stroke-glow" strokeWidth="5" strokeLinecap="round" />
      <path d={WING} className="fill-accent" transform="translate(12 10) scale(0.76)" />
    </svg>
  )
}
