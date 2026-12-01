package com.imoveis.api.web;

import com.imoveis.api.domain.Property;
import com.imoveis.api.service.AgencyService;
import com.imoveis.api.service.PropertyService;
import com.imoveis.api.web.dto.AgencyResponse;
import com.imoveis.api.web.dto.PropertyResponse;
import com.imoveis.api.web.dto.PublicAgencySummary;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/public")
@RequiredArgsConstructor
public class PublicController {

    private final AgencyService agencyService;
    private final PropertyService propertyService;

    @GetMapping("/agencies")
    public List<PublicAgencySummary> listAgencies() {
        return agencyService.listPublicAgencies();
    }

    @GetMapping("/agencies/{slug}")
    public AgencyResponse getAgency(@PathVariable String slug) {
        return agencyService.getPublicBySlug(slug);
    }

    @GetMapping("/agencies/{slug}/properties")
    public Page<PropertyResponse> searchProperties(
            @PathVariable String slug,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) Property.TransactionType transactionType,
            @RequestParam(required = false) Property.PropertyType propertyType,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Integer minBedrooms,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 12, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return propertyService.searchPublic(
                slug, city, transactionType, propertyType, minPrice, maxPrice, minBedrooms, q, pageable);
    }

    @GetMapping("/agencies/{slug}/properties/{id}")
    public PropertyResponse getProperty(@PathVariable String slug, @PathVariable UUID id) {
        return propertyService.findPublicById(slug, id);
    }
}
