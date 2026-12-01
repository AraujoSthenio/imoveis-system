package com.imoveis.api.service;

import com.imoveis.api.domain.User;
import com.imoveis.api.repository.AgencyLogoRepository;
import com.imoveis.api.repository.UserRepository;
import com.imoveis.api.security.JwtService;
import com.imoveis.api.security.StaffSession;
import com.imoveis.api.web.dto.AgencyResponse;
import com.imoveis.api.web.dto.AuthResponse;
import com.imoveis.api.web.dto.AuthUserDto;
import com.imoveis.api.web.dto.LoginRequest;
import com.imoveis.api.web.dto.MeResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final AgencyLogoRepository agencyLogoRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final StaffSession staffSession;

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String email = Texts.lower(request.email());
        User user = userRepository.findByEmail(email)
                .filter(u -> Boolean.TRUE.equals(u.getAgency().getActive()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "E-mail ou senha inválidos"));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "E-mail ou senha inválidos");
        }

        String token = jwtService.issue(StaffSession.principal(user));
        boolean hasLogo = agencyLogoRepository.existsById(user.getAgency().getId());
        return new AuthResponse(
                token,
                AuthUserDto.from(user),
                AgencyResponse.from(user.getAgency(), hasLogo)
        );
    }

    @Transactional(readOnly = true)
    public MeResponse me() {
        User user = staffSession.requireUser();
        boolean hasLogo = agencyLogoRepository.existsById(user.getAgency().getId());
        return new MeResponse(
                AuthUserDto.from(user),
                AgencyResponse.from(user.getAgency(), hasLogo)
        );
    }
}
