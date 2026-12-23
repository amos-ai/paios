package dev.paios.briefing.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** The words are the AI's. The tasks, their order and their titles are ours, as they were at that moment. */
public record BriefingResponse(
        long id,
        LocalDate date,
        Instant createdAt,
        String model,
        String summary,
        List<Focus> focus,
        List<String> risks,
        List<String> concerns) {

    public record Focus(long taskId, String title, String reason, String nextAction) {
    }
}
