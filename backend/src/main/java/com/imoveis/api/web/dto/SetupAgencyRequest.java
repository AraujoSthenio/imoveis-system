package com.imoveis.api.web.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SetupAgencyRequest(
        String setupKey,
        @NotBlank @Size(max = 40) String slug,
        @NotBlank @Size(max = 80) String agencyName,
        @Size(max = 160) String tagline,
        @Email @Size(max = 120) String agencyEmail,
        @Size(max = 30) String phone,
        @Size(max = 30) String whatsapp,
        @Size(max = 100) String city,
        @Size(max = 2) String state,
        @NotBlank @Size(max = 120) String ownerName,
        @NotBlank @Email @Size(max = 120) String ownerEmail,
        @NotBlank @Size(min = 6, max = 100) String ownerPassword
) {}
