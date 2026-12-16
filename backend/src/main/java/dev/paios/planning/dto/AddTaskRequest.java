package dev.paios.planning.dto;

import jakarta.validation.constraints.NotNull;

public record AddTaskRequest(@NotNull Long taskId) {
}
