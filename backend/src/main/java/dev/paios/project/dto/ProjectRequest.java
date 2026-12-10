package dev.paios.project.dto;

import dev.paios.project.Priority;
import dev.paios.project.ProjectCategory;
import dev.paios.project.ProjectStatus;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Body of create and update. Text is trimmed before it is validated. */
public record ProjectRequest(
        @NotBlank @Size(max = 120) String name,
        @NotNull ProjectCategory category,
        @NotNull Priority priority,
        @NotNull ProjectStatus status,
        @Size(max = 2000) String objective) {

    public ProjectRequest {
        name = name == null ? null : name.strip();
        objective = objective == null || objective.isBlank() ? null : objective.strip();
    }
}
