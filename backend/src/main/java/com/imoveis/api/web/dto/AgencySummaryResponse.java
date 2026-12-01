package com.imoveis.api.web.dto;

public record AgencySummaryResponse(
        long totalProperties,
        long activeProperties,
        long forSale,
        long forRent,
        long teamCount
) {}
