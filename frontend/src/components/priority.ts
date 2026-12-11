import type { Priority } from '../api/projects.ts'
import type { Tone } from './Badge.tsx'

export const PRIORITY_LABELS: Record<Priority, string> = {
  HIGH: 'High',
  MEDIUM: 'Medium',
  LOW: 'Low',
}

export const PRIORITY_TONES: Record<Priority, Tone> = {
  HIGH: 'red',
  MEDIUM: 'amber',
  LOW: 'neutral',
}
