package dev.paios.common;

import java.time.ZoneId;
import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("paios")
public record PaiosProperties(ZoneId timezone, List<String> allowedHosts) {
}
