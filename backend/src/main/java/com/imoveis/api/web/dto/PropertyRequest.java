package com.imoveis.api.web.dto;

import com.imoveis.api.domain.Property;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.Set;

public record PropertyRequest(
        @NotBlank @Size(max = 200) String title,
        String description,
        @NotEmpty Set<Property.TransactionType> transactionTypes,
        @DecimalMin("0.01") BigDecimal salePrice,
        @DecimalMin("0.01") BigDecimal rentPrice,
        @NotNull Property.PropertyType propertyType,
        @DecimalMin("0.0") BigDecimal areaM2,
        @Min(0) Integer bedrooms,
        @Min(0) Integer bathrooms,
        @Min(0) Integer parkingSpaces,
        @Size(max = 150) String street,
        @Size(max = 20) String number,
        @Size(max = 100) String neighborhood,
        @Size(max = 100) String city,
        @Size(max = 2) String state,
        @Size(max = 12) String zipCode,
        @DecimalMin("-90.0") @DecimalMax("90.0") BigDecimal latitude,
        @DecimalMin("-180.0") @DecimalMax("180.0") BigDecimal longitude,
        Boolean active
) {}
