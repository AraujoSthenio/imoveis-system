package com.imoveis.api.media;

import java.util.Optional;

/**
 * Contrato agnóstico de armazenamento de mídia.
 * Permite trocar de provedor (Cloudinary, S3, Cloudflare R2, banco) sem alterar regras de negócio.
 */
public interface MediaStorage {

    String providerName();

    StoredMedia upload(UploadRequest request);

    void delete(String storageKey);

    default Optional<byte[]> read(String storageKey) {
        return Optional.empty();
    }

    record UploadRequest(
            byte[] data,
            String contentType,
            String folder,
            String preferredId,
            boolean overwrite
    ) {
    }

    record StoredMedia(
            String provider,
            String storageKey,
            String publicUrl
    ) {
    }
}
