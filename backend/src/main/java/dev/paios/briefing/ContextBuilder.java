package dev.paios.briefing;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

import dev.paios.dashboard.dto.DashboardResponse;
import dev.paios.dashboard.dto.FocusItem;
import dev.paios.priority.SlotRule;
import dev.paios.project.ProjectCategory;
import dev.paios.task.dto.TaskResponse;

/** Picks what the AI may see out of the dashboard, field by field, so that a new field is never sent by accident. */
final class ContextBuilder {

    /** Of each kind besides the focus tasks. Enough to judge the day, and it keeps the request small. */
    static final int MAX_OTHERS = 10;

    private ContextBuilder() {
    }

    static BriefingContext build(DashboardResponse dashboard) {
        LocalDate today = dashboard.today();
        Set<Long> chosen = dashboard.focus().stream().map(item -> item.task().id()).collect(Collectors.toSet());
        var plan = dashboard.plan();
        return new BriefingContext(today,
                dashboard.focus().stream().map(ContextBuilder::focus).toList(),
                others(dashboard.attention().urgent(), chosen, today),
                others(dashboard.attention().blocked(), chosen, today),
                new BriefingContext.Plan(plan.planned(), plan.completed(), plan.outcomesSet(),
                        plan.outcomesAchieved()),
                dashboard.areas().stream()
                        .filter(area -> area.category() != ProjectCategory.TRADING)
                        .map(area -> new BriefingContext.Area(name(area.category()), area.open(), area.urgent()))
                        .toList());
    }

    private static BriefingContext.Focus focus(FocusItem item) {
        TaskResponse task = item.task();
        return new BriefingContext.Focus(task.id(), task.title(), task.projectName(), name(item.facts().area()),
                words(item.facts().projectPriority()), words(task.priority()), words(task.status()), task.dueDate(),
                item.facts().daysOverdue(), item.facts().dueOnDate(), item.inPlan(), why(item.slotRule()));
    }

    private static List<BriefingContext.Other> others(List<TaskResponse> tasks, Set<Long> chosen, LocalDate today) {
        return tasks.stream()
                .filter(task -> !chosen.contains(task.id()))
                .limit(MAX_OTHERS)
                .map(task -> new BriefingContext.Other(task.title(), task.projectName(), task.dueDate(),
                        task.overdue() ? ChronoUnit.DAYS.between(task.dueDate(), today) : 0))
                .toList();
    }

    private static String name(ProjectCategory area) {
        return switch (area) {
            case SOFTWARE_ENGINEERING -> "Software Engineering";
            case WEBSITE_BUSINESS -> "Website Business";
            case RESTOS -> "RestOS";
            case TRADING -> throw new IllegalArgumentException("Trading is never sent to the AI");
        };
    }

    private static String why(SlotRule rule) {
        return switch (rule) {
            case TOP_AREA -> "It is the best task of the most important area that has open work.";
            case URGENT_ELSEWHERE -> "It is overdue or due today, so it comes before more work in the first area.";
            case NEXT_IN_AREA -> "It is the next best task of the same area as the first task.";
            case SECONDARY_AREA -> "One place is kept for the Website Business, so that it keeps moving.";
            case FILL -> "It is the best of the remaining tasks.";
        };
    }

    private static String words(Enum<?> value) {
        return value.name().toLowerCase(Locale.ROOT).replace('_', ' ');
    }
}
