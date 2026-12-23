package dev.paios.briefing.ai;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

/** Guards the test profile: a test that boots the app must have neither the real client nor the real key. */
@SpringBootTest
@ActiveProfiles("test")
class AiConfigurationTests {

    @Autowired
    AiClient client;

    @Autowired
    AiProperties properties;

    @Test
    void testsCannotReachAProvider() {
        assertThat(client).isInstanceOf(FakeAiClient.class);
        assertThat(properties.hasKey()).isFalse();
    }
}
