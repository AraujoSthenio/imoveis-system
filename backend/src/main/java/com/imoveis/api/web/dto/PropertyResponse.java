package com.imoveis.api.web.dto;

import com.imoveis.api.domain.Property;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public record PropertyResponse(
        UUID id,
        String title,
        String description,
        List<Property.TransactionType> transactionTypes,
        BigDecimal salePrice,
        BigDecimal rentPrice,
        Property.PropertyType propertyType,
        BigDecimal areaM2,
        Integer bedrooms,
        Integer bathrooms,
        Integer parkingSpaces,
        String street,
        String number,
        String neighborhood,
        String city,
        String state,
        String zipCode,
        BigDecimal latitude,
        BigDecimal longitude,
        Boolean active,
        UUID ownerId,
        String ownerName,
        String coverImageUrl,
        List<PropertyImageDto> images,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt,
        String updatedBy,
        Long version
) {
    public static PropertyResponse from(Property p) {
        List<PropertyImageDto> imageDtos = p.getImages() == null
                ? List.of()
                : p.getImages().stream().map(PropertyImageDto::from).toList();
        String cover = imageDtos.isEmpty() ? null : imageDtos.getFirst().url();
        return new PropertyResponse(
                p.getId(),
                p.getTitle(),
                p.getDescription(),
                p.getTransactionTypes(),
                p.getSalePrice(),
                p.getRentPrice(),
                p.getPropertyType(),
                p.getAreaM2(),
                p.getBedrooms(),
                p.getBathrooms(),
                p.getParkingSpaces(),
                p.getStreet(),
                p.getNumber(),
                p.getNeighborhood(),
                p.getCity(),
                p.getState(),
                p.getZipCode(),
                p.getLatitude(),
                p.getLongitude(),
                p.getActive(),
                p.getOwner() != null ? p.getOwner().getId() : null,
                p.getOwner() != null ? p.getOwner().getName() : null,
                cover,
                imageDtos,
                p.getCreatedAt(),
                p.getUpdatedAt(),
                p.getUpdatedBy(),
                p.getVersion()
        );
    }
}
