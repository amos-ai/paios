import { useState } from 'react'
import { saveReview, type Day, type Review } from '../../api/days.ts'
import { Field, FormPanel } from '../../components/Form.tsx'
import { useSave } from '../../hooks/useSave.ts'

const FIELDS: { name: keyof Review; label: string }[] = [
  { name: 'accomplishments', label: 'Accomplishments' },
  { name: 'blockers', label: 'Blockers' },
  { name: 'lessons', label: 'Lessons' },
  { name: 'unfinishedWork', label: 'Unfinished work' },
  { name: 'reflections', label: 'Reflections' },
]

export default function ReviewForm({ day }: { day: Day }) {
  // The draft starts from what was saved and is then the form's own.
  const [draft, setDraft] = useState(day.review)
  const [saved, setSaved] = useState(false)
  const { saving, failure, submit } = useSave(
    () => saveReview(day.date, draft),
    () => setSaved(true),
  )

  return (
    <div>
      <FormPanel title="Review" submitLabel="Save review" saving={saving} failure={failure} onSubmit={submit}>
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
      <p role="status" className="mt-2 text-sm text-green-700">
        {saved && !saving && !failure ? 'Review saved.' : ''}
      </p>
    </div>
  )
}
