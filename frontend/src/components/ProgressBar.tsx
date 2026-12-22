/** Decoration next to text that says the same, so it is hidden from screen readers. */
export default function ProgressBar({ done, total }: { done: number; total: number }) {
  return (
    <div aria-hidden="true" className="mt-2 h-2 rounded bg-raised">
      <div className="h-2 rounded bg-accent" style={{ width: `${(done / total) * 100}%` }} />
    </div>
  )
}
