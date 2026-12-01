package com.imoveis.api.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.imoveis.api.config.AppProperties;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

class JwtServiceTest {

    private final JwtService jwtService = new JwtService(
            new AppProperties("test-secret-with-at-least-32-characters-long", "setup", 12),
            new ObjectMapper());

    @Test
    void issuesAndParsesValidPrincipal() {
        AuthPrincipal original = new AuthPrincipal(
                UUID.randomUUID(),
                UUID.randomUUID(),
                "corretor@imobiliaria.com",
                "OWNER");

        String token = jwtService.issue(original);
        var parsed = jwtService.parse(token);

        assertTrue(parsed.isPresent());
        assertEquals(original, parsed.get());
    }

    @Test
    void rejectsTamperedToken() {
        AuthPrincipal original = new AuthPrincipal(
                UUID.randomUUID(),
                UUID.randomUUID(),
                "corretor@imobiliaria.com",
                "AGENT");
        String token = jwtService.issue(original);
        String tampered = token.substring(0, token.length() - 2) + "aa";

        assertTrue(jwtService.parse(tampered).isEmpty());
    }

    @Test
    void rejectsUnknownRole() {
        AuthPrincipal invalid = new AuthPrincipal(
                UUID.randomUUID(),
                UUID.randomUUID(),
                "user@test.com",
                "SUPERADMIN");
        String token = jwtService.issue(invalid);

        assertTrue(jwtService.parse(token).isEmpty());
    }
}
