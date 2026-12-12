package dev.paios.task.dto;

import java.time.LocalDate;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.OptBoolean;

import dev.paios.common.ReasonableDate;
import dev.paios.project.Priority;
import dev.paios.task.TaskStatus;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Body of create and update. completedAt is not here: the server sets it from the status. */
public record TaskRequest(
        @NotNull Long projectId,
        @NotBlank @Size(max = 200) String title,
        @Size(max = 2000) String description,
        @NotNull Priority priority,
        @NotNull TaskStatus status,
        // Strict, or a bare number would be read as days since 1970.
        @JsonFormat(lenient = OptBoolean.FALSE) @ReasonableDate LocalDate dueDate) {

    public TaskRequest {
        title = title == null ? null : title.strip();
        description = description == null || description.isBlank() ? null : description.strip();
    }
}
