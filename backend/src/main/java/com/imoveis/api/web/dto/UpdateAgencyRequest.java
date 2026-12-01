package com.imoveis.api.web.dto;

import com.imoveis.api.domain.Agency;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateAgencyRequest(
        @NotBlank @Size(max = 80) String name,
        @Size(max = 160) String tagline,
        @Email @Size(max = 120) String email,
        @Size(max = 30) String phone,
        @Size(max = 30) String whatsapp,
        @Size(max = 150) String street,
        @Size(max = 20) String number,
        @Size(max = 100) String neighborhood,
        @Size(max = 100) String city,
        @Size(max = 2) String state,
        @Size(max = 12) String zipCode,
        @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "Cor primária inválida") String themePrimary,
        @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "Cor de destaque inválida") String themeAccent,
        @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "Cor de fundo inválida") String themeSurface,
        @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "Cor de texto inválida") String themeInk,
        Agency.Font themeFont,
        Agency.Radius themeRadius
) {}
