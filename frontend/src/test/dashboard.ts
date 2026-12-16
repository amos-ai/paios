import type { Dashboard, FocusItem } from '../api/dashboard.ts'
import { task } from './tasks.ts'

export function focusItem(overrides: Partial<FocusItem> = {}): FocusItem {
  return {
    slot: 1,
    slotRule: 'TOP_AREA',
    task: task(),
    facts: { area: 'SOFTWARE_ENGINEERING', projectPriority: 'HIGH', daysOverdue: 0, dueOnDate: false },
    inPlan: false,
    ...overrides,
  }
}

/** Empty by default. */
export function dashboard(overrides: Partial<Dashboard> = {}): Dashboard {
  return {
    today: '2026-01-15',
    focus: [],
    plan: { planned: 0, completed: 0, outcomesSet: 0, outcomesAchieved: 0 },
    attention: { urgent: [], blocked: [], trading: [] },
    areas: [],
    notConsidered: { inactiveProjectTasks: 0 },
    ...overrides,
  }
}
