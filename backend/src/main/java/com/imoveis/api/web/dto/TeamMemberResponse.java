package com.imoveis.api.web.dto;

import com.imoveis.api.domain.User;
import java.time.OffsetDateTime;
import java.util.UUID;

public record TeamMemberResponse(
        UUID id,
        String name,
        String email,
        User.Role role,
        OffsetDateTime createdAt
) {
    public static TeamMemberResponse from(User user) {
        return new TeamMemberResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                user.getCreatedAt()
        );
    }
}
