package com.imoveis.api.repository;

import com.imoveis.api.domain.PropertyImageBlob;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PropertyImageBlobRepository extends JpaRepository<PropertyImageBlob, UUID> {
}
