import { useState } from 'react'
import { DEFAULT_FILTERS } from './filters.ts'
import TaskFilters from './TaskFilters.tsx'
import TaskList from './TaskList.tsx'
import { useAllProjects, useTasks } from './useTasks.ts'

export default function TasksPage() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const { tasks, error, reload } = useTasks(filters)
  const { projects, error: projectsError, reload: reloadProjects } = useAllProjects()
  const loadError = error ?? projectsError
  const overdue = tasks?.filter((task) => task.overdue).length ?? 0

  return (
    <section aria-labelledby="tasks-heading" className="mt-8 space-y-4">
      <h2 id="tasks-heading" className="text-xl font-semibold">
        Tasks
      </h2>

      {projects && !projects.some((p) => p.status !== 'ARCHIVED') && (
        <p className="text-slate-600">
          Every task belongs to a project.{' '}
          <a href="#projects" className="underline">
            Create a project first
          </a>
          .
        </p>
      )}

      <TaskFilters filters={filters} projects={projects ?? []} onChange={setFilters} />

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
          <TaskList tasks={tasks} />
        </>
      )}
    </section>
  )
}
