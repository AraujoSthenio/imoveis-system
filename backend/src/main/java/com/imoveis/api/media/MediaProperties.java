package com.imoveis.api.media;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.media")
public record MediaProperties(String provider, Cloudinary cloudinary) {

    public MediaProperties {
        provider = (provider == null || provider.isBlank()) ? "cloudinary" : provider.trim().toLowerCase();
        cloudinary = cloudinary == null ? new Cloudinary("", "", "", "", "imoveis", "https://api.cloudinary.com/v1_1") : cloudinary;
    }

    public record Cloudinary(
            String url,
            String cloudName,
            String apiKey,
            String apiSecret,
            String folder,
            String apiBaseUrl
    ) {
        public Cloudinary {
            url = url == null ? "" : url.trim();
            cloudName = cloudName == null ? "" : cloudName.trim();
            apiKey = apiKey == null ? "" : apiKey.trim();
            apiSecret = apiSecret == null ? "" : apiSecret.trim();
            folder = (folder == null || folder.isBlank()) ? "imoveis" : stripSlashes(folder.trim());
            apiBaseUrl = (apiBaseUrl == null || apiBaseUrl.isBlank())
                    ? "https://api.cloudinary.com/v1_1"
                    : apiBaseUrl.trim().replaceAll("/+$", "");
        }

        public ResolvedCredentials resolveCredentials() {
            if (!url.isBlank()) {
                if (!url.toLowerCase().startsWith("cloudinary://")) {
                    throw new IllegalArgumentException(
                            "CLOUDINARY_URL inválida. Formato esperado: cloudinary://api_key:api_secret@cloud_name");
                }
                String body = url.substring("cloudinary://".length());
                int atIndex = body.lastIndexOf('@');
                int colonIndex = atIndex > 0 ? body.indexOf(':') : -1;
                if (atIndex <= 0 || colonIndex <= 0 || colonIndex >= atIndex - 1 || atIndex >= body.length() - 1) {
                    throw new IllegalArgumentException(
                            "CLOUDINARY_URL inválida. Formato esperado: cloudinary://api_key:api_secret@cloud_name");
                }
                String parsedKey = URLDecoder.decode(body.substring(0, colonIndex), StandardCharsets.UTF_8);
                String parsedSecret = URLDecoder.decode(body.substring(colonIndex + 1, atIndex), StandardCharsets.UTF_8);
                String parsedCloud = body.substring(atIndex + 1).replaceAll("/+$", "");
                if (parsedKey.isBlank() || parsedSecret.isBlank() || parsedCloud.isBlank()) {
                    throw new IllegalArgumentException(
                            "CLOUDINARY_URL inválida: informe api_key, api_secret e cloud_name");
                }
                return new ResolvedCredentials(parsedCloud, parsedKey, parsedSecret);
            }
            if (cloudName.isBlank() || apiKey.isBlank() || apiSecret.isBlank()) {
                throw new IllegalArgumentException(
                        "Defina CLOUDINARY_URL ou CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY e CLOUDINARY_API_SECRET.");
            }
            return new ResolvedCredentials(cloudName, apiKey, apiSecret);
        }

        private static String stripSlashes(String value) {
            return value.replaceAll("^/+|/+$", "");
        }
    }

    public record ResolvedCredentials(String cloudName, String apiKey, String apiSecret) {
    }
}
