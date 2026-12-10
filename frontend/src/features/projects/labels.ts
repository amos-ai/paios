import type { Priority, ProjectCategory, ProjectStatus } from '../../api/projects.ts'
import type { Tone } from '../../components/Badge.tsx'

export const CATEGORY_LABELS: Record<ProjectCategory, string> = {
  SOFTWARE_ENGINEERING: 'Software Engineering',
  WEBSITE_BUSINESS: 'Website Business',
  RESTOS: 'RestOS',
  TRADING: 'Trading',
}

export const PRIORITY_LABELS: Record<Priority, string> = {
  HIGH: 'High',
  MEDIUM: 'Medium',
  LOW: 'Low',
}

export const STATUS_LABELS: Record<ProjectStatus, string> = {
  PLANNED: 'Planned',
  ACTIVE: 'Active',
  ON_HOLD: 'On hold',
  COMPLETED: 'Completed',
  ARCHIVED: 'Archived',
}

export const PRIORITY_TONES: Record<Priority, Tone> = {
  HIGH: 'red',
  MEDIUM: 'amber',
  LOW: 'neutral',
}

export const STATUS_TONES: Record<ProjectStatus, Tone> = {
  PLANNED: 'blue',
  ACTIVE: 'green',
  ON_HOLD: 'amber',
  COMPLETED: 'neutral',
  ARCHIVED: 'neutral',
}
