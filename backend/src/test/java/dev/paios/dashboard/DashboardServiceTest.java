package dev.paios.dashboard;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

import dev.paios.common.InvalidFieldException;
import dev.paios.planning.PlanningService;
import dev.paios.planning.dto.DayResponse;
import dev.paios.project.Priority;
import dev.paios.project.ProjectCategory;
import dev.paios.project.ProjectService;
import dev.paios.project.ProjectStatus;
import dev.paios.project.dto.ProjectResponse;
import dev.paios.task.TaskService;
import dev.paios.task.TaskSort;
import dev.paios.task.TaskStatus;
import dev.paios.task.dto.TaskResponse;

import org.junit.jupiter.api.Test;

class DashboardServiceTest {

    /** Half past midnight on 15 January in Rome, still the 14th in UTC. */
    private static final Instant NOW = Instant.parse("2026-01-14T23:30:00Z");
    private static final LocalDate TODAY = LocalDate.of(2026, 1, 15);

    private final TaskService tasks = mock(TaskService.class);
    private final ProjectService projects = mock(ProjectService.class);
    private final PlanningService planning = mock(PlanningService.class);
    private final DashboardService service =
            new DashboardService(tasks, projects, planning, Clock.fixed(NOW, ZoneId.of("Europe/Rome")));

    @Test
    void judgesUrgencyOnTheDateAskedAboutInTheConfiguredZone() {
        given(task(1, TODAY.minusDays(3)));
        givenDay(TODAY.plusDays(1), 1L);

        var focus = service.focus(TODAY.plusDays(1));

        assertThat(focus.items()).singleElement().satisfies(item -> {
            assertThat(item.facts().daysOverdue()).isEqualTo(4);
            assertThat(item.facts().dueOnDate()).isFalse();
            assertThat(item.inPlan()).isTrue();
        });
    }

    @Test
    void refusesADayThatIsOver() {
        assertThatThrownBy(() -> service.focus(TODAY.minusDays(1))).isInstanceOf(InvalidFieldException.class);
    }

    private void given(TaskResponse... open) {
        when(tasks.list(null, null, null, TaskSort.DUE_DATE)).thenReturn(List.of(open));
        when(projects.listAll()).thenReturn(List.of(new ProjectResponse(1, "Portfolio",
                ProjectCategory.SOFTWARE_ENGINEERING, Priority.HIGH, ProjectStatus.ACTIVE, null, NOW, NOW)));
    }

    private void givenDay(LocalDate date, long plannedTask) {
        var item = new DayResponse.Item(plannedTask, "Task", "Portfolio", ProjectStatus.ACTIVE, Priority.HIGH,
                TaskStatus.TODO, null, false, false);
        when(planning.get(date)).thenReturn(new DayResponse(date, TODAY, true, false, List.of(), List.of(item),
                new DayResponse.Review(null, null, null, null, null), 1, 0));
    }

    private static TaskResponse task(long id, LocalDate due) {
        return new TaskResponse(id, 1, "Portfolio", ProjectStatus.ACTIVE, "Task", null, Priority.HIGH,
                TaskStatus.TODO, due, due.isBefore(TODAY), due.isEqual(TODAY), null, NOW, NOW);
    }
}
