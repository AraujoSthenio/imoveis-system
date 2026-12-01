package com.imoveis.api.web;

import com.imoveis.api.service.AgencyService;
import com.imoveis.api.web.dto.AgencyResponse;
import com.imoveis.api.web.dto.AgencySummaryResponse;
import com.imoveis.api.web.dto.CreateTeamMemberRequest;
import com.imoveis.api.web.dto.TeamMemberResponse;
import com.imoveis.api.web.dto.UpdateAgencyRequest;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/agency")
@RequiredArgsConstructor
public class AgencyController {

    private final AgencyService agencyService;

    @GetMapping("/summary")
    public AgencySummaryResponse summary() {
        return agencyService.getSummary();
    }

    @GetMapping("/profile")
    public AgencyResponse getProfile() {
        return agencyService.getProfile();
    }

    @PutMapping("/profile")
    @PreAuthorize("hasRole('OWNER')")
    public AgencyResponse updateProfile(@Valid @RequestBody UpdateAgencyRequest request) {
        return agencyService.updateProfile(request);
    }

    @PostMapping("/logo")
    @PreAuthorize("hasRole('OWNER')")
    public AgencyResponse uploadLogo(@RequestParam("file") MultipartFile file) {
        return agencyService.uploadLogo(file);
    }

    @DeleteMapping("/logo")
    @PreAuthorize("hasRole('OWNER')")
    public AgencyResponse deleteLogo() {
        return agencyService.deleteLogo();
    }

    @GetMapping("/users")
    @PreAuthorize("hasRole('OWNER')")
    public List<TeamMemberResponse> listUsers() {
        return agencyService.listTeam();
    }

    @PostMapping("/users")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('OWNER')")
    public TeamMemberResponse createUser(@Valid @RequestBody CreateTeamMemberRequest request) {
        return agencyService.createTeamMember(request);
    }

    @DeleteMapping("/users/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('OWNER')")
    public void deleteUser(@PathVariable UUID id) {
        agencyService.deleteTeamMember(id);
    }
}
