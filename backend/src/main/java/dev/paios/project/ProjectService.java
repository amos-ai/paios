package dev.paios.project;

import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

import dev.paios.common.ResourceNotFoundException;
import dev.paios.project.dto.ProjectRequest;
import dev.paios.project.dto.ProjectResponse;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The only way into the project module. Entities never leave it. */
@Service
@Transactional(readOnly = true)
public class ProjectService {

    /** Sorted here because SQL would order the stored text: HIGH, LOW, MEDIUM. */
    private static final Comparator<Project> LIST_ORDER = Comparator
            .comparing(Project::getCategory)
            .thenComparing(Project::getPriority)
            .thenComparing(Project::getName, String.CASE_INSENSITIVE_ORDER)
            .thenComparing(Project::getId);

    private final ProjectRepository repository;
    private final Clock clock;
    private final ApplicationEventPublisher events;

    ProjectService(ProjectRepository repository, Clock clock, ApplicationEventPublisher events) {
        this.repository = repository;
        this.clock = clock;
        this.events = events;
    }

    /** With no status, archived projects are left out. */
    public List<ProjectResponse> list(ProjectStatus status) {
        List<Project> projects = status == null
                ? repository.findByStatusNot(ProjectStatus.ARCHIVED)
                : repository.findByStatus(status);
        return projects.stream().sorted(LIST_ORDER).map(ProjectService::toResponse).toList();
    }

    /** Every project, archived ones included. For other modules. */
    public List<ProjectResponse> listAll() {
        return repository.findAll().stream().sorted(LIST_ORDER).map(ProjectService::toResponse).toList();
    }

    /** For other modules, where a missing project is bad input rather than a missing resource. */
    public Optional<ProjectResponse> findIfExists(long id) {
        return repository.findById(id).map(ProjectService::toResponse);
    }

    public ProjectResponse get(long id) {
        return toResponse(find(id));
    }

    @Transactional
    public ProjectResponse create(ProjectRequest request) {
        Project project = new Project(request.name(), request.category(), request.priority(),
                request.status(), request.objective(), now());
        return toResponse(repository.save(project));
    }

    @Transactional
    public ProjectResponse update(long id, ProjectRequest request) {
        Project project = find(id);
        project.update(request.name(), request.category(), request.priority(), request.status(),
                request.objective(), now());
        return toResponse(project);
    }

    @Transactional
    public ProjectResponse archive(long id) {
        Project project = find(id);
        project.archive(now());
        return toResponse(project);
    }

    /** Only a project without tasks: the task module refuses otherwise. */
    @Transactional
    public void delete(long id) {
        Project project = find(id);
        events.publishEvent(new ProjectDeleted(project.getId()));
        repository.delete(project);
    }

    private Project find(long id) {
        return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Project", id));
    }

    /** PostgreSQL keeps microseconds, so a response matches what is read back later. */
    private Instant now() {
        return Instant.now(clock).truncatedTo(ChronoUnit.MICROS);
    }

    private static ProjectResponse toResponse(Project p) {
        return new ProjectResponse(p.getId(), p.getName(), p.getCategory(), p.getPriority(),
                p.getStatus(), p.getObjective(), p.getCreatedAt(), p.getUpdatedAt());
    }
}
