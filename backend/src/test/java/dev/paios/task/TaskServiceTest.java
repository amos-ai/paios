package dev.paios.task;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import dev.paios.common.InvalidFieldException;
import dev.paios.common.ResourceNotFoundException;
import dev.paios.project.Priority;
import dev.paios.project.ProjectCategory;
import dev.paios.project.ProjectService;
import dev.paios.project.ProjectStatus;
import dev.paios.project.dto.ProjectResponse;
import dev.paios.task.dto.TaskRequest;
import dev.paios.task.dto.TaskResponse;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.InOrder;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.test.util.ReflectionTestUtils;

class TaskServiceTest {

    private static final Instant EARLIER = Instant.parse("2026-01-01T08:00:00Z");
    private static final Instant NOW = Instant.parse("2026-01-15T23:30:00Z");
    private static final LocalDate TODAY = LocalDate.parse("2026-01-15");

    private final TaskRepository repository = mock(TaskRepository.class);
    private final ProjectService projects = mock(ProjectService.class);
    private final ApplicationEventPublisher events = mock(ApplicationEventPublisher.class);
    private final TaskService service = service(ZoneOffset.UTC);

    private TaskService service(ZoneId zone) {
        return new TaskService(repository, projects, Clock.fixed(NOW, zone), events);
    }

    @Test
    void completingStampsTheTimeAndReopeningClearsIt() {
        existing(task(1, 10, TaskStatus.TODO));
        project(10, ProjectStatus.ACTIVE);

        assertThat(service.changeStatus(1, TaskStatus.DONE).completedAt()).isEqualTo(NOW);
        assertThat(service.changeStatus(1, TaskStatus.TODO).completedAt()).isNull();
    }

    @Test
    void completingTwiceKeepsTheFirstTime() {
        existing(task(1, 10, TaskStatus.DONE));
        project(10, ProjectStatus.ACTIVE);

        TaskResponse again = service.changeStatus(1, TaskStatus.DONE);

        assertThat(again.completedAt()).isEqualTo(EARLIER);
        assertThat(again.updatedAt()).isEqualTo(EARLIER);
    }

    @Test
    void editingADoneTaskKeepsItsCompletionTime() {
        existing(task(1, 10, TaskStatus.DONE));
        project(10, ProjectStatus.ACTIVE);

        TaskResponse edited = service.update(1, request(10, TaskStatus.DONE));

        assertThat(edited.completedAt()).isEqualTo(EARLIER);
        assertThat(edited.updatedAt()).isEqualTo(NOW);
    }

    @ParameterizedTest
    @CsvSource({
            "2026-01-14, TODO, true, false",
            "2026-01-15, TODO, false, true",
            "2026-01-16, TODO, false, false",
            "2026-01-14, DONE, false, false",
            ", TODO, false, false",
    })
    void overdueMeansDueBeforeTodayAndStillOpen(LocalDate due, TaskStatus status, boolean overdue,
            boolean dueToday) {
        existing(task(1, 10, status, due));
        project(10, ProjectStatus.ACTIVE);

        TaskResponse response = service.get(1);

        assertThat(response.overdue()).isEqualTo(overdue);
        assertThat(response.dueToday()).isEqualTo(dueToday);
    }

    /** 23:30 UTC on the 15th is already the 16th in Rome. */
    @Test
    void todayDependsOnTheConfiguredTimezone() {
        existing(task(1, 10, TaskStatus.TODO, TODAY));
        project(10, ProjectStatus.ACTIVE);

        assertThat(service(ZoneId.of("Europe/Rome")).get(1).overdue()).isTrue();
    }

    @Test
    void refusesAMissingOrArchivedProject() {
        project(10, ProjectStatus.ARCHIVED);

        assertThatThrownBy(() -> service.create(request(10, TaskStatus.TODO)))
                .isInstanceOf(InvalidFieldException.class).hasMessage("project is archived");
        assertThatThrownBy(() -> service.create(request(99, TaskStatus.TODO)))
                .isInstanceOf(InvalidFieldException.class).hasMessage("project does not exist");
        verify(repository, never()).save(any());
    }

    @Test
    void refusesMovingIntoAnArchivedProjectButAllowsEditingInside() {
        existing(task(1, 10, TaskStatus.TODO));
        project(10, ProjectStatus.ARCHIVED);
        project(11, ProjectStatus.ARCHIVED);

        assertThat(service.update(1, request(10, TaskStatus.DONE)).status()).isEqualTo(TaskStatus.DONE);
        assertThatThrownBy(() -> service.update(1, request(11, TaskStatus.TODO)))
                .isInstanceOf(InvalidFieldException.class);
    }

