package dev.paios.briefing;

import java.util.List;

/** What the AI writes. Stored as it is, so add fields rather than renaming them. */
record BriefingContent(String summary, List<Focus> focus, List<String> risks, List<String> concerns) {

    record Focus(long taskId, String reason, String nextAction) {
    }
}
