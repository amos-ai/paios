package dev.paios.task;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import dev.paios.common.ConflictException;
import dev.paios.common.InvalidFieldException;
import dev.paios.common.ResourceNotFoundException;
import dev.paios.project.Priority;
import dev.paios.project.ProjectDeleted;
import dev.paios.project.ProjectService;
import dev.paios.project.ProjectStatus;
import dev.paios.project.dto.ProjectResponse;
import dev.paios.task.dto.TaskRequest;
import dev.paios.task.dto.TaskResponse;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The only way into the task module. Reaches projects through their service. */
@Service
@Transactional(readOnly = true)
public class TaskService {

    private static final List<TaskStatus> OPEN =
            List.of(TaskStatus.TODO, TaskStatus.IN_PROGRESS, TaskStatus.BLOCKED);

    private final TaskRepository repository;
    private final ProjectService projects;
    private final Clock clock;
    private final ApplicationEventPublisher events;

    TaskService(TaskRepository repository, ProjectService projects, Clock clock, ApplicationEventPublisher events) {
        this.repository = repository;
        this.projects = projects;
        this.clock = clock;
        this.events = events;
    }

    /**
     * Every filter is optional. With no status, open tasks only. With no project,
     * tasks of archived projects are left out.
     */
    public List<TaskResponse> list(Long projectId, List<TaskStatus> statuses, Priority priority, TaskSort sort) {
        List<TaskStatus> wanted = statuses == null || statuses.isEmpty() ? OPEN : statuses;
        List<Task> tasks = projectId == null
                ? repository.findByStatusIn(wanted)
                : repository.findByProjectIdAndStatusIn(projectId, wanted);
        // One query for all projects, not one per task.
        Map<Long, ProjectResponse> byId = projects.listAll().stream()
                .collect(Collectors.toMap(ProjectResponse::id, Function.identity()));
        LocalDate today = today();
        return tasks.stream()
                .filter(task -> priority == null || task.getPriority() == priority)
                .filter(task -> projectId != null
                        || byId.get(task.getProjectId()).status() != ProjectStatus.ARCHIVED)
                .sorted(sort.order())
                .map(task -> toResponse(task, byId.get(task.getProjectId()), today))
                .toList();
    }

    /** For other modules. Done tasks and archived projects included; unknown ids are skipped. */
    public List<TaskResponse> findByIds(Collection<Long> ids) {
        if (ids.isEmpty()) {
            return List.of();
        }
        Map<Long, ProjectResponse> byId = projects.listAll().stream()
                .collect(Collectors.toMap(ProjectResponse::id, Function.identity()));
        LocalDate today = today();
        return repository.findAllById(ids).stream()
                .map(task -> toResponse(task, byId.get(task.getProjectId()), today))
                .toList();
    }

    public TaskResponse get(long id) {
        return toResponse(find(id));
    }

    @Transactional
    public TaskResponse create(TaskRequest request) {
        requireOpenProject(request.projectId());
        Task task = new Task(request.projectId(), request.title(), request.description(), request.priority(),
                request.status(), request.dueDate(), now());
        return toResponse(repository.save(task));
    }

    @Transactional
    public TaskResponse update(long id, TaskRequest request) {
        Task task = find(id);
        // A task already in an archived project stays editable; only moving one in is refused.
        if (!task.getProjectId().equals(request.projectId())) {
            requireOpenProject(request.projectId());
        }
        task.update(request.projectId(), request.title(), request.description(), request.priority(),
                request.status(), request.dueDate(), now());
        return toResponse(task);
    }

    @Transactional
    public TaskResponse changeStatus(long id, TaskStatus status) {
        Task task = find(id);
        task.changeStatus(status, now());
        return toResponse(task);
    }

    @Transactional
    public void delete(long id) {
        Task task = find(id);
        events.publishEvent(new TaskDeleted(task.getId(), task.getTitle(), task.getCompletedAt()));
        repository.delete(task);
    }

    /** Runs inside the deleting transaction. Refuses rather than deleting work along with the project. */
    @EventListener
    public void projectDeleted(ProjectDeleted event) {
        long count = repository.countByProjectId(event.id());
        if (count > 0) {
            throw new ConflictException("It still has %d %s, counting finished ones. Delete them first, or archive the project."
                    .formatted(count, count == 1 ? "task" : "tasks"));
        }
    }

    private Task find(long id) {
        return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Task", id));
    }

    private void requireOpenProject(long projectId) {
        ProjectResponse project = projects.findIfExists(projectId)
                .orElseThrow(() -> new InvalidFieldException("projectId", "project does not exist"));
        if (project.status() == ProjectStatus.ARCHIVED) {
            throw new InvalidFieldException("projectId", "project is archived");
        }
    }

    private LocalDate today() {
        return LocalDate.now(clock);
    }

    private Instant now() {
        return Instant.now(clock).truncatedTo(ChronoUnit.MICROS);
    }

    private TaskResponse toResponse(Task task) {
        // The foreign key guarantees the project exists.
        return toResponse(task, projects.findIfExists(task.getProjectId()).orElseThrow(), today());
    }

    private static TaskResponse toResponse(Task t, ProjectResponse project, LocalDate today) {
        boolean open = t.getStatus() != TaskStatus.DONE;
        LocalDate due = t.getDueDate();
        return new TaskResponse(t.getId(), t.getProjectId(), project.name(), project.status(), t.getTitle(),
                t.getDescription(), t.getPriority(), t.getStatus(), due,
                open && due != null && due.isBefore(today),
                open && due != null && due.isEqual(today),
                t.getCompletedAt(), t.getCreatedAt(), t.getUpdatedAt());
    }
}
