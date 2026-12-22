import { useState } from 'react'
import { archiveProject, deleteProject, type Project } from '../../api/projects.ts'
import { PRIMARY_BUTTON } from '../../components/styles.ts'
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
    act(project, 'archive', () => archiveProject(project.id))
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
    <section aria-labelledby="projects-heading" className="mt-8 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="projects-heading" className="text-xl font-semibold">
          {showArchived ? 'Archived projects' : 'Projects'}
        </h2>
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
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
            onClick={() => setEditing('new')}
          >
            New project
          </button>
        </div>
      </div>

      {showArchived && <p className="text-sm text-slate-600">To restore a project, edit it and change its status.</p>}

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
        <p role="alert" className="text-sm text-red-700">
          {actionError}
        </p>
      )}

      {error ? (
        <div role="alert" className="text-sm text-red-700">
          Could not load projects: {error}{' '}
          <button type="button" className="underline" onClick={reload}>
            Try again
          </button>
        </div>
      ) : !projects ? (
        <p className="text-slate-600">Loading projects…</p>
      ) : (
        <>
          {!showArchived && <ProjectSummary projects={projects} />}
          {projects.length === 0 ? (
            <p className="text-slate-600">{showArchived ? 'No archived projects.' : 'No projects yet.'}</p>
          ) : (
            <ProjectList
              projects={projects}
              busyId={busyId}
              onEdit={setEditing}
              onArchive={archive}
              onDelete={remove}
            />
          )}
        </>
      )}
    </section>
  )
}
