package com.imoveis.api.service;

import com.imoveis.api.domain.Agency;
import com.imoveis.api.domain.Property;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.domain.Specification;

public final class PropertySpecifications {

    private PropertySpecifications() {
    }

    public static Specification<Property> publicByAgencySlug(
            String slug,
            String city,
            Property.TransactionType transactionType,
            Property.PropertyType propertyType,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Integer minBedrooms,
            String query) {
        return (root, cq, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            Join<Property, Agency> agency = root.join("agency");
            predicates.add(cb.equal(agency.get("slug"), slug));
            predicates.add(cb.isTrue(agency.get("active")));
            predicates.add(cb.isTrue(root.get("active")));
            appendCommonFilters(root, cb, predicates, city, transactionType, propertyType, minPrice, maxPrice, minBedrooms, query);
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    public static Specification<Property> byAgencyId(
            UUID agencyId,
            Boolean active,
            String city,
            Property.TransactionType transactionType,
            Property.PropertyType propertyType,
            String query) {
        return (root, cq, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("agency").get("id"), agencyId));
            if (active != null) {
                predicates.add(cb.equal(root.get("active"), active));
            }
            appendCommonFilters(root, cb, predicates, city, transactionType, propertyType, null, null, null, query);
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    private static void appendCommonFilters(
            jakarta.persistence.criteria.Root<Property> root,
            jakarta.persistence.criteria.CriteriaBuilder cb,
            List<Predicate> predicates,
            String city,
            Property.TransactionType transactionType,
            Property.PropertyType propertyType,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Integer minBedrooms,
            String query) {
        String cleanCity = Texts.lower(city);
        if (cleanCity != null) {
            predicates.add(cb.like(cb.lower(root.get("city")), "%" + cleanCity + "%"));
        }
        if (transactionType != null) {
            predicates.add(cb.equal(root.get("transactionType"), transactionType));
        }
        if (propertyType != null) {
            predicates.add(cb.equal(root.get("propertyType"), propertyType));
        }
        if (minPrice != null) {
            predicates.add(cb.greaterThanOrEqualTo(root.get("price"), minPrice));
        }
        if (maxPrice != null) {
            predicates.add(cb.lessThanOrEqualTo(root.get("price"), maxPrice));
        }
        if (minBedrooms != null) {
            predicates.add(cb.greaterThanOrEqualTo(root.get("bedrooms"), minBedrooms));
        }
        String cleanQuery = Texts.lower(query);
        if (cleanQuery != null) {
            String pattern = "%" + cleanQuery + "%";
            predicates.add(cb.or(
                    cb.like(cb.lower(root.get("title")), pattern),
                    cb.like(cb.lower(cb.coalesce(root.get("neighborhood"), "")), pattern),
                    cb.like(cb.lower(cb.coalesce(root.get("city"), "")), pattern)
            ));
        }
    }
}
