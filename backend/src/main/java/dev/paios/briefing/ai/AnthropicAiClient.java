package dev.paios.briefing.ai;

import java.time.Duration;
import java.util.Map;

import com.anthropic.client.AnthropicClient;
import com.anthropic.client.okhttp.AnthropicOkHttpClient;
import com.anthropic.core.JsonValue;
import com.anthropic.core.Timeout;
import com.anthropic.errors.AnthropicException;
import com.anthropic.errors.AnthropicIoException;
import com.anthropic.errors.AnthropicServiceException;
import com.anthropic.models.messages.JsonOutputFormat;
import com.anthropic.models.messages.Message;
import com.anthropic.models.messages.MessageCreateParams;
import com.anthropic.models.messages.OutputConfig;
import com.anthropic.models.messages.StopReason;

import dev.paios.briefing.ai.AiException.Kind;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/** The only class that knows Anthropic. See https://platform.claude.com/docs/en/api/messages */
@Component
@ConditionalOnProperty(name = "paios.ai.provider", havingValue = "anthropic")
class AnthropicAiClient implements AiClient {

    private static final Logger log = LoggerFactory.getLogger(AnthropicAiClient.class);
    private static final Duration CONNECT_TIMEOUT = Duration.ofSeconds(10);

    private final AiProperties properties;
    /** Null without a key. */
    private final AnthropicClient client;

    AnthropicAiClient(AiProperties properties) {
        this.properties = properties;
        this.client = properties.hasKey() ? connect(properties) : null;
    }

    @Override
    public boolean configured() {
        return client != null;
    }

    @Override
    public AiReply generate(AiRequest request) {
        if (!configured()) {
            throw new AiException(Kind.NOT_CONFIGURED, "The AI is not set up: there is no API key");
        }
        long start = System.nanoTime();
        try {
            return read(client.messages().create(message(request)));
        } catch (AnthropicServiceException e) {
            throw failure(e);
        } catch (AnthropicIoException e) {
            throw connectionFailure(e, Duration.ofNanos(System.nanoTime() - start));
        } catch (AnthropicException e) {
            // Without the cause: its message may quote the answer.
            throw new AiException(Kind.INVALID, "The AI's answer could not be read");
        }
    }

    private MessageCreateParams message(AiRequest request) {
        var schema = JsonOutputFormat.Schema.builder();
        for (Map.Entry<String, Object> entry : request.schema().entrySet()) {
            schema.putAdditionalProperty(entry.getKey(), JsonValue.from(entry.getValue()));
        }
        return MessageCreateParams.builder()
                .model(properties.model())
                .maxTokens(properties.maxTokens())
                .system(request.instructions())
                .addUserMessage(request.data())
                .outputConfig(OutputConfig.builder()
                        .effort(OutputConfig.Effort.of(properties.effort()))
                        .format(JsonOutputFormat.builder().schema(schema.build()).build())
                        .build())
                .build();
    }

    private static AiReply read(Message message) {
        StopReason stop = message.stopReason().orElse(null);
        if (StopReason.REFUSAL.equals(stop)) {
            throw new AiException(Kind.REFUSED, "The AI declined to answer");
        }
        if (StopReason.MAX_TOKENS.equals(stop) || StopReason.MODEL_CONTEXT_WINDOW_EXCEEDED.equals(stop)) {
            throw new AiException(Kind.INCOMPLETE, "The AI's answer was cut off");
        }
        if (!StopReason.END_TURN.equals(stop)) {
            // Such as schema_enforcement_failed: there is text, but not in the agreed format.
            throw new AiException(Kind.INVALID, "The AI did not finish its answer properly");
        }
        // The other blocks are the model's thinking.
        String text = message.content().stream()
                .flatMap(block -> block.text().stream())
                .map(block -> block.text())
                .reduce((earlier, last) -> last)
                .orElse("");
        if (text.isBlank()) {
            throw new AiException(Kind.INVALID, "The AI gave an empty answer");
        }
        return new AiReply(text, "anthropic", message.model().asString(),
                Math.toIntExact(message.usage().inputTokens()), Math.toIntExact(message.usage().outputTokens()));
    }

    private static AiException failure(AnthropicServiceException e) {
        // The provider's words are for the log only.
        log.warn("Anthropic failed with {}: {} (request {})", e.statusCode(), e.apiMessage().orElse("no message"),
                e.requestId().orElse("unknown"));
        Kind kind = switch (e.statusCode()) {
            case 408 -> Kind.TIMEOUT;
            case 429 -> Kind.RATE_LIMITED;
            default -> e.statusCode() >= 400 && e.statusCode() < 500 ? Kind.REJECTED : Kind.UNAVAILABLE;
        };
        String message = switch (kind) {
            case TIMEOUT -> "The AI took too long to answer";
            case RATE_LIMITED -> "The AI provider's request limit is reached. Try again later";
            case REJECTED -> "The AI provider refused the request (%d). Check the API key, credit and model"
                    .formatted(e.statusCode());
            default -> "The AI provider is not available right now";
        };
        return new AiException(kind, message, retryAfter(e), null);
    }

    /** Only the form in seconds. The other form, a date, is not worth handling here. */
    private static Duration retryAfter(AnthropicServiceException e) {
        return e.headers().values("Retry-After").stream()
                .filter(value -> value.matches("\\d{1,6}"))
                .map(value -> Duration.ofSeconds(Long.parseLong(value)))
                .findFirst().orElse(null);
    }

    /** The package reports a timeout and a lost connection in the same way, so the time spent decides. */
    private AiException connectionFailure(AnthropicIoException e, Duration spent) {
        if (spent.compareTo(properties.timeout()) >= 0) {
            return new AiException(Kind.TIMEOUT, "The AI took too long to answer", null, e);
        }
        return new AiException(Kind.UNAVAILABLE, "Could not reach the AI provider", null, e);
    }

    /** Everything comes from our own settings: without fromEnv(), nothing else on this computer is used. */
    private static AnthropicClient connect(AiProperties properties) {
        Duration limit = properties.timeout();
        return AnthropicOkHttpClient.builder()
                .apiKey(properties.apiKey().strip())
                .baseUrl(properties.baseUrl())
                .timeout(Timeout.builder()
                        .connect(limit.compareTo(CONNECT_TIMEOUT) < 0 ? limit : CONNECT_TIMEOUT)
                        .read(limit).write(limit).request(limit).build())
                // BriefingService decides what is worth a second try.
                .maxRetries(0)
                .build();
    }
}
