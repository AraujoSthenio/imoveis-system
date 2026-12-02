package com.imoveis.api.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.BatchSize;

@Entity
@Table(name = "properties")
@Getter
@Setter
public class Property extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "for_sale", nullable = false)
    private Boolean forSale = false;

    @Column(name = "for_rent", nullable = false)
    private Boolean forRent = false;

    @Column(name = "sale_price", precision = 14, scale = 2)
    private BigDecimal salePrice;

    @Column(name = "rent_price", precision = 14, scale = 2)
    private BigDecimal rentPrice;

    @Column(nullable = false, length = 30)
    @Enumerated(EnumType.STRING)
    private PropertyType propertyType;

    @Column(name = "area_m2", precision = 10, scale = 2)
    private BigDecimal areaM2;

    private Integer bedrooms;
    private Integer bathrooms;
    private Integer parkingSpaces;

    @Column(length = 150)
    private String street;

    @Column(length = 20)
    private String number;

    @Column(length = 100)
    private String neighborhood;

    @Column(length = 100)
    private String city;

    @Column(length = 2)
    private String state;

    @Column(length = 12)
    private String zipCode;

    @Column(precision = 9, scale = 6)
    private BigDecimal latitude;

    @Column(precision = 9, scale = 6)
    private BigDecimal longitude;

    @Column(nullable = false)
    private Boolean active = true;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "agency_id", nullable = false)
    private Agency agency;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_id")
    private User owner;

    @OneToMany(mappedBy = "property")
    @OrderBy("sortOrder ASC, id ASC")
    @BatchSize(size = 24)
    private List<PropertyImage> images = new ArrayList<>();

    public List<TransactionType> getTransactionTypes() {
        List<TransactionType> types = new ArrayList<>(2);
        if (Boolean.TRUE.equals(forSale)) {
            types.add(TransactionType.SALE);
        }
        if (Boolean.TRUE.equals(forRent)) {
            types.add(TransactionType.RENT);
        }
        return types;
    }

    public enum TransactionType {
        SALE, RENT
    }

    public enum PropertyType {
        APARTMENT, HOUSE, COMMERCIAL, LAND, OTHER
    }
}
