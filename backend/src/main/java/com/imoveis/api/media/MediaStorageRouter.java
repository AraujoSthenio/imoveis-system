package com.imoveis.api.media;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

/**
 * Roteia uploads para o provedor ativo configurado em {@code app.media.provider}
 * e direciona leitura/remoção para o provedor registrado no item de mídia.
 */
@Service
public class MediaStorageRouter {

    private final Map<String, MediaStorage> providers;
    private final MediaStorage activeProvider;

    public MediaStorageRouter(List<MediaStorage> storages, MediaProperties properties) {
        this.providers = storages.stream()
                .collect(Collectors.toMap(
                        s -> s.providerName().toLowerCase(),
                        Function.identity()
                ));
        String target = properties.provider();
        this.activeProvider = this.providers.get(target);
        if (this.activeProvider == null) {
            throw new IllegalStateException(
                    "Provedor de mídia desconhecido ou não habilitado: '" + target
                            + "'. Disponíveis: " + this.providers.keySet());
        }
    }

    public String activeProviderName() {
        return activeProvider.providerName();
    }

    public MediaStorage.StoredMedia upload(MediaStorage.UploadRequest request) {
        return activeProvider.upload(request);
    }

    public void delete(String providerName, String storageKey) {
        if (storageKey == null || storageKey.isBlank()) {
            return;
        }
        MediaStorage storage = resolve(providerName);
        if (storage != null) {
            storage.delete(storageKey);
        }
    }

    public Optional<byte[]> read(String providerName, String storageKey) {
        if (storageKey == null || storageKey.isBlank()) {
            return Optional.empty();
        }
        MediaStorage storage = resolve(providerName);
        return storage == null ? Optional.empty() : storage.read(storageKey);
    }

    private MediaStorage resolve(String providerName) {
        if (providerName == null || providerName.isBlank()) {
            return activeProvider;
        }
        return providers.get(providerName.trim().toLowerCase());
    }
}
