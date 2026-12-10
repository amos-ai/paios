import { useState } from 'react'
import { archiveProject, type Project } from '../../api/projects.ts'
import ProjectList from './ProjectList.tsx'
import ProjectSummary from './ProjectSummary.tsx'
import { useProjects } from './useProjects.ts'

export default function ProjectsPage() {
  const [showArchived, setShowArchived] = useState(false)
  const [archivingId, setArchivingId] = useState<number | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const { projects, error, reload } = useProjects(showArchived)

  async function archive(project: Project) {
    setArchivingId(project.id)
    setActionError(null)
    try {
      await archiveProject(project.id)
      reload()
    } catch (e) {
      setActionError(`Could not archive ${project.name}: ${(e as Error).message}`)
    } finally {
      setArchivingId(null)
    }
  }

  return (
    <section aria-labelledby="projects-heading" className="mt-8 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="projects-heading" className="text-xl font-semibold">
          {showArchived ? 'Archived projects' : 'Projects'}
        </h2>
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
      </div>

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
            <ProjectList projects={projects} archivingId={archivingId} onArchive={archive} />
          )}
        </>
      )}
    </section>
  )
}
