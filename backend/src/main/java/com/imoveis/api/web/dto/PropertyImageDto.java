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
        String resolvedUrl = (image.getUrl() != null && !image.getUrl().isBlank())
                ? image.getUrl()
                : "/api/media/properties/" + image.getId();
        return new PropertyImageDto(
                image.getId(),
                resolvedUrl,
                image.getWidth(),
                image.getHeight(),
                image.getSortOrder()
        );
    }
}
