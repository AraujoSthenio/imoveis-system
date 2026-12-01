package com.imoveis.api.web;

import com.imoveis.api.domain.Property;
import com.imoveis.api.service.PropertyService;
import com.imoveis.api.web.dto.PropertyImageDto;
import com.imoveis.api.web.dto.PropertyRequest;
import com.imoveis.api.web.dto.PropertyResponse;
import com.imoveis.api.web.dto.ReorderImagesRequest;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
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
@RequestMapping("/api/agency/properties")
@RequiredArgsConstructor
public class AgencyPropertyController {

    private final PropertyService propertyService;

    @GetMapping
    public Page<PropertyResponse> list(
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) Property.TransactionType transactionType,
            @RequestParam(required = false) Property.PropertyType propertyType,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 12, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return propertyService.searchAgency(active, city, transactionType, propertyType, q, pageable);
    }

    @GetMapping("/{id}")
    public PropertyResponse findById(@PathVariable UUID id) {
        return propertyService.findAgencyById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PropertyResponse create(@Valid @RequestBody PropertyRequest request) {
        return propertyService.create(request);
    }

    @PutMapping("/{id}")
    public PropertyResponse update(@PathVariable UUID id, @Valid @RequestBody PropertyRequest request) {
        return propertyService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        propertyService.deactivate(id);
    }

    @PostMapping("/{id}/images")
    @ResponseStatus(HttpStatus.CREATED)
    public PropertyImageDto uploadImage(@PathVariable UUID id, @RequestParam("file") MultipartFile file) {
        return propertyService.uploadImage(id, file);
    }

    @PatchMapping("/{id}/images/reorder")
    public List<PropertyImageDto> reorderImages(
            @PathVariable UUID id,
            @Valid @RequestBody ReorderImagesRequest request) {
        return propertyService.reorderImages(id, request.imageIds());
    }

    @DeleteMapping("/{id}/images/{imageId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteImage(@PathVariable UUID id, @PathVariable UUID imageId) {
        propertyService.deleteImage(id, imageId);
    }
}
