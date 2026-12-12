package dev.paios.planning;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import dev.paios.common.ConflictException;
import dev.paios.common.InvalidFieldException;
import dev.paios.common.ResourceNotFoundException;
import dev.paios.planning.dto.DayResponse;
import dev.paios.planning.dto.DaySummary;
import dev.paios.planning.dto.PlanRequest;
import dev.paios.planning.dto.ReviewRequest;
import dev.paios.project.Priority;
import dev.paios.project.ProjectStatus;
import dev.paios.task.TaskDeleted;
import dev.paios.task.TaskService;
import dev.paios.task.TaskStatus;
import dev.paios.task.dto.TaskResponse;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.ArgumentCaptor;

class PlanningServiceTest {

    /** 23:30 in Rome on the 15th. */
    private static final Instant NOW = Instant.parse("2026-01-15T22:30:00Z");
    private static final LocalDate TODAY = LocalDate.parse("2026-01-15");

    private final DailyRecordRepository records = mock(DailyRecordRepository.class);
    private final PlannedTaskRepository planned = mock(PlannedTaskRepository.class);
    private final TaskService tasks = mock(TaskService.class);
    private final PlanningService service = new PlanningService(records, planned, tasks,
            Clock.fixed(NOW, ZoneId.of("Europe/Rome")));

    @Test
    void anUnsavedDayIsEmptyAndEditable() {
        DayResponse day = service.today();

        assertThat(day.date()).isEqualTo(TODAY);
        assertThat(day.outcomes()).isEmpty();
        assertThat(day.tasks()).isEmpty();
        assertThat(day.planEditable()).isTrue();
        assertThat(day.reviewEditable()).isTrue();
    }

    @ParameterizedTest
    @CsvSource({ "2026-01-14, false, true", "2026-01-16, true, false" })
    void pastPlansAndFutureReviewsAreLocked(LocalDate date, boolean planEditable, boolean reviewEditable) {
        DayResponse day = service.get(date);

        assertThat(day.planEditable()).isEqualTo(planEditable);
        assertThat(day.reviewEditable()).isEqualTo(reviewEditable);
    }

