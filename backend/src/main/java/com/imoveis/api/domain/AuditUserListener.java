package com.imoveis.api.domain;

import com.imoveis.api.security.AuthPrincipal;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

/**
 * Preenche auditoria na aplicação para a resposta já sair correta.
 * O trigger do banco continua sendo a rede de segurança.
 */
public class AuditUserListener {

    @PrePersist
    public void beforeInsert(AuditableEntity entity) {
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        if (entity.getCreatedAt() == null) {
            entity.setCreatedAt(now);
        }
        entity.setUpdatedAt(now);
        applyUser(entity);
    }

    @PreUpdate
    public void beforeUpdate(AuditableEntity entity) {
        entity.setUpdatedAt(OffsetDateTime.now(ZoneOffset.UTC));
        applyUser(entity);
    }

    private static void applyUser(AuditableEntity entity) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof AuthPrincipal principal) {
            entity.setUpdatedBy(principal.email());
        }
    }
}
