package dev.paios.briefing.ai;

import java.util.Map;

/**
 * instructions are ours. data holds text the user typed, so it is sent apart from them. schema is
 * the JSON Schema the reply should follow, and schemaName is a short name for it.
 */
public record AiRequest(String instructions, String data, String schemaName, Map<String, Object> schema) {
}
