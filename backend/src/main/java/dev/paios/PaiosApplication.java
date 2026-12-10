package dev.paios;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class PaiosApplication {

    public static void main(String[] args) {
        SpringApplication.run(PaiosApplication.class, args);
    }
}
