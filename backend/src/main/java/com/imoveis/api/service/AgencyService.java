package com.imoveis.api.service;

import com.imoveis.api.domain.Agency;
import com.imoveis.api.domain.AgencyLogo;
import com.imoveis.api.domain.Property;
import com.imoveis.api.domain.User;
import com.imoveis.api.repository.AgencyLogoRepository;
import com.imoveis.api.repository.AgencyRepository;
import com.imoveis.api.repository.PropertyRepository;
import com.imoveis.api.repository.UserRepository;
import com.imoveis.api.security.StaffSession;
import com.imoveis.api.web.dto.AgencyResponse;
import com.imoveis.api.web.dto.AgencySummaryResponse;
import com.imoveis.api.web.dto.CreateTeamMemberRequest;
import com.imoveis.api.web.dto.PublicAgencySummary;
import com.imoveis.api.web.dto.TeamMemberResponse;
import com.imoveis.api.web.dto.UpdateAgencyRequest;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class AgencyService {

    private static final int LOGO_MAX_EDGE = 512;

    private final AgencyRepository agencyRepository;
    private final AgencyLogoRepository agencyLogoRepository;
    private final PropertyRepository propertyRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final ImageProcessor imageProcessor;
    private final StaffSession staffSession;

    @Transactional(readOnly = true)
    public List<PublicAgencySummary> listPublicAgencies() {
        Set<UUID> withLogo = agencyLogoRepository.findAllAgencyIdsWithLogo();
        return agencyRepository.findByActiveTrueOrderByNameAsc()
                .stream()
                .map(agency -> PublicAgencySummary.from(agency, withLogo.contains(agency.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public AgencyResponse getPublicBySlug(String slug) {
        String normalizedSlug = SlugRules.normalize(slug);
        Agency agency = agencyRepository.findBySlugAndActiveTrue(normalizedSlug)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Imobiliária não encontrada"));
        boolean hasLogo = agencyLogoRepository.existsById(agency.getId());
        return AgencyResponse.from(agency, hasLogo);
    }

    @Transactional(readOnly = true)
    public AgencySummaryResponse getSummary() {
        UUID agencyId = StaffSession.agencyId();
        return new AgencySummaryResponse(
                propertyRepository.countByAgency_Id(agencyId),
                propertyRepository.countByAgency_IdAndActiveTrue(agencyId),
                propertyRepository.countByAgency_IdAndActiveTrueAndTransactionType(agencyId, Property.TransactionType.SALE),
                propertyRepository.countByAgency_IdAndActiveTrueAndTransactionType(agencyId, Property.TransactionType.RENT),
                userRepository.countByAgency_Id(agencyId)
        );
    }

    @Transactional(readOnly = true)
    public AgencyResponse getProfile() {
        User currentUser = staffSession.requireUser();
        Agency agency = currentUser.getAgency();
        boolean hasLogo = agencyLogoRepository.existsById(agency.getId());
        return AgencyResponse.from(agency, hasLogo);
    }

    @Transactional
    public AgencyResponse updateProfile(UpdateAgencyRequest request) {
        Agency agency = staffSession.requireUser().getAgency();
        agency.setName(Texts.clean(request.name()));
        agency.setTagline(Texts.clean(request.tagline()));
        agency.setEmail(Texts.lower(request.email()));
        agency.setPhone(Texts.clean(request.phone()));
        agency.setWhatsapp(Texts.clean(request.whatsapp()));
        agency.setStreet(Texts.clean(request.street()));
        agency.setNumber(Texts.clean(request.number()));
        agency.setNeighborhood(Texts.clean(request.neighborhood()));
        agency.setCity(Texts.clean(request.city()));
        agency.setState(Texts.upper(request.state()));
        agency.setZipCode(Texts.clean(request.zipCode()));

        if (request.themePrimary() != null) {
            agency.setThemePrimary(request.themePrimary().toLowerCase());
        }
        if (request.themeAccent() != null) {
            agency.setThemeAccent(request.themeAccent().toLowerCase());
        }
        if (request.themeSurface() != null) {
            agency.setThemeSurface(request.themeSurface().toLowerCase());
        }
        if (request.themeInk() != null) {
            agency.setThemeInk(request.themeInk().toLowerCase());
        }
        if (request.themeFont() != null) {
            agency.setThemeFont(request.themeFont());
        }
        if (request.themeRadius() != null) {
            agency.setThemeRadius(request.themeRadius());
        }

        Agency saved = agencyRepository.save(agency);
        boolean hasLogo = agencyLogoRepository.existsById(saved.getId());
        return AgencyResponse.from(saved, hasLogo);
    }

    @Transactional
    public AgencyResponse uploadLogo(MultipartFile file) {
        Agency agency = staffSession.requireUser().getAgency();
        ImageProcessor.Processed processed = imageProcessor.process(file, LOGO_MAX_EDGE);
        AgencyLogo logo = agencyLogoRepository.findById(agency.getId()).orElseGet(() -> {
            AgencyLogo created = new AgencyLogo();
            created.setAgency(agency);
            return created;
        });
        logo.setContentType("image/jpeg");
        logo.setData(processed.bytes());
        logo.setWidth(processed.width());
        logo.setHeight(processed.height());
        agencyLogoRepository.save(logo);
        return AgencyResponse.from(agency, true);
    }

    @Transactional
    public AgencyResponse deleteLogo() {
        Agency agency = staffSession.requireUser().getAgency();
        if (agencyLogoRepository.existsById(agency.getId())) {
            agencyLogoRepository.deleteById(agency.getId());
        }
        return AgencyResponse.from(agency, false);
    }

    @Transactional(readOnly = true)
    public List<TeamMemberResponse> listTeam() {
        UUID agencyId = StaffSession.agencyId();
        return userRepository.findByAgency_IdOrderByCreatedAtAsc(agencyId)
                .stream()
                .map(TeamMemberResponse::from)
                .toList();
    }

    @Transactional
    public TeamMemberResponse createTeamMember(CreateTeamMemberRequest request) {
        User currentUser = staffSession.requireUser();
        String email = Texts.lower(request.email());
        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Este e-mail já está cadastrado");
        }
        User member = new User();
        member.setAgency(currentUser.getAgency());
        member.setName(Texts.clean(request.name()));
        member.setEmail(email);
        member.setPasswordHash(passwordEncoder.encode(request.password()));
        member.setRole(request.role());
        return TeamMemberResponse.from(userRepository.save(member));
    }

    @Transactional
    public void deleteTeamMember(UUID memberId) {
        User currentUser = staffSession.requireUser();
        if (currentUser.getId().equals(memberId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Você não pode remover a própria conta");
        }
        User member = userRepository.findByIdAndAgency_Id(memberId, currentUser.getAgency().getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Membro não encontrado"));
        propertyRepository.clearOwner(member.getId());
        userRepository.delete(member);
    }
}
