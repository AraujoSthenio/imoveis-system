package com.imoveis.api.web;

import com.imoveis.api.domain.AgencyLogo;
import com.imoveis.api.domain.PropertyImage;
import com.imoveis.api.domain.PropertyImageBlob;
import com.imoveis.api.media.MediaStorageRouter;
import com.imoveis.api.repository.AgencyLogoRepository;
import com.imoveis.api.repository.PropertyImageBlobRepository;
import com.imoveis.api.repository.PropertyImageRepository;
import com.imoveis.api.service.SlugRules;
import java.net.URI;
import java.time.Duration;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/media")
@RequiredArgsConstructor
public class MediaController {

    private final PropertyImageRepository propertyImageRepository;
    private final PropertyImageBlobRepository propertyImageBlobRepository;
    private final AgencyLogoRepository agencyLogoRepository;
    private final MediaStorageRouter mediaStorage;

    @GetMapping("/properties/{imageId}")
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> propertyImage(@PathVariable UUID imageId) {
        UUID publicId = propertyImageRepository.findPublicId(imageId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Imagem não encontrada"));
        PropertyImage image = propertyImageRepository.findById(publicId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Imagem não encontrada"));

        if (isExternalUrl(image.getUrl())) {
            return ResponseEntity.status(HttpStatus.FOUND)
                    .location(URI.create(image.getUrl()))
                    .cacheControl(CacheControl.maxAge(Duration.ofDays(1)).cachePublic())
                    .build();
        }

        byte[] bytes = mediaStorage.read(image.getStorageProvider(), image.getStorageKey())
                .or(() -> propertyImageBlobRepository.findById(publicId).map(PropertyImageBlob::getData))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Imagem não encontrada"));

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(image.getContentType()))
                .cacheControl(CacheControl.maxAge(Duration.ofDays(1)).cachePublic())
                .body(bytes);
    }

    @GetMapping("/agencies/{slug}/logo")
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> agencyLogo(@PathVariable String slug) {
        String normalizedSlug = SlugRules.normalize(slug);
        AgencyLogo logo = agencyLogoRepository.findPublicBySlug(normalizedSlug)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Logotipo não encontrado"));

        if (isExternalUrl(logo.getUrl())) {
            return ResponseEntity.status(HttpStatus.FOUND)
                    .location(URI.create(logo.getUrl()))
                    .cacheControl(CacheControl.maxAge(Duration.ofHours(1)).cachePublic())
                    .build();
        }

        byte[] bytes = mediaStorage.read(logo.getStorageProvider(), logo.getStorageKey())
                .or(() -> java.util.Optional.ofNullable(logo.getData()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Logotipo não encontrado"));

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(logo.getContentType()))
                .cacheControl(CacheControl.maxAge(Duration.ofHours(1)).cachePublic())
                .body(bytes);
    }

    private static boolean isExternalUrl(String url) {
        return url != null && (url.startsWith("http://") || url.startsWith("https://"));
    }
}
