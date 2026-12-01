package com.imoveis.api.config;

import java.nio.charset.StandardCharsets;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app")
public record AppProperties(String jwtSecret, String setupKey, int jwtHours) {

    public AppProperties {
        if (jwtSecret == null || jwtSecret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalArgumentException("Defina JWT_SECRET com pelo menos 32 caracteres.");
        }
        if (setupKey == null) {
            setupKey = "";
        }
        if (jwtHours <= 0) {
            jwtHours = 12;
        }
    }

    public boolean setupEnabled() {
        return !setupKey.isBlank();
    }
}
