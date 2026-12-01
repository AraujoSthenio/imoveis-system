package com.imoveis.api.security;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import com.imoveis.api.config.AppProperties;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

    private static final Base64.Encoder ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder DECODER = Base64.getUrlDecoder();
    private static final String HEADER = ENCODER.encodeToString(
            "{\"alg\":\"HS256\",\"typ\":\"JWT\"}".getBytes(StandardCharsets.US_ASCII));

    private final byte[] secret;
    private final ObjectMapper json;
    private final int hours;

    public JwtService(AppProperties properties, ObjectMapper json) {
        this.secret = properties.jwtSecret().getBytes(StandardCharsets.UTF_8);
        this.json = json;
        this.hours = properties.jwtHours();
    }

    public String issue(AuthPrincipal principal) {
        Instant now = Instant.now();
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("sub", principal.userId().toString());
        payload.put("ag", principal.agencyId().toString());
        payload.put("email", principal.email());
        payload.put("role", principal.role());
        payload.put("iat", now.getEpochSecond());
        payload.put("exp", now.plus(Duration.ofHours(hours)).getEpochSecond());
        try {
            String body = ENCODER.encodeToString(json.writeValueAsBytes(payload));
            String signingInput = HEADER + "." + body;
            return signingInput + "." + ENCODER.encodeToString(sign(signingInput));
        } catch (Exception ex) {
            throw new IllegalStateException("Não foi possível emitir o token", ex);
        }
    }

    public Optional<AuthPrincipal> parse(String token) {
        try {
            String[] parts = token.split("\\.");
            if (parts.length != 3) {
                return Optional.empty();
            }
            String signingInput = parts[0] + "." + parts[1];
            byte[] signature = DECODER.decode(parts[2]);
            if (!MessageDigest.isEqual(signature, sign(signingInput))) {
                return Optional.empty();
            }
            JsonNode payload = json.readTree(DECODER.decode(parts[1]));
            long exp = payload.path("exp").asLong(0);
            if (exp <= Instant.now().getEpochSecond()) {
                return Optional.empty();
            }
            String role = payload.path("role").asText("");
            if (!role.equals("OWNER") && !role.equals("AGENT")) {
                return Optional.empty();
            }
            return Optional.of(new AuthPrincipal(
                    UUID.fromString(payload.path("sub").asText()),
                    UUID.fromString(payload.path("ag").asText()),
                    payload.path("email").asText(),
                    role));
        } catch (Exception ex) {
            return Optional.empty();
        }
    }

    private byte[] sign(String signingInput) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret, "HmacSHA256"));
        return mac.doFinal(signingInput.getBytes(StandardCharsets.US_ASCII));
    }
}
