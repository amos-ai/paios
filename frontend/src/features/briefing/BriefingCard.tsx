import type { Briefing } from '../../api/briefings.ts'
import Panel from '../dashboard/Panel.tsx'
import { formatDueDate } from '../tasks/labels.ts'

interface Props {
  briefing: Briefing
  /** The server's date. */
  today: string
  /** The tasks recommended now, in order. */
  focusIds: number[]
}

/** The AI's words, always as plain text: never as HTML or links, because a task title could influence them. */
export default function BriefingCard({ briefing, today, focusIds }: Props) {
  const old = briefing.date !== today
  const changed = briefing.focus.map((item) => item.taskId).join() !== focusIds.join()
  const time = new Date(briefing.createdAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

  return (
    <Panel
      title="AI briefing"
      icon="M11 4l2 6.5 6.5 2-6.5 2-2 6.5-2-6.5-6.5-2 6.5-2zM19 2v5M16.5 4.5h5"
      aside={
        <>
          Written by AI,{' '}
          <time dateTime={briefing.createdAt}>
            {old ? formatDueDate(briefing.date) : `today at ${time}`}
          </time>
        </>
      }
    >
      {(old || changed) && (
        <p className="text-sm text-warning">
          {old
            ? `This briefing is from ${formatDueDate(briefing.date)}, not today.`
            : 'Your focus has changed since this briefing.'}
        </p>
      )}
      <p className="max-w-4xl break-words">{briefing.summary}</p>
      <ol aria-label="Briefing on each task" className="grid gap-4 lg:grid-cols-3">
        {briefing.focus.map((item, i) => (
          <li key={item.taskId} className="min-w-0 border-l-2 border-line pl-4 text-sm break-words">
            <h3 className="text-base font-medium">
              {i + 1}. {item.title}
            </h3>
            <p className="mt-1 text-muted">{item.reason}</p>
            <p className="mt-2">
              <span className="font-medium text-accent">Next step:</span> {item.nextAction}
            </p>
          </li>
        ))}
      </ol>
      {(briefing.risks.length > 0 || briefing.concerns.length > 0) && (
        <div className="grid gap-4 md:grid-cols-2">
          <Points title="Risks" points={briefing.risks} />
          <Points title="Doubts about the order" points={briefing.concerns} />
        </div>
      )}
      <p className="text-xs break-words text-muted">
        PAIOS chose the tasks and their order. The AI only explains them, and it can be wrong. Model: {briefing.model}
      </p>
    </Panel>
  )
}

function Points({ title, points }: { title: string; points: string[] }) {
  if (points.length === 0) return null
  return (
    <div className="min-w-0 text-sm">
      <h3 className="font-medium">{title}</h3>
      <ul className="mt-1 list-disc space-y-1 pl-5 break-words text-muted">
        {points.map((point, i) => (
          <li key={i}>{point}</li>
        ))}
      </ul>
    </div>
  )
}
