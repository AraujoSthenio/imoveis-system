package com.imoveis.api.web.dto;

import com.imoveis.api.domain.Agency;

public record ThemeDto(
        String primary,
        String accent,
        String surface,
        String ink,
        Agency.Font font,
        Agency.Radius radius
) {
    public static ThemeDto from(Agency agency) {
        return new ThemeDto(
                agency.getThemePrimary(),
                agency.getThemeAccent(),
                agency.getThemeSurface(),
                agency.getThemeInk(),
                agency.getThemeFont(),
                agency.getThemeRadius()
        );
    }
}
