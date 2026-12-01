package com.imoveis.api.web;

import com.imoveis.api.service.SetupService;
import com.imoveis.api.web.dto.AuthResponse;
import com.imoveis.api.web.dto.SetupAgencyRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/setup")
@RequiredArgsConstructor
public class SetupController {

    private final SetupService setupService;

    @PostMapping("/agencies")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse createAgency(
            @Valid @RequestBody SetupAgencyRequest request,
            @RequestHeader(value = "X-Setup-Key", required = false) String headerSetupKey) {
        return setupService.createAgency(request, headerSetupKey);
    }
}
