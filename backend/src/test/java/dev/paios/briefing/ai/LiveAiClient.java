package dev.paios.briefing.ai;

import java.io.IOException;
import java.io.Reader;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Properties;

/** The real client with the real key, for AnthropicLiveCheck only. */
public final class LiveAiClient {

    private LiveAiClient() {
    }

    public static AiClient anthropic() throws IOException {
        return new AnthropicAiClient(new AiProperties("anthropic", "https://api.anthropic.com",
                "claude-opus-5-6", key(), Duration.ofSeconds(90), 16000, "low"));
    }

    /** Reads only this one setting, the way the app does: the environment first, then ../.env. */
    private static String key() throws IOException {
        String fromEnvironment = System.getenv("ANTHROPIC_API_KEY");
        if (fromEnvironment != null) {
            return fromEnvironment;
        }
        var settings = new Properties();
        try (Reader reader = Files.newBufferedReader(Path.of("../.env"))) {
            settings.load(reader);
        }
        return settings.getProperty("ANTHROPIC_API_KEY", "");
    }
}
