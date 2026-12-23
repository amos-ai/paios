import Orb, { type OrbState } from './Orb.tsx'

const STATES: OrbState[] = ['idle', 'listening', 'thinking', 'responding']

/** Every look of the orb, at #orb while developing. It is not part of the built app. */
export default function OrbStates() {
  return (
    <section aria-label="Orb states" className="grid gap-x-40 gap-y-28 p-20 sm:grid-cols-3">
      {STATES.map((state) => (
        <figure key={state}>
          <Orb status="online" state={state} className="w-full" />
          <figcaption className="text-center">{state}</figcaption>
        </figure>
      ))}
      <figure>
        <Orb status="checking" className="w-full" />
        <figcaption className="text-center">checking</figcaption>
      </figure>
      <figure>
        <Orb status="unreachable" className="w-full" />
        <figcaption className="text-center">offline</figcaption>
      </figure>
    </section>
  )
}
