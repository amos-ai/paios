package dev.paios.planning.dto;

import jakarta.validation.constraints.NotNull;

public record AchievedRequest(@NotNull Boolean achieved) {
}
