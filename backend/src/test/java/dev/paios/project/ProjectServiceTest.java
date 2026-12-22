package dev.paios.project;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import dev.paios.common.ConflictException;
import dev.paios.common.ResourceNotFoundException;
import dev.paios.project.dto.ProjectRequest;
import dev.paios.project.dto.ProjectResponse;

import org.junit.jupiter.api.Test;
import org.mockito.InOrder;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.test.util.ReflectionTestUtils;

class ProjectServiceTest {

    private static final Instant EARLIER = Instant.parse("2026-01-01T08:00:00Z");
    private static final Instant NOW = Instant.parse("2026-01-15T10:00:00.123456789Z");
    private static final Instant NOW_MICROS = Instant.parse("2026-01-15T10:00:00.123456Z");

    private final ProjectRepository repository = mock(ProjectRepository.class);
    private final ApplicationEventPublisher events = mock(ApplicationEventPublisher.class);
    private final ProjectService service =
            new ProjectService(repository, Clock.fixed(NOW, ZoneOffset.UTC), events);

    @Test
    void createStampsBothTimesFromTheClock() {
        when(repository.save(any())).thenAnswer(call -> withId(call.getArgument(0), 1));

        ProjectResponse created = service.create(request("Portfolio", ProjectStatus.ACTIVE, null));

        assertThat(created.createdAt()).isEqualTo(NOW_MICROS);
        assertThat(created.updatedAt()).isEqualTo(NOW_MICROS);
    }

    @Test
    void requestTextIsTrimmedAndBlankObjectiveBecomesNull() {
        ProjectRequest request = request("  Portfolio  ", ProjectStatus.ACTIVE, "   ");

        assertThat(request.name()).isEqualTo("Portfolio");
        assertThat(request.objective()).isNull();
    }

    @Test
    void updateReplacesFieldsAndKeepsCreationTime() {
        Project project = existing(1, "Old", ProjectCategory.RESTOS, Priority.LOW, ProjectStatus.PLANNED);

        ProjectResponse updated = service.update(1, request("New", ProjectStatus.ACTIVE, "Ship it"));

        assertThat(updated.name()).isEqualTo("New");
        assertThat(updated.status()).isEqualTo(ProjectStatus.ACTIVE);
        assertThat(updated.objective()).isEqualTo("Ship it");
        assertThat(updated.createdAt()).isEqualTo(EARLIER);
        assertThat(project.getUpdatedAt()).isEqualTo(NOW_MICROS);
    }

    @Test
    void archivingTwiceChangesNothingTheSecondTime() {
        existing(1, "Done", ProjectCategory.RESTOS, Priority.LOW, ProjectStatus.ARCHIVED);

        assertThat(service.archive(1).updatedAt()).isEqualTo(EARLIER);
    }

    @Test
    void deletingAnnouncesItFirst() {
        Project project = existing(1, "Mistake", ProjectCategory.RESTOS, Priority.LOW, ProjectStatus.PLANNED);

        service.delete(1);

        InOrder order = inOrder(events, repository);
        order.verify(events).publishEvent(new ProjectDeleted(1));
        order.verify(repository).delete(project);
    }

    @Test
    void aListenerCanStopTheDeletion() {
        existing(1, "Busy", ProjectCategory.RESTOS, Priority.LOW, ProjectStatus.ACTIVE);
        doThrow(new ConflictException("in use")).when(events).publishEvent(new ProjectDeleted(1));

        assertThatThrownBy(() -> service.delete(1)).isInstanceOf(ConflictException.class);

        verify(repository, never()).delete(any());
    }

    @Test
    void missingProjectIsNotFound() {
        when(repository.findById(7L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.get(7)).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> service.archive(7)).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> service.delete(7)).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void listSortsByCategoryThenPriorityThenName() {
        List<Project> unsorted = List.of(
                project(1, "Trade", ProjectCategory.TRADING, Priority.HIGH, ProjectStatus.ACTIVE),
                project(2, "beta", ProjectCategory.SOFTWARE_ENGINEERING, Priority.MEDIUM, ProjectStatus.ACTIVE),
                project(3, "Low", ProjectCategory.SOFTWARE_ENGINEERING, Priority.LOW, ProjectStatus.ACTIVE),
                project(4, "Alpha", ProjectCategory.SOFTWARE_ENGINEERING, Priority.MEDIUM, ProjectStatus.ACTIVE));
        when(repository.findByStatusNot(ProjectStatus.ARCHIVED)).thenReturn(unsorted);

        assertThat(service.list(null)).extracting(ProjectResponse::name)
                .containsExactly("Alpha", "beta", "Low", "Trade");
    }

    @Test
    void listFiltersByStatusWhenAsked() {
        service.list(ProjectStatus.ARCHIVED);

        verify(repository).findByStatus(ProjectStatus.ARCHIVED);
    }

    private Project existing(long id, String name, ProjectCategory category, Priority priority,
            ProjectStatus status) {
        Project project = project(id, name, category, priority, status);
        when(repository.findById(id)).thenReturn(Optional.of(project));
        return project;
    }

    private static Project project(long id, String name, ProjectCategory category, Priority priority,
            ProjectStatus status) {
        return withId(new Project(name, category, priority, status, null, EARLIER), id);
    }

    private static Project withId(Project project, long id) {
        ReflectionTestUtils.setField(project, "id", id);
        return project;
    }

    private static ProjectRequest request(String name, ProjectStatus status, String objective) {
        return new ProjectRequest(name, ProjectCategory.SOFTWARE_ENGINEERING, Priority.HIGH, status, objective);
    }
}
