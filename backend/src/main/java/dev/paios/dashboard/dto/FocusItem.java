package dev.paios.dashboard.dto;

import dev.paios.priority.SlotRule;
import dev.paios.project.Priority;
import dev.paios.project.ProjectCategory;
import dev.paios.task.dto.TaskResponse;

/** A recommendation with the facts behind it. The browser puts them into words. */
public record FocusItem(int slot, SlotRule slotRule, TaskResponse task, Facts facts, boolean inPlan) {

    /** Judged on the date asked about, which may differ from the task's own overdue flags. */
    public record Facts(ProjectCategory area, Priority projectPriority, long daysOverdue, boolean dueOnDate) {
    }
}
