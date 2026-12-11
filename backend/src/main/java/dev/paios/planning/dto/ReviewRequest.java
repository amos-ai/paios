package dev.paios.planning.dto;

import jakarta.validation.constraints.Size;

/** The whole review of a day. Every part is optional. */
public record ReviewRequest(
        @Size(max = 4000) String accomplishments,
        @Size(max = 4000) String blockers,
        @Size(max = 4000) String lessons,
        @Size(max = 4000) String unfinishedWork,
        @Size(max = 4000) String reflections) {

    public ReviewRequest {
        accomplishments = clean(accomplishments);
        blockers = clean(blockers);
        lessons = clean(lessons);
        unfinishedWork = clean(unfinishedWork);
        reflections = clean(reflections);
    }

    private static String clean(String text) {
        return text == null || text.isBlank() ? null : text.strip();
    }
}
