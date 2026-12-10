package dev.paios.common;

import java.time.Clock;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** "Today" depends on the user's timezone. Inject this Clock so tests can fix the date. */
@Configuration
class ClockConfig {

    @Bean
    Clock clock(PaiosProperties properties) {
        return Clock.system(properties.timezone());
    }
}
