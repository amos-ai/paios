import { useRef } from 'react'
import type { TaskStatus } from '../api/tasks.ts'

/**
 * The status a tick or untick should save. Unticking gives back what the task was before it was ticked
 * here, so a slip does not turn a blocked task into one to do. The server does not store that status,
 * so it is only known until the page is left.
 */
export function useTickStatus() {
  const before = useRef(new Map<number, TaskStatus>())

  return (taskId: number, current: TaskStatus | null, done: boolean): TaskStatus => {
    if (!done) return before.current.get(taskId) ?? 'TODO'
    if (current && current !== 'DONE') before.current.set(taskId, current)
    return 'DONE'
  }
}
