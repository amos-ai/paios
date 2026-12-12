package dev.paios.dashboard.dto;

import java.time.LocalDate;
import java.util.List;

import dev.paios.project.ProjectCategory;
import dev.paios.task.dto.TaskResponse;

public record DashboardResponse(
        LocalDate today,
        List<FocusItem> focus,
        PlanSummary plan,
        Attention attention,
        List<AreaCount> areas,
        NotConsidered notConsidered) {

    /** Today's plan in numbers. */
    public record PlanSummary(int planned, int completed, int outcomesSet, int outcomesAchieved) {
    }

    /**
     * What should not go unnoticed. urgent is overdue or due today and not blocked. Trading tasks
     * are only listed under trading.
     */
    public record Attention(List<TaskResponse> urgent, List<TaskResponse> blocked, List<TaskResponse> trading) {
    }

    public record AreaCount(ProjectCategory category, int open, int urgent) {
    }

    /** Open tasks never recommended because their project is not active. */
    public record NotConsidered(int inactiveProjectTasks) {
    }
}
