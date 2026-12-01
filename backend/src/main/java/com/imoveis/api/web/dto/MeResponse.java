package com.imoveis.api.web.dto;

public record MeResponse(
        AuthUserDto user,
        AgencyResponse agency
) {}
