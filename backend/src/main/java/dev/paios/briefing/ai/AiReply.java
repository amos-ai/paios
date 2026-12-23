package dev.paios.briefing.ai;

/** model is the one that answered. The token counts are null if the provider does not give them. */
public record AiReply(String text, String provider, String model, Integer inputTokens, Integer outputTokens) {
}
