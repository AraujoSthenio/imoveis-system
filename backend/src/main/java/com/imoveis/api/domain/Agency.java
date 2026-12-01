package com.imoveis.api.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "agencies")
@Getter
@Setter
public class Agency extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true, length = 40)
    private String slug;

    @Column(nullable = false, length = 80)
    private String name;

    @Column(length = 160)
    private String tagline;

    @Column(length = 120)
    private String email;

    @Column(length = 30)
    private String phone;

    @Column(length = 30)
    private String whatsapp;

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

    @Column(name = "zip_code", length = 12)
    private String zipCode;

    @Column(name = "theme_primary", nullable = false, length = 7)
    private String themePrimary = "#0f766e";

    @Column(name = "theme_accent", nullable = false, length = 7)
    private String themeAccent = "#c2410c";

    @Column(name = "theme_surface", nullable = false, length = 7)
    private String themeSurface = "#f6f3ee";

    @Column(name = "theme_ink", nullable = false, length = 7)
    private String themeInk = "#1c1917";

    @Enumerated(EnumType.STRING)
    @Column(name = "theme_font", nullable = false, length = 16)
    private Font themeFont = Font.SANS;

    @Enumerated(EnumType.STRING)
    @Column(name = "theme_radius", nullable = false, length = 16)
    private Radius themeRadius = Radius.SOFT;

    @Column(nullable = false)
    private Boolean active = true;

    public enum Font {
        SANS, SERIF, ROUNDED
    }

    public enum Radius {
        SHARP, SOFT, PILL
    }
}
