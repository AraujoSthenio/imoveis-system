package com.imoveis.api.security;

import java.util.UUID;

public record AuthPrincipal(UUID userId, UUID agencyId, String email, String role) {
}
