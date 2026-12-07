package com.imoveis.api.service;

import com.imoveis.api.domain.Property;
import com.imoveis.api.domain.PropertyImage;
import com.imoveis.api.domain.User;
import com.imoveis.api.media.MediaStorage;
import com.imoveis.api.media.MediaStorageRouter;
import com.imoveis.api.repository.PropertyImageBlobRepository;
import com.imoveis.api.repository.PropertyImageRepository;
import com.imoveis.api.repository.PropertyRepository;
import com.imoveis.api.security.StaffSession;
import com.imoveis.api.web.dto.PropertyImageDto;
import com.imoveis.api.web.dto.PropertyRequest;
import com.imoveis.api.web.dto.PropertyResponse;
import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class PropertyService {

    private static final int MAX_IMAGES_PER_PROPERTY = 20;
    private static final int PROPERTY_IMAGE_MAX_EDGE = 1600;

    private final PropertyRepository propertyRepository;
    private final PropertyImageRepository propertyImageRepository;
    private final PropertyImageBlobRepository propertyImageBlobRepository;
    private final ImageProcessor imageProcessor;
    private final MediaStorageRouter mediaStorage;
    private final StaffSession staffSession;

    @Transactional(readOnly = true)
    public Page<PropertyResponse> searchPublic(
            String slug,
            String city,
            Property.TransactionType transactionType,
            Property.PropertyType propertyType,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Integer minBedrooms,
            String query,
            Pageable pageable) {
        String normalizedSlug = SlugRules.normalize(slug);
        var spec = PropertySpecifications.publicByAgencySlug(
                normalizedSlug, city, transactionType, propertyType, minPrice, maxPrice, minBedrooms, query);
        return propertyRepository.findAll(spec, pageable).map(PropertyResponse::from);
    }

    @Transactional(readOnly = true)
    public PropertyResponse findPublicById(String slug, UUID id) {
        String normalizedSlug = SlugRules.normalize(slug);
        return propertyRepository.findPublic(id, normalizedSlug)
                .map(PropertyResponse::from)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Imóvel não encontrado"));
    }

    @Transactional(readOnly = true)
    public Page<PropertyResponse> searchAgency(
            Boolean active,
            String city,
            Property.TransactionType transactionType,
            Property.PropertyType propertyType,
            String query,
            Pageable pageable) {
        UUID agencyId = StaffSession.agencyId();
        var spec = PropertySpecifications.byAgencyId(agencyId, active, city, transactionType, propertyType, query);
        return propertyRepository.findAll(spec, pageable).map(PropertyResponse::from);
    }

    @Transactional(readOnly = true)
    public PropertyResponse findAgencyById(UUID id) {
        Property property = requireAgencyProperty(id);
        return PropertyResponse.from(property);
    }

    @Transactional
    public PropertyResponse create(PropertyRequest request) {
        User currentUser = staffSession.requireUser();
        Property property = new Property();
        property.setAgency(currentUser.getAgency());
        property.setOwner(currentUser);
        property.setActive(request.active() == null || request.active());
        applyRequest(request, property);
        return PropertyResponse.from(propertyRepository.save(property));
    }

    @Transactional
    public PropertyResponse update(UUID id, PropertyRequest request) {
        Property property = requireAgencyProperty(id);
        applyRequest(request, property);
        if (request.active() != null) {
            property.setActive(request.active());
        }
        return PropertyResponse.from(propertyRepository.save(property));
    }

    @Transactional
    public void deactivate(UUID id) {
        Property property = requireAgencyProperty(id);
        property.setActive(false);
        propertyRepository.save(property);
    }

    @Transactional
    public PropertyImageDto uploadImage(UUID propertyId, MultipartFile file) {
        Property property = requireAgencyProperty(propertyId);
        int currentCount = propertyImageRepository.countByProperty_Id(propertyId);
        if (currentCount >= MAX_IMAGES_PER_PROPERTY) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Limite de " + MAX_IMAGES_PER_PROPERTY + " fotos por imóvel atingido");
        }

        ImageProcessor.Processed processed = imageProcessor.process(file, PROPERTY_IMAGE_MAX_EDGE);
        return storeProcessedImage(property, processed);
    }

    @Transactional
    public PropertyImageDto storeProcessedImage(Property property, ImageProcessor.Processed processed) {
        int nextOrder = propertyImageRepository.maxSortOrder(property.getId()) + 1;
        MediaStorage.StoredMedia stored = mediaStorage.upload(new MediaStorage.UploadRequest(
                processed.bytes(),
                "image/jpeg",
                "agencies/" + property.getAgency().getId() + "/properties/" + property.getId(),
                UUID.randomUUID().toString(),
                false
        ));

        PropertyImage image = new PropertyImage();
        image.setProperty(property);
        image.setContentType("image/jpeg");
        image.setStorageProvider(stored.provider());
        image.setStorageKey(stored.storageKey());
        image.setUrl(stored.publicUrl());
        image.setSortOrder(nextOrder);
        image.setWidth(processed.width());
        image.setHeight(processed.height());

        try {
            PropertyImage saved = propertyImageRepository.save(image);
            return PropertyImageDto.from(saved);
        } catch (RuntimeException ex) {
            try {
                mediaStorage.delete(stored.provider(), stored.storageKey());
            } catch (RuntimeException ignored) {
                // Melhor esforço de limpeza se a persistência falhar
            }
            throw ex;
        }
    }

    @Transactional
    public List<PropertyImageDto> reorderImages(UUID propertyId, List<UUID> imageIds) {
        requireAgencyProperty(propertyId);
        List<PropertyImage> existing = propertyImageRepository.findByProperty_IdOrderBySortOrderAscIdAsc(propertyId);
        if (existing.size() != imageIds.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Lista de imagens inválida para reordenação");
        }
        Map<UUID, PropertyImage> byId = new HashMap<>();
        for (PropertyImage img : existing) {
            byId.put(img.getId(), img);
        }
        for (int i = 0; i < imageIds.size(); i++) {
            PropertyImage img = byId.get(imageIds.get(i));
            if (img == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Imagem não pertence a este imóvel");
            }
            img.setSortOrder(i);
        }
        propertyImageRepository.saveAll(existing);
        return propertyImageRepository.findByProperty_IdOrderBySortOrderAscIdAsc(propertyId)
                .stream()
                .map(PropertyImageDto::from)
                .toList();
    }

    @Transactional
    public void deleteImage(UUID propertyId, UUID imageId) {
        Property property = requireAgencyProperty(propertyId);
        PropertyImage image = propertyImageRepository.findByIdAndProperty_Id(imageId, property.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Foto não encontrada"));
        String provider = image.getStorageProvider();
        String storageKey = image.getStorageKey();
        property.getImages().remove(image);
        if (propertyImageBlobRepository.existsById(image.getId())) {
            propertyImageBlobRepository.deleteById(image.getId());
        }
        propertyImageRepository.delete(image);
        mediaStorage.delete(provider, storageKey);
    }

    private Property requireAgencyProperty(UUID id) {
        UUID agencyId = StaffSession.agencyId();
        return propertyRepository.findByIdAndAgency_Id(id, agencyId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Imóvel não encontrado"));
    }

    private static void applyRequest(PropertyRequest req, Property p) {
        if ((req.latitude() == null) != (req.longitude() == null)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Informe latitude e longitude juntas ou deixe ambas em branco");
        }
        boolean forSale = req.transactionTypes() != null
                && req.transactionTypes().contains(Property.TransactionType.SALE);
        boolean forRent = req.transactionTypes() != null
                && req.transactionTypes().contains(Property.TransactionType.RENT);
        if (!forSale && !forRent) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Selecione pelo menos um tipo de negócio (venda ou aluguel)");
        }
        if (forSale && (req.salePrice() == null || req.salePrice().compareTo(BigDecimal.ZERO) <= 0)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o valor da venda");
        }
        if (forRent && (req.rentPrice() == null || req.rentPrice().compareTo(BigDecimal.ZERO) <= 0)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o valor do aluguel");
        }

        p.setTitle(Texts.clean(req.title()));
        p.setDescription(Texts.clean(req.description()));
        p.setForSale(forSale);
        p.setSalePrice(forSale ? req.salePrice() : null);
        p.setForRent(forRent);
        p.setRentPrice(forRent ? req.rentPrice() : null);
        p.setPropertyType(req.propertyType());
        p.setAreaM2(req.areaM2());
        p.setBedrooms(req.bedrooms());
        p.setBathrooms(req.bathrooms());
        p.setParkingSpaces(req.parkingSpaces());
        p.setStreet(Texts.clean(req.street()));
        p.setNumber(Texts.clean(req.number()));
        p.setNeighborhood(Texts.clean(req.neighborhood()));
        p.setCity(Texts.clean(req.city()));
        p.setState(Texts.upper(req.state()));
        p.setZipCode(Texts.clean(req.zipCode()));
        p.setLatitude(req.latitude());
        p.setLongitude(req.longitude());
    }
}
