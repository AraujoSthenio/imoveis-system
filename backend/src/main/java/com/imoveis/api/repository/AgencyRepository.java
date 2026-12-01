package com.imoveis.api.repository;

import com.imoveis.api.domain.Agency;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AgencyRepository extends JpaRepository<Agency, UUID> {

    Optional<Agency> findBySlug(String slug);

    Optional<Agency> findBySlugAndActiveTrue(String slug);

    List<Agency> findByActiveTrueOrderByNameAsc();

    boolean existsBySlug(String slug);
}
