package com.imoveis.api.service;

import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

public final class SlugRules {

    private static final Pattern PATTERN = Pattern.compile("^[a-z0-9]+(?:-[a-z0-9]+)*$");
    private static final Set<String> RESERVED = Set.of(
            "painel", "api", "assets", "media", "setup", "auth", "public", "favicon.ico");

    private SlugRules() {
    }

    public static String normalize(String raw) {
        String slug = raw == null ? "" : raw.trim().toLowerCase(Locale.ROOT);
        if (slug.length() > 40 || RESERVED.contains(slug) || !PATTERN.matcher(slug).matches()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Endereço inválido. Use letras minúsculas, números e hífen. Exemplo: norte-imoveis");
        }
        return slug;
    }
}
