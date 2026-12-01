package com.imoveis.api.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

/**
 * Arquivo separado dos metadados para a listagem não carregar bytes.
 */
@Entity
@Table(name = "property_image_blobs")
@Getter
@Setter
public class PropertyImageBlob {

    @Id
    private UUID id;

    @Column(nullable = false, columnDefinition = "BYTEA")
    private byte[] data;
}
