package dev.paios.planning.dto;

import java.time.LocalDate;

/** One line of history. */
public record DaySummary(
        LocalDate date,
        int planned,
        int completed,
        int outcomesSet,
        int outcomesAchieved,
        boolean reviewed) {
}
