package dev.paios.task.dto;

import java.time.Instant;
import java.time.LocalDate;

import dev.paios.project.Priority;
import dev.paios.project.ProjectStatus;
import dev.paios.task.TaskStatus;

/** overdue and dueToday are worked out from today's date on each request, never stored. */
public record TaskResponse(
        long id,
        long projectId,
        String projectName,
        ProjectStatus projectStatus,
        String title,
        String description,
        Priority priority,
        TaskStatus status,
        LocalDate dueDate,
        boolean overdue,
        boolean dueToday,
        Instant completedAt,
        Instant createdAt,
        Instant updatedAt) {
}
