package dev.paios.briefing.ai;

import java.time.Duration;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/** apiKey may be blank: the app then runs without the AI. timeout covers one whole attempt. */
@Validated
@ConfigurationProperties("paios.ai")
public record AiProperties(
        @NotBlank String provider,
        @NotBlank String baseUrl,
        @NotBlank String model,
        String apiKey,
        @NotNull Duration timeout,
        @Positive int maxTokens,
        @NotBlank String reasoningEffort) {

    public boolean hasKey() {
        return apiKey != null && !apiKey.isBlank();
    }

    /** Leaves the key out, so that it cannot end up in a log. */
    @Override
    public String toString() {
        return "AiProperties[provider=%s, baseUrl=%s, model=%s, key %s]"
                .formatted(provider, baseUrl, model, hasKey() ? "set" : "not set");
    }
}
