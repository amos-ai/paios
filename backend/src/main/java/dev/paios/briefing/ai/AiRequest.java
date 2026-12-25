package dev.paios.briefing.ai;

import java.util.Map;

/**
 * instructions are ours. data holds text the user typed, so it is sent apart from them. schema is
 * the JSON Schema the reply should follow.
 */
public record AiRequest(String instructions, String data, Map<String, Object> schema) {
}
