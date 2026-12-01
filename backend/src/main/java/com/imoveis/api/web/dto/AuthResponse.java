package com.imoveis.api.web.dto;

public record AuthResponse(
        String token,
        AuthUserDto user,
        AgencyResponse agency
) {}
