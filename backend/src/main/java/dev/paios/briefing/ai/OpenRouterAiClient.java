package dev.paios.briefing.ai;

import java.net.ConnectException;
import java.net.http.HttpClient;
import java.net.http.HttpConnectTimeoutException;
import java.time.Duration;
import java.util.List;
import java.util.Map;

import dev.paios.briefing.ai.AiException.Kind;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** The only class that knows OpenRouter. See https://openrouter.ai/docs/api/reference/overview */
@Component
@ConditionalOnProperty(name = "paios.ai.provider", havingValue = "openrouter")
class OpenRouterAiClient implements AiClient {

    private static final Logger log = LoggerFactory.getLogger(OpenRouterAiClient.class);
    private static final Duration CONNECT_TIMEOUT = Duration.ofSeconds(10);
    private static final JsonMapper JSON = JsonMapper.builder().build();

    private final AiProperties properties;
    private final RestClient http;

    @Autowired
    OpenRouterAiClient(AiProperties properties) {
        this(properties, RestClient.builder().requestFactory(requestFactory(properties.timeout())));
    }

    OpenRouterAiClient(AiProperties properties, RestClient.Builder builder) {
        this.properties = properties;
        this.http = builder.baseUrl(properties.baseUrl()).build();
    }

    @Override
    public boolean configured() {
        return properties.hasKey();
    }

    @Override
    public AiReply generate(AiRequest request) {
        if (!configured()) {
            throw new AiException(Kind.NOT_CONFIGURED, "The AI is not set up: there is no API key");
        }
        long start = System.nanoTime();
        try {
            return http.post().uri("/chat/completions")
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.APPLICATION_JSON)
                    .headers(headers -> headers.setBearerAuth(properties.apiKey().strip()))
                    .body(body(request))
                    .exchange((sent, response) -> read(response.getStatusCode().value(), response.getHeaders(),
                            response.getBody().readAllBytes()));
        } catch (ResourceAccessException e) {
            throw connectionFailure(e, Duration.ofNanos(System.nanoTime() - start));
        }
    }

    private Map<String, Object> body(AiRequest request) {
        return Map.of(
                "model", properties.model(),
                "messages", List.of(
                        Map.of("role", "system", "content", request.instructions()),
                        Map.of("role", "user", "content", request.data())),
                "max_tokens", properties.maxTokens(),
                "reasoning", Map.of("effort", properties.reasoningEffort(), "exclude", true),
                "response_format", Map.of("type", "json_schema", "json_schema", Map.of(
                        "name", request.schemaName(), "strict", true, "schema", request.schema())),
                // Without this, a provider that cannot follow the schema may simply ignore it.
                "provider", Map.of("require_parameters", true));
    }

    private AiReply read(int status, HttpHeaders headers, byte[] body) {
        JsonNode json = parse(body);
        if (status != 200) {
            throw failure(status, json.path("error"), headers);
        }
        // OpenRouter also reports errors inside a 200, once the model has started.
        JsonNode choice = json.path("choices").path(0);
        for (JsonNode error : List.of(json.path("error"), choice.path("error"))) {
            if (error.isObject()) {
                throw failure(error.path("code").asInt(502), error, headers);
            }
        }
        String finish = choice.path("finish_reason").asString("");
        JsonNode message = choice.path("message");
        if (finish.equals("length")) {
            throw new AiException(Kind.INCOMPLETE, "The AI's answer was cut off");
        }
        if (finish.equals("content_filter") || !message.path("refusal").asString("").isBlank()) {
            throw new AiException(Kind.REFUSED, "The AI declined to answer");
        }
        if (finish.equals("error")) {
            throw failure(502, choice, headers);
        }
        String text = message.path("content").asString("");
        if (text.isBlank()) {
            throw new AiException(Kind.INVALID, "The AI gave an empty answer");
        }
        JsonNode usage = json.path("usage");
        return new AiReply(text, "openrouter", json.path("model").asString(properties.model()),
                count(usage.path("prompt_tokens")), count(usage.path("completion_tokens")));
    }

    /** Anything that is not JSON, such as a proxy's error page, reads as an empty object. */
    private static JsonNode parse(byte[] body) {
        try {
            JsonNode json = JSON.readTree(body);
            return json.isObject() ? json : JSON.createObjectNode();
        } catch (JacksonException e) {
            return JSON.createObjectNode();
        }
    }

    private static Integer count(JsonNode node) {
        return node.isInt() ? node.asInt() : null;
    }

    private static AiException failure(int status, JsonNode error, HttpHeaders headers) {
        // The provider's words are for the log only.
        log.warn("OpenRouter failed with {}: {}", status, error.path("message").asString("no message"));
        Kind kind = switch (status) {
            case 408 -> Kind.TIMEOUT;
            case 429 -> Kind.RATE_LIMITED;
            default -> status >= 400 && status < 500 ? Kind.REJECTED : Kind.UNAVAILABLE;
        };
        String message = switch (kind) {
            case TIMEOUT -> "The AI took too long to answer";
            case RATE_LIMITED -> "The AI provider's request limit is reached. Try again later";
            case REJECTED -> "The AI provider refused the request (%d). Check the API key, credit and model"
                    .formatted(status);
            default -> "The AI provider is not available right now";
        };
        return new AiException(kind, message, retryAfter(headers), null);
    }

    /** Only the form in seconds. The other form, a date, is not worth handling here. */
    private static Duration retryAfter(HttpHeaders headers) {
        String value = headers.getFirst(HttpHeaders.RETRY_AFTER);
        return value != null && value.matches("\\d{1,6}") ? Duration.ofSeconds(Long.parseLong(value)) : null;
    }

    /**
     * A timeout while the answer is arriving surfaces as a plain closed stream, so the time spent
     * decides, not only the type of the exception.
     */
    private AiException connectionFailure(ResourceAccessException e, Duration spent) {
        boolean neverConnected = e.getCause() instanceof ConnectException
                || e.getCause() instanceof HttpConnectTimeoutException;
        if (!neverConnected && spent.compareTo(properties.timeout()) >= 0) {
            return new AiException(Kind.TIMEOUT, "The AI took too long to answer", null, e);
        }
        return new AiException(Kind.UNAVAILABLE, "Could not reach the AI provider", null, e);
    }

    private static JdkClientHttpRequestFactory requestFactory(Duration timeout) {
        // The JDK client does not follow redirects by default, so the key goes nowhere else.
        var factory = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(CONNECT_TIMEOUT).build());
        factory.setReadTimeout(timeout);
        return factory;
    }
}
