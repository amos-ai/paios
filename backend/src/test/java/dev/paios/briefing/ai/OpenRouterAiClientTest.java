package dev.paios.briefing.ai;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowableOfType;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

import com.sun.net.httpserver.HttpServer;

import dev.paios.briefing.ai.AiException.Kind;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.test.web.client.ResponseCreator;
import org.springframework.web.client.RestClient;

/** The adapter against OpenRouter's documented replies. Nothing here leaves the machine. */
class OpenRouterAiClientTest {

    private static final String KEY = "test-key";
    private static final AiRequest REQUEST =
            new AiRequest("Explain.", "{\"tasks\":[]}", "briefing", Map.of("type", "object"));

    private final RestClient.Builder builder = RestClient.builder();
    private final MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
    private final OpenRouterAiClient client =
            new OpenRouterAiClient(properties("https://ai.test/v1", KEY, Duration.ofSeconds(5)), builder);

    @Test
    void sendsTheInstructionsApartFromTheDataAndAsksForTheSchema() {
        server.expect(requestTo("https://ai.test/v1/chat/completions"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("Authorization", "Bearer " + KEY))
                .andExpect(content().json("""
                        {"model":"some/model:free",
                         "messages":[{"role":"system","content":"Explain."},
                                     {"role":"user","content":"{\\"tasks\\":[]}"}],
                         "max_tokens":4000,
                         "reasoning":{"effort":"low","exclude":true},
                         "response_format":{"type":"json_schema","json_schema":
                            {"name":"briefing","strict":true,"schema":{"type":"object"}}},
                         "provider":{"require_parameters":true}}
                        """))
                .andRespond(json("""
                        {"model":"some/model-v2","choices":[{"finish_reason":"stop","message":{"content":"{}"}}],
                         "usage":{"prompt_tokens":12,"completion_tokens":34}}"""));

        assertThat(client.generate(REQUEST)).isEqualTo(new AiReply("{}", "openrouter", "some/model-v2", 12, 34));
        server.verify();
    }

    @Test
    void worksWithoutTokenCountsOrAModelName() {
        reply("{\"choices\":[{\"finish_reason\":\"stop\",\"message\":{\"content\":\"{}\"}}]}");

        assertThat(client.generate(REQUEST))
                .isEqualTo(new AiReply("{}", "openrouter", "some/model:free", null, null));
    }

    @ParameterizedTest
    @CsvSource({ "400, REJECTED", "401, REJECTED", "402, REJECTED", "403, REJECTED", "404, REJECTED",
            "408, TIMEOUT", "429, RATE_LIMITED", "500, UNAVAILABLE", "502, UNAVAILABLE", "503, UNAVAILABLE" })
    void sortsErrorsByStatusWithoutRepeatingTheProvidersWords(int status, Kind kind) {
        server.expect(requestTo("https://ai.test/v1/chat/completions"))
                .andRespond(withStatus(HttpStatus.valueOf(status)).contentType(MediaType.APPLICATION_JSON)
                        .header("Retry-After", "7")
                        .body("{\"error\":{\"code\":%d,\"message\":\"internal detail\"}}".formatted(status)));

        AiException failure = failure(client);

        assertThat(failure.kind()).isEqualTo(kind);
        assertThat(failure.retryAfter()).isEqualTo(Duration.ofSeconds(7));
        assertThat(failure).hasMessageNotContaining("internal detail");
    }

    @Test
    void copesWithAnErrorPageThatIsNotJson() {
        server.expect(requestTo("https://ai.test/v1/chat/completions"))
                .andRespond(withStatus(HttpStatus.BAD_GATEWAY).contentType(MediaType.TEXT_HTML).body("<h1>502</h1>"));

        assertThat(failure(client).kind()).isEqualTo(Kind.UNAVAILABLE);
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', quoteCharacter = '`', value = {
            "{\"error\":{\"code\":429,\"message\":\"x\"}}                                             | RATE_LIMITED",
            "{\"choices\":[{\"error\":{\"code\":502,\"message\":\"x\"}}]}                             | UNAVAILABLE",
            "{\"error\":{\"message\":\"x\"}}                                                          | UNAVAILABLE",
            "{\"choices\":[{\"finish_reason\":\"error\",\"message\":{\"content\":\"{\"}}]}            | UNAVAILABLE",
            "{\"choices\":[{\"finish_reason\":\"length\",\"message\":{\"content\":null}}]}            | INCOMPLETE",
            "{\"choices\":[{\"finish_reason\":\"content_filter\",\"message\":{\"content\":\"\"}}]}    | REFUSED",
            "{\"choices\":[{\"finish_reason\":\"stop\",\"message\":{\"refusal\":\"No\"}}]}            | REFUSED",
            "{\"choices\":[{\"finish_reason\":\"stop\",\"message\":{\"content\":null}}]}              | INVALID",
            "{\"choices\":[]}                                                                         | INVALID",
            "not json                                                                                 | INVALID" })
    void findsProblemsInsideASuccessfulReply(String body, Kind kind) {
        reply(body);

        assertThat(failure(client).kind()).isEqualTo(kind);
    }

    @ParameterizedTest
    @ValueSource(strings = { "", "  " })
    void sendsNothingWithoutAKey(String key) {
        var keyless = new OpenRouterAiClient(properties("https://ai.test/v1", key, Duration.ofSeconds(5)), builder);

        assertThat(keyless.configured()).isFalse();
        assertThat(failure(keyless).kind()).isEqualTo(Kind.NOT_CONFIGURED);
        server.verify();
    }

    @Test
    void neverPrintsTheKey() {
        assertThat(properties("https://ai.test/v1", KEY, Duration.ofSeconds(5)).toString())
                .contains("key set").doesNotContain(KEY);
    }

    /** One server says nothing at all. The other starts its answer and then only keeps the line open. */
    @ParameterizedTest
    @ValueSource(booleans = { false, true })
    void givesUpOnASlowAnswer(boolean startsAnswering) throws IOException {
        var done = new CountDownLatch(1);
        HttpServer slow = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        slow.createContext("/", exchange -> {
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
        slow.start();
        try {
            var real = new OpenRouterAiClient(properties("http://127.0.0.1:" + slow.getAddress().getPort(), KEY,
                    Duration.ofMillis(500)));
            long start = System.nanoTime();

            assertThat(failure(real).kind()).isEqualTo(Kind.TIMEOUT);
            assertThat(Duration.ofNanos(System.nanoTime() - start)).isLessThan(Duration.ofSeconds(5));
        } finally {
            done.countDown();
            slow.stop(0);
        }
    }

    @Test
    void reportsAProviderThatCannotBeReached() throws IOException {
        int unused;
        try (var socket = new ServerSocket(0, 1, InetAddress.getLoopbackAddress())) {
            unused = socket.getLocalPort();
        }
        var real = new OpenRouterAiClient(properties("http://127.0.0.1:" + unused, KEY, Duration.ofSeconds(5)));

        assertThat(failure(real).kind()).isEqualTo(Kind.UNAVAILABLE);
    }

    private void reply(String body) {
        server.expect(requestTo("https://ai.test/v1/chat/completions")).andRespond(json(body));
    }

    private static ResponseCreator json(String body) {
        return withSuccess(body, MediaType.APPLICATION_JSON);
    }

    private static AiException failure(AiClient client) {
        return catchThrowableOfType(AiException.class, () -> client.generate(REQUEST));
    }

    private static AiProperties properties(String url, String key, Duration timeout) {
        return new AiProperties("openrouter", url, "some/model:free", key, timeout, 4000, "low");
    }
}
