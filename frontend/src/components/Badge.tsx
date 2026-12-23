const TONES = {
  neutral: 'bg-raised text-ink',
  blue: 'bg-accent/15 text-accent',
  green: 'bg-success/15 text-success',
  amber: 'bg-warning/15 text-warning',
  red: 'bg-danger/15 text-danger',
}

export type Tone = keyof typeof TONES

/** Always shows its text, so the meaning never depends on colour alone. */
export default function Badge({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${TONES[tone]}`}>{children}</span>
}
