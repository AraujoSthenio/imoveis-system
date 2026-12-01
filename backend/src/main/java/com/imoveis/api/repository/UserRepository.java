package com.imoveis.api.repository;

import com.imoveis.api.domain.User;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, UUID> {

    @EntityGraph(attributePaths = "agency")
    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    @EntityGraph(attributePaths = "agency")
    @Query("select u from User u where u.id = :id")
    Optional<User> findWithAgencyById(@Param("id") UUID id);

    List<User> findByAgency_IdOrderByCreatedAtAsc(UUID agencyId);

    Optional<User> findByIdAndAgency_Id(UUID id, UUID agencyId);

    long countByAgency_Id(UUID agencyId);
}
