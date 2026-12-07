package com.imoveis.api.web.dto;

import com.imoveis.api.domain.Agency;
import java.util.UUID;

public record PublicAgencySummary(
        UUID id,
        String slug,
        String name,
        String tagline,
        String city,
        String state,
        String logoUrl,
        ThemeDto theme
) {
    public static PublicAgencySummary from(Agency agency, String logoUrl) {
        return new PublicAgencySummary(
                agency.getId(),
                agency.getSlug(),
                agency.getName(),
                agency.getTagline(),
                agency.getCity(),
                agency.getState(),
                logoUrl,
                ThemeDto.from(agency)
        );
    }
}
