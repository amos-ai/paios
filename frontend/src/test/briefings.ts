import type { Briefing, LatestBriefing } from '../api/briefings.ts'
import type { BriefingState } from '../hooks/useBriefing.ts'

export function briefing(overrides: Partial<Briefing> = {}): Briefing {
  return {
    id: 1,
    date: '2026-01-15',
    createdAt: '2026-01-15T10:00:00Z',
    model: 'sample/model',
    summary: 'A short day.',
    focus: [{ taskId: 1, title: 'Write CV', reason: 'It matters today.', nextAction: 'Open the file.' }],
    risks: [],
    concerns: [],
    ...overrides,
  }
}

/** Set up, with none written yet. */
export function latestBriefing(overrides: Partial<LatestBriefing> = {}): LatestBriefing {
  return { today: '2026-01-15', configured: true, remainingToday: 5, briefing: null, ...overrides }
}

export function briefingState(overrides: Partial<BriefingState> = {}): BriefingState {
  return {
    latest: latestBriefing(),
    error: undefined,
    reload: () => {},
    briefing: undefined,
    generating: false,
    failure: undefined,
    justWritten: false,
    generate: async () => {},
    ...overrides,
  }
}