    @Test
    void announcesADeletionBeforeRemovingTheTask() {
        Task task = task(1, 10, TaskStatus.DONE);
        existing(task);

        service.delete(1);

        InOrder order = inOrder(events, repository);
        order.verify(events).publishEvent(new TaskDeleted(1, "Task", EARLIER));
        order.verify(repository).delete(task);
    }

    @Test
    void missingTaskIsNotFound() {
        assertThatThrownBy(() -> service.delete(7)).isInstanceOf(ResourceNotFoundException.class);
    }

    @ParameterizedTest
    @CsvSource({
            "DUE_DATE, 3;2;1;4",
            "PRIORITY, 2;1;3;4",
            "NEWEST, 4;3;2;1",
            "TITLE, 4;3;2;1",
    })
    void sortsOpenTasks(TaskSort sort, String expected) {
        open(
                sortable(1, "d", Priority.MEDIUM, "2026-02-02", EARLIER),
                sortable(2, "c", Priority.HIGH, "2026-02-01", EARLIER.plusSeconds(1)),
                sortable(3, "B", Priority.LOW, "2026-01-01", EARLIER.plusSeconds(2)),
                sortable(4, "a", Priority.LOW, null, EARLIER.plusSeconds(3)));

        assertThat(service.list(null, null, null, sort))
                .extracting(task -> String.valueOf(task.id()))
                .containsExactly(expected.split(";"));
    }

    @Test
    void sortsByCompletionNewestFirst() {
        Task older = sortable(1, "a", Priority.LOW, null, EARLIER);
        older.changeStatus(TaskStatus.DONE, EARLIER);
        Task newer = sortable(2, "b", Priority.LOW, null, EARLIER);
        newer.changeStatus(TaskStatus.DONE, NOW);
        open(older, newer, sortable(3, "c", Priority.LOW, null, EARLIER));

        assertThat(service.list(null, null, null, TaskSort.COMPLETED))
                .extracting(TaskResponse::id).containsExactly(2L, 1L, 3L);
    }

    @Test
    void listLeavesOutArchivedProjectsUnlessOneIsNamed() {
        Task task = task(1, 10, TaskStatus.TODO);
        when(repository.findByStatusIn(anyCollection())).thenReturn(List.of(task));
        when(repository.findByProjectIdAndStatusIn(10, List.of(TaskStatus.TODO))).thenReturn(List.of(task));
        project(10, ProjectStatus.ARCHIVED);

        assertThat(service.list(null, null, null, TaskSort.DUE_DATE)).isEmpty();
        assertThat(service.list(10L, List.of(TaskStatus.TODO), null, TaskSort.DUE_DATE)).hasSize(1);
    }

    @Test
    void listAsksForOpenStatusesByDefault() {
        service.list(null, List.of(), null, TaskSort.DUE_DATE);

        verify(repository).findByStatusIn(
                List.of(TaskStatus.TODO, TaskStatus.IN_PROGRESS, TaskStatus.BLOCKED));
    }

    private void open(Task... tasks) {
        when(repository.findByStatusIn(anyCollection())).thenReturn(List.of(tasks));
        project(10, ProjectStatus.ACTIVE);
    }

    private void existing(Task task) {
        when(repository.findById(task.getId())).thenReturn(Optional.of(task));
    }

    private void project(long id, ProjectStatus status) {
        ProjectResponse project = new ProjectResponse(id, "Project " + id, ProjectCategory.RESTOS,
                Priority.LOW, status, null, EARLIER, EARLIER);
        when(projects.findIfExists(id)).thenReturn(Optional.of(project));
        // The mock lists whichever project was registered last, which is enough for these tests.
        when(projects.listAll()).thenReturn(List.of(project));
    }

    private static Task task(long id, long projectId, TaskStatus status) {
        return task(id, projectId, status, null);
    }

    private static Task task(long id, long projectId, TaskStatus status, LocalDate due) {
        return withId(new Task(projectId, "Task", null, Priority.LOW, status, due, EARLIER), id);
    }

    private static Task sortable(long id, String title, Priority priority, String due, Instant created) {
        LocalDate date = due == null ? null : LocalDate.parse(due);
        return withId(new Task(10, title, null, priority, TaskStatus.TODO, date, created), id);
    }

    private static Task withId(Task task, long id) {
        ReflectionTestUtils.setField(task, "id", id);
        return task;
    }

    private static TaskRequest request(long projectId, TaskStatus status) {
        return new TaskRequest(projectId, "Task", null, Priority.LOW, status, null);
    }
}
