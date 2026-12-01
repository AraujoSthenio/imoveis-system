package com.imoveis.api.web.dto;

import com.imoveis.api.domain.PropertyImage;
import java.util.UUID;

public record PropertyImageDto(
        UUID id,
        String url,
        int width,
        int height,
        int sortOrder
) {
    public static PropertyImageDto from(PropertyImage image) {
        return new PropertyImageDto(
                image.getId(),
                "/api/media/properties/" + image.getId(),
                image.getWidth(),
                image.getHeight(),
                image.getSortOrder()
        );
    }
}
