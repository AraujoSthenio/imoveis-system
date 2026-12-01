package com.imoveis.api.web.dto;

import com.imoveis.api.domain.User;
import java.util.UUID;

public record AuthUserDto(
        UUID id,
        String name,
        String email,
        User.Role role
) {
    public static AuthUserDto from(User user) {
        return new AuthUserDto(user.getId(), user.getName(), user.getEmail(), user.getRole());
    }
}
