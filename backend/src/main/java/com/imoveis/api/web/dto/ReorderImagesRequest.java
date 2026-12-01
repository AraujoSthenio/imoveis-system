package com.imoveis.api.web.dto;

import jakarta.validation.constraints.NotEmpty;
import java.util.List;
import java.util.UUID;

public record ReorderImagesRequest(@NotEmpty List<UUID> imageIds) {}
