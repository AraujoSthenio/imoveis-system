package com.imoveis.api.repository;

import com.imoveis.api.domain.Property;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PropertyRepository extends JpaRepository<Property, UUID>, JpaSpecificationExecutor<Property> {

    Optional<Property> findByIdAndAgency_Id(UUID id, UUID agencyId);

    Page<Property> findByAgency_Id(UUID agencyId, Pageable pageable);

    long countByAgency_Id(UUID agencyId);

    long countByAgency_IdAndActiveTrue(UUID agencyId);

    long countByAgency_IdAndActiveTrueAndForSaleTrue(UUID agencyId);

    long countByAgency_IdAndActiveTrueAndForRentTrue(UUID agencyId);

    @Modifying
    @Query("update Property p set p.owner = null where p.owner.id = :ownerId")
    void clearOwner(@Param("ownerId") UUID ownerId);

    @Query("""
            select p from Property p
            join p.agency a
            where p.id = :id and a.slug = :slug and p.active = true and a.active = true
            """)
    Optional<Property> findPublic(@Param("id") UUID id, @Param("slug") String slug);
}
