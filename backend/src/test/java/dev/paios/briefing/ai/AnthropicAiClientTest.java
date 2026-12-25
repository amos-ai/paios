package dev.paios.briefing.ai;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowableOfType;

import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpServer;

import dev.paios.briefing.ai.AiException.Kind;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

import tools.jackson.databind.json.JsonMapper;

/** The adapter and Anthropic's own package against a small local server. Nothing here leaves the machine. */
class AnthropicAiClientTest {

    private static final String KEY = "test-key";
    private static final AiRequest REQUEST = new AiRequest("Explain.", "{\"tasks\":[]}",
            Map.of("type", "object", "properties", Map.of("summary", Map.of("type", "string"))));

    private record Received(String path, String key, String body) {
    }

    private final List<Received> received = new CopyOnWriteArrayList<>();
    private HttpServer server;

    @AfterEach
    void stop() {
        if (server != null) {
            server.stop(0);
        }
    }

    @Test
    void sendsTheInstructionsApartFromTheDataAndAsksForTheSchema() throws IOException {
        AiClient client = replying(200, """
                {"id":"msg_1","type":"message","role":"assistant","model":"claude-test-2","stop_reason":"end_turn",
                 "content":[{"type":"thinking","thinking":"","signature":"x"},{"type":"text","text":"{}"}],
                 "usage":{"input_tokens":12,"output_tokens":34}}""");

        assertThat(client.generate(REQUEST)).isEqualTo(new AiReply("{}", "anthropic", "claude-test-2", 12, 34));

        assertThat(received).hasSize(1);
        assertThat(received.getFirst().path()).isEqualTo("/v1/messages");
        assertThat(received.getFirst().key()).isEqualTo("Bearer " + KEY);
        var json = JsonMapper.builder().build();
        assertThat(json.readTree(received.getFirst().body())).isEqualTo(json.readTree("""
                {"model":"claude-test","max_tokens":4000,"system":"Explain.",
                 "messages":[{"role":"user","content":"{\\"tasks\\":[]}"}],
                 "output_config":{"effort":"low","format":{"type":"json_schema",
                    "schema":{"type":"object","properties":{"summary":{"type":"string"}}}}}}"""));
    }

    @ParameterizedTest
    @CsvSource({ "400, REJECTED", "401, REJECTED", "402, REJECTED", "403, REJECTED", "404, REJECTED",
            "408, TIMEOUT", "429, RATE_LIMITED", "500, UNAVAILABLE", "503, UNAVAILABLE", "529, UNAVAILABLE" })
    void sortsErrorsByStatusWithoutRepeatingTheProvidersWords(int status, Kind kind) throws IOException {
        AiException failure = failure(replying(status,
                "{\"type\":\"error\",\"error\":{\"type\":\"api_error\",\"message\":\"internal detail\"}}"));

        assertThat(failure.kind()).isEqualTo(kind);
        assertThat(failure.retryAfter()).isEqualTo(Duration.ofSeconds(7));
        assertThat(failure).hasMessageNotContaining("internal detail");
        // The package must not try again by itself.
        assertThat(received).hasSize(1);
    }

    @Test
    void copesWithAnErrorPageThatIsNotJson() throws IOException {
        assertThat(failure(replying(502, "<h1>502</h1>")).kind()).isEqualTo(Kind.UNAVAILABLE);
    }

    @ParameterizedTest
    @CsvSource({ "refusal, REFUSED", "max_tokens, INCOMPLETE", "model_context_window_exceeded, INCOMPLETE",
            "schema_enforcement_failed, INVALID", "something_new, INVALID" })
    void usesOnlyAnAnswerThatFinishedNormally(String stopReason, Kind kind) throws IOException {
        assertThat(failure(replying(200, message(stopReason, "[{\"type\":\"text\",\"text\":\"{}\"}]"))).kind())
                .isEqualTo(kind);
    }

    @ParameterizedTest
    @ValueSource(strings = { "[]", "[{\"type\":\"text\",\"text\":\" \"}]" })
    void refusesAnEmptyAnswer(String content) throws IOException {
        assertThat(failure(replying(200, message("end_turn", content))).kind()).isEqualTo(Kind.INVALID);
    }

