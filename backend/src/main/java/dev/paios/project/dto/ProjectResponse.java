package dev.paios.project.dto;

import java.time.Instant;

import dev.paios.project.Priority;
import dev.paios.project.ProjectCategory;
import dev.paios.project.ProjectStatus;

public record ProjectResponse(
        long id,
        String name,
        ProjectCategory category,
        Priority priority,
        ProjectStatus status,
        String objective,
        Instant createdAt,
        Instant updatedAt) {
}
