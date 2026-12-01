package com.imoveis.api.repository;

import com.imoveis.api.domain.PropertyImage;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PropertyImageRepository extends JpaRepository<PropertyImage, UUID> {

    int countByProperty_Id(UUID propertyId);

    Optional<PropertyImage> findByIdAndProperty_Id(UUID id, UUID propertyId);

    List<PropertyImage> findByProperty_IdOrderBySortOrderAscIdAsc(UUID propertyId);

    @Query("select coalesce(max(i.sortOrder), -1) from PropertyImage i where i.property.id = :propertyId")
    int maxSortOrder(@Param("propertyId") UUID propertyId);

    @Query("""
            select i.id from PropertyImage i
            where i.id = :id and i.property.active = true and i.property.agency.active = true
            """)
    Optional<UUID> findPublicId(@Param("id") UUID id);
}
