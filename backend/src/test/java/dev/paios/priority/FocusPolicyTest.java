package dev.paios.priority;

import static dev.paios.priority.SlotRule.FILL;
import static dev.paios.priority.SlotRule.NEXT_IN_AREA;
import static dev.paios.priority.SlotRule.SECONDARY_AREA;
import static dev.paios.priority.SlotRule.TOP_AREA;
import static dev.paios.priority.SlotRule.URGENT_ELSEWHERE;
import static dev.paios.project.ProjectCategory.RESTOS;
import static dev.paios.project.ProjectCategory.SOFTWARE_ENGINEERING;
import static dev.paios.project.ProjectCategory.TRADING;
import static dev.paios.project.ProjectCategory.WEBSITE_BUSINESS;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;

import java.time.LocalDate;
import java.util.List;

import dev.paios.priority.FocusPolicy.Candidate;
import dev.paios.project.Priority;
import dev.paios.project.ProjectCategory;
import dev.paios.project.ProjectStatus;
import dev.paios.task.TaskStatus;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

class FocusPolicyTest {

    private static final LocalDate DATE = LocalDate.of(2026, 1, 15);

    /** An active Software Engineering task with nothing to set it apart. */
    private static Builder task(long id) {
        return new Builder(id);
    }

    private static List<Long> ids(Candidate... tasks) {
        return FocusPolicy.choose(List.of(tasks), DATE).stream().map(pick -> pick.task().id()).toList();
    }

    @Test
    void nothingToChooseFromGivesNothing() {
        assertThat(ids()).isEmpty();
    }

    @Test
    void neverRecommendsBlockedDoneOrTradingTasks() {
        assertThat(ids(task(1).status(TaskStatus.BLOCKED).build(), task(2).status(TaskStatus.DONE).build(),
                task(3).area(TRADING).due(DATE).build())).isEmpty();
    }

    @ParameterizedTest
    @EnumSource(value = ProjectStatus.class, names = "ACTIVE", mode = EnumSource.Mode.EXCLUDE)
    void onlyRecommendsFromActiveProjects(ProjectStatus status) {
        assertThat(ids(task(1).project(status).build())).isEmpty();
    }

    @Test
    void theHighestAreaWinsTheFirstSlotEvenOverAnOverdueTask() {
        var picks = FocusPolicy.choose(List.of(
                task(1).area(RESTOS).due(DATE.minusDays(30)).priority(Priority.HIGH).build(),
                task(2).priority(Priority.LOW).build()), DATE);

        assertThat(picks).extracting(p -> p.task().id(), FocusPolicy.Pick::rule)
                .containsExactly(tuple(2L, TOP_AREA), tuple(1L, URGENT_ELSEWHERE));
    }

    @Test
    void theSecondAndThirdSlotsFollowTheRules() {
        var picks = FocusPolicy.choose(List.of(
                task(1).build(), task(2).build(), task(3).area(WEBSITE_BUSINESS).build(),
                task(4).area(RESTOS).build()), DATE);

        assertThat(picks).extracting(p -> p.task().id(), FocusPolicy.Pick::rule)
                .containsExactly(tuple(1L, TOP_AREA), tuple(2L, NEXT_IN_AREA), tuple(3L, SECONDARY_AREA));
    }

    @Test
    void theUrgentSlotGoesToTheHigherOfTheLowerAreas() {
        assertThat(ids(task(1).build(), task(2).area(RESTOS).due(DATE).build(),
                task(3).area(WEBSITE_BUSINESS).due(DATE).build())).startsWith(1L, 3L);
    }

    @Test
    void slotsThatNoRuleFillsTakeTheNextByAreaRank() {
        var picks = FocusPolicy.choose(List.of(
                task(1).area(RESTOS).build(), task(2).area(RESTOS).priority(Priority.LOW).build(),
                task(3).build()), DATE);

        assertThat(picks).extracting(p -> p.task().id(), FocusPolicy.Pick::rule)
                .containsExactly(tuple(3L, TOP_AREA), tuple(1L, FILL), tuple(2L, FILL));
    }

    @Test
    void withoutSoftwareWorkTheNextAreaLeads() {
        assertThat(ids(task(1).area(RESTOS).build(), task(2).area(WEBSITE_BUSINESS).build())).containsExactly(2L, 1L);
    }

    @Test
    void urgentComesBeforeProjectPriority() {
        assertThat(ids(task(1).projectPriority(Priority.HIGH).build(),
                task(2).projectPriority(Priority.LOW).due(DATE).build())).containsExactly(2L, 1L);
    }

    @Test
    void urgencyIsJudgedOnTheChosenDate() {
        var dueTomorrow = task(2).projectPriority(Priority.LOW).due(DATE.plusDays(1)).build();
        var other = task(1).projectPriority(Priority.HIGH).build();

        assertThat(ids(other, dueTomorrow)).containsExactly(1L, 2L);
        assertThat(FocusPolicy.choose(List.of(other, dueTomorrow), DATE.plusDays(1)))
                .extracting(p -> p.task().id()).containsExactly(2L, 1L);
    }

    @Test
    void projectPriorityComesBeforeTaskPriority() {
        assertThat(ids(task(1).projectPriority(Priority.LOW).priority(Priority.HIGH).build(),
                task(2).projectPriority(Priority.HIGH).priority(Priority.LOW).build())).containsExactly(2L, 1L);
    }

    @Test
    void taskPriorityComesBeforeWorkInProgress() {
        assertThat(ids(task(1).priority(Priority.LOW).status(TaskStatus.IN_PROGRESS).build(),
                task(2).priority(Priority.HIGH).build())).containsExactly(2L, 1L);
    }

    @Test
    void workInProgressComesBeforeAnEarlierDueDate() {
        assertThat(ids(task(1).due(DATE.plusDays(2)).build(), task(2).status(TaskStatus.IN_PROGRESS).build()))
                .containsExactly(2L, 1L);
    }

    @Test
    void thenTheEarlierDueDateAndNoDateLastThenTheId() {
        assertThat(ids(task(4).build(), task(3).build(), task(2).due(DATE.plusDays(9)).build(),
                task(1).due(DATE.plusDays(5)).build())).containsExactly(1L, 2L, 3L);
        assertThat(ids(task(2).build(), task(1).build())).containsExactly(1L, 2L);
    }

    private static final class Builder {
        private final long id;
        private ProjectCategory area = SOFTWARE_ENGINEERING;
        private ProjectStatus projectStatus = ProjectStatus.ACTIVE;
        private Priority projectPriority = Priority.MEDIUM;
        private Priority priority = Priority.MEDIUM;
        private TaskStatus status = TaskStatus.TODO;
        private LocalDate due;

        private Builder(long id) {
            this.id = id;
        }

        Builder area(ProjectCategory value) {
            area = value;
            return this;
        }

        Builder project(ProjectStatus value) {
            projectStatus = value;
            return this;
        }

        Builder projectPriority(Priority value) {
            projectPriority = value;
            return this;
        }

        Builder priority(Priority value) {
            priority = value;
            return this;
        }

        Builder status(TaskStatus value) {
            status = value;
            return this;
        }

        Builder due(LocalDate value) {
            due = value;
            return this;
        }

        Candidate build() {
            return new Candidate(id, area, projectStatus, projectPriority, priority, status, due);
        }
    }
}
