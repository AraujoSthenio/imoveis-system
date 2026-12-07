package com.imoveis.api.media;

import com.imoveis.api.domain.MediaBlob;
import com.imoveis.api.repository.MediaBlobRepository;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Implementação local em banco de dados usada em testes automatizados
 * ou quando {@code app.media.provider=database}.
 */
@Service
@RequiredArgsConstructor
public class DatabaseMediaStorage implements MediaStorage {

    public static final String PROVIDER = "database";

    private final MediaBlobRepository mediaBlobRepository;

    @Override
    public String providerName() {
        return PROVIDER;
    }

    @Override
    @Transactional
    public StoredMedia upload(UploadRequest request) {
        String id = (request.preferredId() == null || request.preferredId().isBlank())
                ? UUID.randomUUID().toString()
                : request.preferredId().trim();
        String cleanFolder = request.folder() == null ? "" : request.folder().replaceAll("^/+|/+$", "");
        String storageKey = cleanFolder.isEmpty() ? id : cleanFolder + "/" + id;

        MediaBlob blob = mediaBlobRepository.findById(storageKey).orElseGet(() -> {
            MediaBlob created = new MediaBlob();
            created.setStorageKey(storageKey);
            return created;
        });
        blob.setContentType(request.contentType() == null ? "image/jpeg" : request.contentType());
        blob.setData(request.data());
        mediaBlobRepository.save(blob);

        return new StoredMedia(PROVIDER, storageKey, null);
    }

    @Override
    @Transactional
    public void delete(String storageKey) {
        if (mediaBlobRepository.existsById(storageKey)) {
            mediaBlobRepository.deleteById(storageKey);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<byte[]> read(String storageKey) {
        return mediaBlobRepository.findById(storageKey).map(MediaBlob::getData);
    }
}
