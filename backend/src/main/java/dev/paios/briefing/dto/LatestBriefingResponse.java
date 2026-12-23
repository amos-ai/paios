package dev.paios.briefing.dto;

import java.time.LocalDate;

/** briefing is null if there has never been one, and may be from an earlier day. configured means there is a key. */
public record LatestBriefingResponse(LocalDate today, boolean configured, int remainingToday,
        BriefingResponse briefing) {
}
