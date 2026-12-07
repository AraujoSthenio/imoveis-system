package com.imoveis.api.repository;

import com.imoveis.api.domain.MediaBlob;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MediaBlobRepository extends JpaRepository<MediaBlob, String> {
}
