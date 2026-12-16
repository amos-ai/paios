package dev.paios.common;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.IOException;
import java.time.ZoneId;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.boot.context.properties.bind.BindException;
import org.springframework.boot.context.properties.bind.Binder;
import org.springframework.boot.context.properties.bind.PropertySourcesPlaceholdersResolver;
import org.springframework.boot.context.properties.source.ConfigurationPropertySources;
import org.springframework.boot.env.YamlPropertySourceLoader;
import org.springframework.core.env.MapPropertySource;
import org.springframework.core.env.MutablePropertySources;
import org.springframework.core.io.ClassPathResource;

/**
 * Reads the real application.yml without the machine's environment or ../.env, which also set
 * PAIOS_TIMEZONE and would hide a wrong default.
 */
class TimezoneConfigTest {

    @Test
    void defaultsToRomeWhenNothingIsSet() throws IOException {
        assertThat(clockZone(Map.of())).isEqualTo(ZoneId.of("Europe/Rome"));
    }

    @Test
    void environmentVariableOverridesTheDefault() throws IOException {
        assertThat(clockZone(Map.of("PAIOS_TIMEZONE", "Africa/Accra"))).isEqualTo(ZoneId.of("Africa/Accra"));
    }

    @Test
    void unknownZoneStopsTheAppFromStarting() {
        assertThatThrownBy(() -> clockZone(Map.of("PAIOS_TIMEZONE", "Mars/Olympus")))
                .isInstanceOf(BindException.class);
    }

    private static ZoneId clockZone(Map<String, Object> environment) throws IOException {
        MutablePropertySources sources = new MutablePropertySources();
        sources.addFirst(new MapPropertySource("environment", environment));
        new YamlPropertySourceLoader().load("application.yml", new ClassPathResource("application.yml"))
                .forEach(sources::addLast);
        PaiosProperties properties = new Binder(ConfigurationPropertySources.from(sources),
                new PropertySourcesPlaceholdersResolver(sources))
                .bind("paios", PaiosProperties.class)
                .get();
        return new ClockConfig().clock(properties).getZone();
    }
}