    @ParameterizedTest
    @ValueSource(strings = { "not json", "{}" })
    void refusesAReplyItCannotRead(String body) throws IOException {
        assertThat(failure(replying(200, body)).kind()).isEqualTo(Kind.INVALID);
    }

    @ParameterizedTest
    @ValueSource(strings = { "", "  " })
    void sendsNothingWithoutAKey(String key) throws IOException {
        replying(200, "{}");
        var keyless = new AnthropicAiClient(properties(address(), key, Duration.ofSeconds(5)));

        assertThat(keyless.configured()).isFalse();
        assertThat(failure(keyless).kind()).isEqualTo(Kind.NOT_CONFIGURED);
        assertThat(received).isEmpty();
    }

    @Test
    void neverPrintsTheKey() {
        assertThat(properties("https://ai.test", KEY, Duration.ofSeconds(5)).toString())
                .contains("key set").doesNotContain(KEY);
    }

    /** One server says nothing at all. The other starts its answer and then only keeps the line open. */
    @ParameterizedTest
    @ValueSource(booleans = { false, true })
    void givesUpOnASlowAnswer(boolean startsAnswering) throws IOException {
        var done = new CountDownLatch(1);
        serve(exchange -> {
            try (exchange) {
                if (startsAnswering) {
                    exchange.sendResponseHeaders(200, 0);
                }
                while (!done.await(50, TimeUnit.MILLISECONDS)) {
                    if (startsAnswering) {
                        exchange.getResponseBody().write(' ');
                        exchange.getResponseBody().flush();
                    }
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        });
        try {
            var impatient = new AnthropicAiClient(properties(address(), KEY, Duration.ofMillis(500)));
            long start = System.nanoTime();

            assertThat(failure(impatient).kind()).isEqualTo(Kind.TIMEOUT);
            assertThat(Duration.ofNanos(System.nanoTime() - start)).isLessThan(Duration.ofSeconds(5));
        } finally {
            done.countDown();
        }
    }

    @Test
    void reportsAProviderThatCannotBeReached() throws IOException {
        int unused;
        try (var socket = new ServerSocket(0, 1, InetAddress.getLoopbackAddress())) {
            unused = socket.getLocalPort();
        }
        var client = new AnthropicAiClient(properties("http://127.0.0.1:" + unused, KEY, Duration.ofSeconds(5)));

        assertThat(failure(client).kind()).isEqualTo(Kind.UNAVAILABLE);
    }

    private static String message(String stopReason, String content) {
        return """
                {"id":"msg_1","type":"message","role":"assistant","model":"claude-test","stop_reason":"%s",
                 "content":%s,"usage":{"input_tokens":1,"output_tokens":1}}""".formatted(stopReason, content);
    }

    private AiClient replying(int status, String body) throws IOException {
        serve(exchange -> {
            try (exchange) {
                received.add(new Received(exchange.getRequestURI().getPath(),
                        exchange.getRequestHeaders().getFirst("Authorization"),
                        new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8)));
                byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
                exchange.getResponseHeaders().add("Content-Type", "application/json");
                exchange.getResponseHeaders().add("Retry-After", "7");
                exchange.sendResponseHeaders(status, bytes.length);
                exchange.getResponseBody().write(bytes);
            }
        });
        return new AnthropicAiClient(properties(address(), KEY, Duration.ofSeconds(5)));
    }

    private void serve(HttpHandler handler) throws IOException {
        server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        server.createContext("/", handler);
        server.start();
    }

    private String address() {
        return "http://127.0.0.1:" + server.getAddress().getPort();
    }

    private static AiException failure(AiClient client) {
        return catchThrowableOfType(AiException.class, () -> client.generate(REQUEST));
    }

    private static AiProperties properties(String url, String key, Duration timeout) {
        return new AiProperties("anthropic", url, "claude-test", key, timeout, 4000, "low");
    }
}