    @Test
    void refusesToChangeAPastPlanOrReviewAFutureDay() {
        assertThatThrownBy(() -> service.savePlan(TODAY.minusDays(1), plan()))
                .isInstanceOf(ConflictException.class);
        assertThatThrownBy(() -> service.saveReview(TODAY.plusDays(1), new ReviewRequest("x", null, null, null, null)))
                .isInstanceOf(ConflictException.class);
        assertThatThrownBy(() -> service.setAchieved(TODAY.plusDays(1), 1, true))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void refusesAnUnreasonableDate() {
        assertThatThrownBy(() -> service.get(LocalDate.parse("2100-01-01")))
                .isInstanceOf(InvalidFieldException.class);
    }

    @ParameterizedTest
    @CsvSource({
            // Midnight in Rome is 23:00 UTC.
            "2026-01-14T22:59:00Z, true",
            "2026-01-14T23:01:00Z, false",
            "2026-01-10T12:00:00Z, true",
            ", false",
    })
    void aTaskCountsIfCompletedOnOrBeforeTheDay(Instant completedAt, boolean counts) {
        LocalDate yesterday = TODAY.minusDays(1);
        rows(yesterday, new PlannedTask(yesterday, 1, 0));
        known(task(1, completedAt == null ? TaskStatus.TODO : TaskStatus.DONE, ProjectStatus.ACTIVE, completedAt));

        DayResponse day = service.get(yesterday);

        assertThat(day.planned()).isEqualTo(1);
        assertThat(day.completed()).isEqualTo(counts ? 1 : 0);
    }

    @Test
    void aDeletedTaskKeepsItsTitleAndOutcome() {
        PlannedTask row = new PlannedTask(TODAY, 1, 0);
        row.remember("Old task", NOW);
        org.springframework.test.util.ReflectionTestUtils.setField(row, "taskId", null);
        rows(TODAY, row);

        DayResponse.Item item = service.get(TODAY).tasks().getFirst();

        assertThat(item.title()).isEqualTo("Old task");
        assertThat(item.removed()).isTrue();
        assertThat(item.completedOnDay()).isTrue();
    }

    @Test
    void savingAPlanMovesKeptRowsDeletesDroppedOnesAndAddsNewOnes() {
        PlannedTask kept = new PlannedTask(TODAY, 1, 0);
        PlannedTask dropped = new PlannedTask(TODAY, 2, 1);
        rows(TODAY, kept, dropped);
        known(task(3, TaskStatus.TODO, ProjectStatus.ACTIVE, null));
        recordExists(TODAY);

        service.savePlan(TODAY, plan(3, 1));

        assertThat(kept.getPosition()).isEqualTo(1);
        verify(planned).deleteAll(List.of(dropped));
        ArgumentCaptor<PlannedTask> added = ArgumentCaptor.forClass(PlannedTask.class);
        verify(planned).save(added.capture());
        assertThat(added.getValue().getTaskId()).isEqualTo(3);
        assertThat(added.getValue().getPosition()).isZero();
    }

    @ParameterizedTest
    @CsvSource({
            "DONE, ACTIVE, already done",
            "TODO, ARCHIVED, archived project",
    })
    void refusesToAddADoneTaskOrOneFromAnArchivedProject(TaskStatus status, ProjectStatus project,
            String message) {
        known(task(1, status, project, status == TaskStatus.DONE ? NOW : null));

        assertThatThrownBy(() -> service.savePlan(TODAY, plan(1)))
                .isInstanceOf(InvalidFieldException.class).hasMessageContaining(message);
        verify(planned, never()).save(any());
    }

    @Test
    void keepsATaskAlreadyPlannedEvenOnceItIsDone() {
        rows(TODAY, new PlannedTask(TODAY, 1, 0));
        known(task(1, TaskStatus.DONE, ProjectStatus.ARCHIVED, NOW));
        recordExists(TODAY);

        assertThat(service.savePlan(TODAY, plan(1)).tasks()).hasSize(1);
    }

    @Test
    void refusesUnknownAndRepeatedTasks() {
        assertThatThrownBy(() -> service.savePlan(TODAY, plan(9)))
                .isInstanceOf(InvalidFieldException.class).hasMessage("task 9 does not exist");
        assertThatThrownBy(() -> service.savePlan(TODAY, plan(1, 1)))
                .isInstanceOf(InvalidFieldException.class).hasMessage("must not list a task twice");
    }

    @Test
    void aTickSurvivesOnlyWhileItsWordingIsUnchanged() {
        DailyRecord record = recordExists(TODAY);
        record.setOutcomes(Arrays.asList("Send applications", "Call client"), NOW);
        service.setAchieved(TODAY, 1, true);
        service.setAchieved(TODAY, 2, true);

        DayResponse day = service.savePlan(TODAY,
                new PlanRequest(List.of("Send applications", "Call the client"), List.of()));

        assertThat(day.outcomes()).extracting(DayResponse.Outcome::achieved).containsExactly(true, false);
    }

    @Test
    void cannotTickAnOutcomeThatDoesNotExist() {
        recordExists(TODAY);

        assertThatThrownBy(() -> service.setAchieved(TODAY, 1, true))
                .isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> service.setAchieved(TODAY, 7, true))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @ParameterizedTest
    @CsvSource({
            // day offset, completed at, kept
            "-1, , true",
            "0, , false",
            "1, , false",
            "0, 2026-01-15T10:00:00Z, true",
            "1, 2026-01-15T10:00:00Z, true",
    })
    void deletingATaskKeepsHistoryAndClearsUnfinishedPlans(int offset, Instant completedAt, boolean kept) {
        PlannedTask row = new PlannedTask(TODAY.plusDays(offset), 1, 0);
        when(planned.findByTaskId(1)).thenReturn(List.of(row));

        service.taskDeleted(new TaskDeleted(1, "Gone", completedAt));

        assertThat(row.getRemovedTitle()).isEqualTo(kept ? "Gone" : null);
        verify(planned, kept ? never() : times(1)).delete(row);
    }

    @Test
    void historySummarisesOnlyDaysThatHoldSomethingNewestFirst() {
        LocalDate earlier = TODAY.minusDays(2);
        DailyRecord planOnly = new DailyRecord(earlier, NOW);
        DailyRecord outcomes = new DailyRecord(TODAY, NOW);
        outcomes.setOutcomes(List.of("a", "b"), NOW);
        outcomes.setAchieved(2, true, NOW);
        DailyRecord empty = new DailyRecord(TODAY.minusDays(1), NOW);
        when(records.findByRecordDateBetween(TODAY.minusDays(29), TODAY))
                .thenReturn(List.of(planOnly, empty, outcomes));
        when(planned.findByRecordDateBetween(TODAY.minusDays(29), TODAY))
                .thenReturn(List.of(new PlannedTask(earlier, 1, 0), new PlannedTask(earlier, 2, 1)));
        known(task(1, TaskStatus.DONE, ProjectStatus.ACTIVE, NOW.minusSeconds(86400 * 3)));
        known(task(2, TaskStatus.TODO, ProjectStatus.ACTIVE, null));

        assertThat(service.history(null, null)).containsExactly(
                new DaySummary(TODAY, 0, 0, 2, 1, false),
                new DaySummary(earlier, 2, 1, 0, 0, false));
    }

    @ParameterizedTest
    @CsvSource({ "2026-01-16, 2026-01-15", "2025-01-14, 2026-01-15", "1999-01-01, 2026-01-15" })
    void historyRefusesABackwardsOrOverlongRange(LocalDate from, LocalDate to) {
        assertThatThrownBy(() -> service.history(from, to)).isInstanceOf(InvalidFieldException.class);
    }

    private DailyRecord recordExists(LocalDate date) {
        DailyRecord record = new DailyRecord(date, NOW);
        when(records.findById(date)).thenReturn(Optional.of(record));
        return record;
    }

    private void rows(LocalDate date, PlannedTask... rows) {
        when(planned.findByRecordDateOrderByPositionAscIdAsc(date)).thenReturn(Arrays.asList(rows));
    }

    /** Makes findByIds answer with those of these tasks that were asked for. */
    private final List<TaskResponse> known = new ArrayList<>();

    private void known(TaskResponse task) {
        known.add(task);
        when(tasks.findByIds(anyCollection())).thenAnswer(call -> {
            Collection<Long> ids = call.getArgument(0);
            return known.stream().filter(t -> ids.contains(t.id())).toList();
        });
    }

    private static TaskResponse task(long id, TaskStatus status, ProjectStatus project, Instant completedAt) {
        return new TaskResponse(id, 10, "Project", project, "Task " + id, null, Priority.LOW, status, null,
                false, false, completedAt, NOW, NOW);
    }

    private static PlanRequest plan(long... ids) {
        return new PlanRequest(List.of(), Arrays.stream(ids).boxed().toList());
    }
}
