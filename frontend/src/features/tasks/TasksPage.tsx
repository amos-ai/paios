import { useState } from 'react'
import { deleteTask, setTaskStatus, type Task, type TaskStatus } from '../../api/tasks.ts'
import LoadError from '../../components/LoadError.tsx'
import { MESSAGE, PRIMARY_BUTTON, TITLE } from '../../components/styles.ts'
import { mayLeave } from '../../unsaved.ts'
import { DEFAULT_FILTERS } from './filters.ts'
import TaskFilters from './TaskFilters.tsx'
import TaskForm from './TaskForm.tsx'
import TaskList from './TaskList.tsx'
import { useAllProjects, useTasks } from './useTasks.ts'

export default function TasksPage() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  // The open form: a task being edited, 'new', or none.
  const [editing, setEditing] = useState<Task | 'new' | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const { tasks, error, reload } = useTasks(filters)
  const { projects, error: projectsError, reload: reloadProjects } = useAllProjects()
  const loadError = error ?? projectsError
  const overdue = tasks?.filter((task) => task.overdue).length ?? 0
  const hasOpenProject = Boolean(projects?.some((p) => p.status !== 'ARCHIVED'))

  /** Another form takes the place of the open one. */
  function open(next: Task | 'new') {
    if (next === editing || mayLeave()) setEditing(next)
  }

  /** A change from the list closes the open form of the same task. */
  function mayClose(task: Task) {
    return editing === null || editing === 'new' || editing.id !== task.id || mayLeave()
  }

  async function act(task: Task, verb: string, action: () => Promise<unknown>) {
    setBusyId(task.id)
    setActionError(null)
    try {
      await action()
      // Saving an open form for this task would undo the change, or fail after a delete.
      setEditing((open) => (open !== 'new' && open?.id === task.id ? null : open))
      reload()
    } catch (e) {
      setActionError(`Could not ${verb} ${task.title}: ${(e as Error).message}`)
    } finally {
      setBusyId(null)
    }
  }

  function changeStatus(task: Task, status: TaskStatus) {
    if (mayClose(task)) act(task, 'update', () => setTaskStatus(task.id, status))
  }

  function remove(task: Task) {
    if (window.confirm(`Delete "${task.title}"? This cannot be undone.`)) {
      act(task, 'delete', () => deleteTask(task.id))
    }
  }

  function saved() {
    setEditing(null)
    reload()
  }

  return (
    <section aria-labelledby="tasks-heading" className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 id="tasks-heading" className={TITLE}>
          Tasks
        </h2>
        <button type="button" className={PRIMARY_BUTTON} disabled={!hasOpenProject} onClick={() => open('new')}>
          New task
        </button>
      </div>

      {projects && !hasOpenProject && (
        <p className={MESSAGE}>
          Every task belongs to a project.{' '}
          <a href="#projects" className="underline">
            Create a project first
          </a>
          .
        </p>
      )}

      {editing && projects && (
        <TaskForm
          // A new key resets the fields when switching between tasks.
          key={editing === 'new' ? 'new' : editing.id}
          task={editing === 'new' ? undefined : editing}
          projects={projects}
          defaultProjectId={filters.projectId}
          onSaved={saved}
          onCancel={() => setEditing(null)}
        />
      )}

      <TaskFilters filters={filters} projects={projects ?? []} onChange={setFilters} />

      {actionError && (
        <p role="alert" className="text-sm text-danger">
          {actionError}
        </p>
      )}

      {loadError ? (
        <LoadError
          boxed
          what="tasks"
          error={loadError}
          onRetry={() => {
            reload()
            reloadProjects()
          }}
        />
      ) : !tasks ? (
        <p className={MESSAGE}>Loading tasks…</p>
      ) : tasks.length === 0 ? (
        <p className={MESSAGE}>No tasks match.</p>
      ) : (
        <>
          <p className="text-sm text-muted">
            {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
            {overdue > 0 && `, ${overdue} overdue`}
          </p>
          <TaskList tasks={tasks} busyId={busyId} onStatus={changeStatus} onEdit={open} onDelete={remove} />
        </>
      )}
    </section>
  )
}
