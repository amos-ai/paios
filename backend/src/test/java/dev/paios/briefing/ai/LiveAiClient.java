package dev.paios.briefing.ai;

import java.io.IOException;
import java.io.Reader;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Properties;

/** The real client with the real key, for OpenRouterLiveCheck only. */
public final class LiveAiClient {

    private LiveAiClient() {
    }

    public static AiClient openRouter() throws IOException {
        return new OpenRouterAiClient(new AiProperties("openrouter", "https://openrouter.ai/api/v1",
                "nvidia/nemotron-3.5-super-vl:free", key(), Duration.ofSeconds(90), 4000, "none"));
    }

    /** Reads only this one setting, the way the app does: the environment first, then ../.env. */
    private static String key() throws IOException {
        String fromEnvironment = System.getenv("OPENROUTER_API_KEY");
        if (fromEnvironment != null) {
            return fromEnvironment;
        }
        var settings = new Properties();
        try (Reader reader = Files.newBufferedReader(Path.of("../.env"))) {
            settings.load(reader);
        }
        return settings.getProperty("OPENROUTER_API_KEY", "");
    }
}
