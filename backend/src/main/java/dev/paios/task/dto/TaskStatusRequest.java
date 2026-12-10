package dev.paios.task.dto;

import dev.paios.task.TaskStatus;

import jakarta.validation.constraints.NotNull;

public record TaskStatusRequest(@NotNull TaskStatus status) {
}
