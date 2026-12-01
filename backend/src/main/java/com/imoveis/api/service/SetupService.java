package com.imoveis.api.service;

import com.imoveis.api.config.AppProperties;
import com.imoveis.api.domain.Agency;
import com.imoveis.api.domain.User;
import com.imoveis.api.repository.AgencyRepository;
import com.imoveis.api.repository.UserRepository;
import com.imoveis.api.security.JwtService;
import com.imoveis.api.security.StaffSession;
import com.imoveis.api.web.dto.AgencyResponse;
import com.imoveis.api.web.dto.AuthResponse;
import com.imoveis.api.web.dto.AuthUserDto;
import com.imoveis.api.web.dto.SetupAgencyRequest;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class SetupService {

    private final AppProperties properties;
    private final AgencyRepository agencyRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    @Transactional
    public AuthResponse createAgency(SetupAgencyRequest request, String headerSetupKey) {
        if (!properties.setupEnabled()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cadastro de novas imobiliárias desabilitado");
        }
        String providedKey = headerSetupKey != null && !headerSetupKey.isBlank()
                ? headerSetupKey.trim()
                : (request.setupKey() == null ? "" : request.setupKey().trim());

        if (!MessageDigest.isEqual(
                providedKey.getBytes(StandardCharsets.UTF_8),
                properties.setupKey().trim().getBytes(StandardCharsets.UTF_8))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Chave de cadastro inválida");
        }

        String slug = SlugRules.normalize(request.slug());
        if (agencyRepository.existsBySlug(slug)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Este endereço (slug) já está em uso");
        }

        String ownerEmail = Texts.lower(request.ownerEmail());
        if (userRepository.existsByEmail(ownerEmail)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Este e-mail já está cadastrado");
        }

        Agency agency = new Agency();
        agency.setSlug(slug);
        agency.setName(Texts.clean(request.agencyName()));
        agency.setTagline(Texts.clean(request.tagline()));
        agency.setEmail(Texts.lower(request.agencyEmail()));
        agency.setPhone(Texts.clean(request.phone()));
        agency.setWhatsapp(Texts.clean(request.whatsapp()));
        agency.setCity(Texts.clean(request.city()));
        agency.setState(Texts.upper(request.state()));
        agency.setActive(true);
        Agency savedAgency = agencyRepository.save(agency);

        User owner = new User();
        owner.setAgency(savedAgency);
        owner.setName(Texts.clean(request.ownerName()));
        owner.setEmail(ownerEmail);
        owner.setPasswordHash(passwordEncoder.encode(request.ownerPassword()));
        owner.setRole(User.Role.OWNER);
        User savedOwner = userRepository.save(owner);

        String token = jwtService.issue(StaffSession.principal(savedOwner));
        return new AuthResponse(
                token,
                AuthUserDto.from(savedOwner),
                AgencyResponse.from(savedAgency, false)
        );
    }
}
