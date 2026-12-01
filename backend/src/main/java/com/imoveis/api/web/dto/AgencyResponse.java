package com.imoveis.api.web.dto;

import com.imoveis.api.domain.Agency;
import java.util.UUID;

public record AgencyResponse(
        UUID id,
        String slug,
        String name,
        String tagline,
        String email,
        String phone,
        String whatsapp,
        String street,
        String number,
        String neighborhood,
        String city,
        String state,
        String zipCode,
        ThemeDto theme,
        String logoUrl,
        boolean active
) {
    public static AgencyResponse from(Agency agency, boolean hasLogo) {
        return new AgencyResponse(
                agency.getId(),
                agency.getSlug(),
                agency.getName(),
                agency.getTagline(),
                agency.getEmail(),
                agency.getPhone(),
                agency.getWhatsapp(),
                agency.getStreet(),
                agency.getNumber(),
                agency.getNeighborhood(),
                agency.getCity(),
                agency.getState(),
                agency.getZipCode(),
                ThemeDto.from(agency),
                hasLogo ? "/api/media/agencies/" + agency.getSlug() + "/logo" : null,
                Boolean.TRUE.equals(agency.getActive())
        );
    }
}
