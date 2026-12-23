package dev.paios.briefing;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import dev.paios.dashboard.dto.DashboardResponse;
import dev.paios.dashboard.dto.FocusItem;
import dev.paios.priority.SlotRule;
import dev.paios.project.Priority;
import dev.paios.project.ProjectCategory;
import dev.paios.project.ProjectStatus;
import dev.paios.task.TaskStatus;
import dev.paios.task.dto.TaskResponse;

/** A made-up day: three focus tasks (41, 7, 23), one more that is late, one blocked and one Trading task. */
final class Samples {

    static final LocalDate TODAY = LocalDate.of(2026, 1, 15);
    static final Instant NOW = Instant.parse("2026-01-15T08:00:00Z");
    static final List<Long> CHOSEN = List.of(41L, 7L, 23L);

    /** Must never be sent. */
    static final String PRIVATE = "PRIVATE";

    private Samples() {
    }

    static DashboardResponse dashboard(String thirdTitle) {
        TaskResponse apply = task(41, "Send application to Acme Example Ltd", "Job search", TaskStatus.IN_PROGRESS,
                TODAY.minusDays(1));
        TaskResponse interview = task(7, "Interview two restaurant owners", "RestOS discovery", TaskStatus.TODO, TODAY);
        TaskResponse demo = task(23, thirdTitle, "Demo websites", TaskStatus.TODO, null);
        TaskResponse invoice = task(30, "Update the price list", "Demo websites", TaskStatus.TODO, TODAY.minusDays(3));
        TaskResponse portfolio = task(31, "Publish portfolio", "Job search", TaskStatus.BLOCKED, null);
        TaskResponse trade = task(50, PRIVATE + " trade", PRIVATE + " trading", TaskStatus.TODO, TODAY);
        return new DashboardResponse(TODAY,
                List.of(focus(1, SlotRule.TOP_AREA, apply, ProjectCategory.SOFTWARE_ENGINEERING, 1, true),
                        focus(2, SlotRule.URGENT_ELSEWHERE, interview, ProjectCategory.RESTOS, 0, false),
                        focus(3, SlotRule.SECONDARY_AREA, demo, ProjectCategory.WEBSITE_BUSINESS, 0, false)),
                new DashboardResponse.PlanSummary(2, 0, 1, 0),
                new DashboardResponse.Attention(List.of(invoice, apply, interview), List.of(portfolio), List.of(trade)),
                List.of(new DashboardResponse.AreaCount(ProjectCategory.SOFTWARE_ENGINEERING, 2, 1),
                        new DashboardResponse.AreaCount(ProjectCategory.WEBSITE_BUSINESS, 2, 1),
                        new DashboardResponse.AreaCount(ProjectCategory.RESTOS, 1, 1),
                        new DashboardResponse.AreaCount(ProjectCategory.TRADING, 987, 654)),
                new DashboardResponse.NotConsidered(0));
    }

    static DashboardResponse dashboard() {
        return dashboard("Draft the bakery demo page");
    }

    static String answer(Long... ids) {
        String focus = String.join(",", List.of(ids).stream()
                .map(id -> "{\"taskId\":%d,\"reason\":\"Reason %d\",\"nextAction\":\"Step %d\"}".formatted(id, id, id))
                .toList());
        return "{\"summary\":\"A full day.\",\"focus\":[%s],\"risks\":[\"One is late.\"],\"concerns\":[]}"
                .formatted(focus);
    }

    private static FocusItem focus(int slot, SlotRule rule, TaskResponse task, ProjectCategory area, long overdue,
            boolean inPlan) {
        return new FocusItem(slot, rule, task,
                new FocusItem.Facts(area, Priority.HIGH, overdue, TODAY.equals(task.dueDate())), inPlan);
    }

    private static TaskResponse task(long id, String title, String project, TaskStatus status, LocalDate due) {
        return new TaskResponse(id, 1, project, ProjectStatus.ACTIVE, title, PRIVATE + " description", Priority.MEDIUM,
                status, due, due != null && due.isBefore(TODAY), TODAY.equals(due), null, NOW, NOW);
    }
}
