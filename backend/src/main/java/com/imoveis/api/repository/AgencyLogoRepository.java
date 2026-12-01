package com.imoveis.api.repository;

import com.imoveis.api.domain.AgencyLogo;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AgencyLogoRepository extends JpaRepository<AgencyLogo, UUID> {

    @Query("""
            select l from AgencyLogo l
            join l.agency a
            where a.slug = :slug and a.active = true
            """)
    Optional<AgencyLogo> findPublicBySlug(@Param("slug") String slug);

    @Query("""
            select l from AgencyLogo l
            join l.agency a
            where a.id = :id and a.active = true
            """)
    Optional<AgencyLogo> findPublicByAgencyId(@Param("id") UUID id);

    @Query("select l.id from AgencyLogo l")
    Set<UUID> findAllAgencyIdsWithLogo();
}
