import { useState } from 'react'
import { archiveProject, deleteProject, type Project } from '../../api/projects.ts'
import LoadError from '../../components/LoadError.tsx'
import { MESSAGE, PRIMARY_BUTTON, TITLE } from '../../components/styles.ts'
import { mayLeave } from '../../unsaved.ts'
import ProjectForm from './ProjectForm.tsx'
import ProjectList from './ProjectList.tsx'
import ProjectSummary from './ProjectSummary.tsx'
import { useProjects } from './useProjects.ts'

export default function ProjectsPage() {
  // The open form: a project being edited, 'new', or none.
  const [editing, setEditing] = useState<Project | 'new' | null>(null)
  const [showArchived, setShowArchived] = useState(false)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const { projects, error, reload } = useProjects(showArchived)

  /** Another form takes the place of the open one. */
  function open(next: Project | 'new') {
    if (next === editing || mayLeave()) setEditing(next)
  }

  /** A change from the list closes the open form of the same project. */
  function mayClose(project: Project) {
    return editing === null || editing === 'new' || editing.id !== project.id || mayLeave()
  }

  async function act(project: Project, verb: string, action: () => Promise<unknown>) {
    setBusyId(project.id)
    setActionError(null)
    try {
      await action()
      // Saving an open form for this project would silently restore it, or fail after a delete.
      setEditing((open) => (open !== 'new' && open?.id === project.id ? null : open))
      reload()
    } catch (e) {
      setActionError(`Could not ${verb} ${project.name}: ${(e as Error).message}`)
    } finally {
      setBusyId(null)
    }
  }

  function archive(project: Project) {
    if (mayClose(project)) act(project, 'archive', () => archiveProject(project.id))
  }

  function remove(project: Project) {
    if (window.confirm(`Delete "${project.name}"? This cannot be undone.`)) {
      act(project, 'delete', () => deleteProject(project.id))
    }
  }

  function saved() {
    setEditing(null)
    reload()
  }

  return (
    <section aria-labelledby="projects-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="projects-heading" className={TITLE}>
          {showArchived ? 'Archived projects' : 'Projects'}
        </h2>
        <div className="flex items-center gap-4">
          <label className="flex min-h-8 items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4"
              checked={showArchived}
              onChange={(e) => {
                setShowArchived(e.target.checked)
                setActionError(null)
              }}
            />
            Show archived
          </label>
          <button
            type="button"
            className={PRIMARY_BUTTON}
            onClick={() => open('new')}
          >
            New project
          </button>
        </div>
      </div>

      {showArchived && <p className="text-sm text-muted">To restore a project, edit it and change its status.</p>}

      {editing && (
        <ProjectForm
          // A new key resets the fields when switching between projects.
          key={editing === 'new' ? 'new' : editing.id}
          project={editing === 'new' ? undefined : editing}
          onSaved={saved}
          onCancel={() => setEditing(null)}
        />
      )}

      {actionError && (
        <p role="alert" className="text-sm text-danger">
          {actionError}
        </p>
      )}

      {error ? (
        <LoadError boxed what="projects" error={error} onRetry={reload} />
      ) : !projects ? (
        <p className={MESSAGE}>Loading projects…</p>
      ) : (
        <>
          {!showArchived && <ProjectSummary projects={projects} />}
          {projects.length === 0 ? (
            <p className={MESSAGE}>{showArchived ? 'No archived projects.' : 'No projects yet.'}</p>
          ) : (
            <ProjectList
              projects={projects}
              busyId={busyId}
              onEdit={open}
              onArchive={archive}
              onDelete={remove}
            />
          )}
        </>
      )}
    </section>
  )
}
