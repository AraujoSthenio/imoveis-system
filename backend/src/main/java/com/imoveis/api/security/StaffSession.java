package com.imoveis.api.security;

import com.imoveis.api.domain.User;
import com.imoveis.api.repository.UserRepository;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
@RequiredArgsConstructor
public class StaffSession {

    private final UserRepository users;

    public User requireUser() {
        AuthPrincipal principal = CurrentUser.require();
        return users.findWithAgencyById(principal.userId())
                .filter(user -> user.getAgency().getId().equals(principal.agencyId()))
                .filter(user -> Boolean.TRUE.equals(user.getAgency().getActive()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Faça login para continuar"));
    }

    public static AuthPrincipal principal(User user) {
        return new AuthPrincipal(user.getId(), user.getAgency().getId(), user.getEmail(), user.getRole().name());
    }

    public static UUID agencyId() {
        return CurrentUser.require().agencyId();
    }
}
