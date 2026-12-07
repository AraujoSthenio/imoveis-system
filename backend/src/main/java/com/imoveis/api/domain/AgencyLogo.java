package com.imoveis.api.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapsId;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "agency_logos")
@Getter
@Setter
public class AgencyLogo {

    @Id
    private UUID id;

    @OneToOne(optional = false)
    @MapsId
    @JoinColumn(name = "agency_id")
    private Agency agency;

    @Column(name = "content_type", nullable = false, length = 40)
    private String contentType;

    @Column(name = "storage_provider", nullable = false, length = 30)
    private String storageProvider = "database";

    @Column(name = "storage_key", length = 255)
    private String storageKey;

    @Column(length = 500)
    private String url;

    @Column(columnDefinition = "BYTEA")
    private byte[] data;

    @Column(nullable = false)
    private int width;

    @Column(nullable = false)
    private int height;
}
