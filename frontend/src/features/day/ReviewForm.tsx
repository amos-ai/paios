import { useState } from 'react'
import { saveReview, type Day, type Review } from '../../api/days.ts'
import { Field, FormPanel } from '../../components/Form.tsx'
import { formatDay } from '../../dates.ts'
import { useSave } from '../../hooks/useSave.ts'
import { useUnsaved } from '../../unsaved.ts'

const FIELDS: { name: keyof Review; label: string }[] = [
  { name: 'accomplishments', label: 'Accomplishments' },
  { name: 'blockers', label: 'Blockers' },
  { name: 'lessons', label: 'Lessons' },
  { name: 'unfinishedWork', label: 'Unfinished work' },
  { name: 'reflections', label: 'Reflections' },
]

export default function ReviewForm({ day }: { day: Day }) {
  // The page can move on to a new day under this form, after midnight. The draft keeps its own
  // date, so that it is never saved as the review of another day.
  const [date] = useState(day.date)
  // The draft starts from what was saved and is then the form's own.
  const [draft, setDraft] = useState(day.review)
  const [saved, setSaved] = useState(false)
  const done = useUnsaved(draft)
  const { saving, failure, submit } = useSave(
    async () => {
      await saveReview(date, draft)
      // What was typed while it was being saved is still unsaved.
      done(draft)
    },
    () => setSaved(true),
  )

  return (
    <div>
      <FormPanel
        title={date === day.date ? 'Review' : `Review for ${formatDay(date)}`}
        submitLabel="Save review"
        saving={saving}
        failure={failure}
        onSubmit={submit}
      >
        {date !== day.date && (
          <p className="text-sm text-muted">
            The date has changed. This is still that day's review. Reload the page to review today.
          </p>
        )}
        {FIELDS.map(({ name, label }) => (
          <Field key={name} label={label} error={failure?.fieldErrors[name]}>
            {(control) => (
              <textarea
                {...control}
                rows={3}
                maxLength={4000}
                value={draft[name] ?? ''}
                onChange={(e) => {
                  setDraft({ ...draft, [name]: e.target.value })
                  setSaved(false)
                }}
              />
            )}
          </Field>
        ))}
      </FormPanel>
      <p role="status" className="mt-2 text-sm text-success">
        {saved && !saving && !failure ? 'Review saved.' : ''}
      </p>
    </div>
  )
}
