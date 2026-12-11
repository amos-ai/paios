import { useState } from 'react'
import { deleteTask, setTaskStatus, type Task, type TaskStatus } from '../../api/tasks.ts'
import { PRIMARY_BUTTON } from '../../components/styles.ts'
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
    act(task, 'update', () => setTaskStatus(task.id, status))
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
    <section aria-labelledby="tasks-heading" className="mt-8 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 id="tasks-heading" className="text-xl font-semibold">
          Tasks
        </h2>
        <button type="button" className={PRIMARY_BUTTON} disabled={!hasOpenProject} onClick={() => setEditing('new')}>
          New task
        </button>
      </div>

      {projects && !hasOpenProject && (
        <p className="text-slate-600">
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
        <p role="alert" className="text-sm text-red-700">
          {actionError}
        </p>
      )}

      {loadError ? (
        <div role="alert" className="text-sm text-red-700">
          Could not load tasks: {loadError}{' '}
          <button
            type="button"
            className="underline"
            onClick={() => {
              reload()
              reloadProjects()
            }}
          >
            Try again
          </button>
        </div>
      ) : !tasks ? (
        <p className="text-slate-600">Loading tasks…</p>
      ) : tasks.length === 0 ? (
        <p className="text-slate-600">No tasks match.</p>
      ) : (
        <>
          <p className="text-sm text-slate-600">
            {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
            {overdue > 0 && `, ${overdue} overdue`}
          </p>
          <TaskList tasks={tasks} busyId={busyId} onStatus={changeStatus} onEdit={setEditing} onDelete={remove} />
        </>
      )}
    </section>
  )
}
