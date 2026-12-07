package com.imoveis.api.media;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
@ConditionalOnProperty(name = "app.media.provider", havingValue = "cloudinary", matchIfMissing = true)
@Slf4j
public class CloudinaryMediaStorage implements MediaStorage {

    public static final String PROVIDER = "cloudinary";

    private final MediaProperties.ResolvedCredentials credentials;
    private final String baseFolder;
    private final String apiBaseUrl;
    private final ObjectMapper json;
    private final HttpClient httpClient;

    @Autowired
    public CloudinaryMediaStorage(MediaProperties properties, ObjectMapper json) {
        this(properties, json, HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build());
    }

    CloudinaryMediaStorage(MediaProperties properties, ObjectMapper json, HttpClient httpClient) {
        this.credentials = properties.cloudinary().resolveCredentials();
        this.baseFolder = properties.cloudinary().folder();
        this.apiBaseUrl = properties.cloudinary().apiBaseUrl();
        this.json = json;
        this.httpClient = httpClient;
    }

    @Override
    public String providerName() {
        return PROVIDER;
    }

    @Override
    public StoredMedia upload(UploadRequest request) {
        String folder = buildFolder(request.folder());
        String publicId = sanitizeSegment(request.preferredId());
        String timestamp = String.valueOf(Instant.now().getEpochSecond());

        TreeMap<String, String> signedParams = new TreeMap<>();
        signedParams.put("folder", folder);
        if (request.overwrite()) {
            signedParams.put("invalidate", "true");
            signedParams.put("overwrite", "true");
        }
        signedParams.put("public_id", publicId);
        signedParams.put("timestamp", timestamp);

        String signature = sign(signedParams, credentials.apiSecret());
        String boundary = "----ImoveisCloudinary" + UUID.randomUUID().toString().replace("-", "");

        byte[] multipartBody = buildMultipartBody(boundary, signedParams, signature, request);

        HttpRequest httpRequest = HttpRequest.newBuilder()
                .uri(URI.create(apiBaseUrl + "/" + credentials.cloudName() + "/image/upload"))
                .timeout(Duration.ofSeconds(30))
                .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                .POST(HttpRequest.BodyPublishers.ofByteArray(multipartBody))
                .build();

        HttpResponse<String> response = send(httpRequest, "enviar imagem");
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            log.error("Erro ao enviar imagem para Cloudinary (status {}): {}", response.statusCode(), response.body());
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Não foi possível armazenar a imagem no Cloudinary");
        }

        JsonNode payload = parseJson(response.body());
        String returnedKey = payload.path("public_id").asText("");
        String secureUrl = payload.path("secure_url").asText("");
        if (secureUrl.isBlank()) {
            secureUrl = payload.path("url").asText("");
        }
        if (returnedKey.isBlank() || secureUrl.isBlank()) {
            log.error("Resposta inesperada do Cloudinary no upload: {}", response.body());
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Resposta inválida do Cloudinary ao armazenar imagem");
        }
        return new StoredMedia(PROVIDER, returnedKey, secureUrl);
    }

    @Override
    public void delete(String storageKey) {
        String timestamp = String.valueOf(Instant.now().getEpochSecond());
        TreeMap<String, String> signedParams = new TreeMap<>();
        signedParams.put("invalidate", "true");
        signedParams.put("public_id", storageKey);
        signedParams.put("timestamp", timestamp);

        String signature = sign(signedParams, credentials.apiSecret());

        TreeMap<String, String> formParams = new TreeMap<>(signedParams);
        formParams.put("api_key", credentials.apiKey());
        formParams.put("signature", signature);

        String formBody = encodeForm(formParams);

        HttpRequest httpRequest = HttpRequest.newBuilder()
                .uri(URI.create(apiBaseUrl + "/" + credentials.cloudName() + "/image/destroy"))
                .timeout(Duration.ofSeconds(20))
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString(formBody, StandardCharsets.UTF_8))
                .build();

        HttpResponse<String> response = send(httpRequest, "remover imagem");
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            log.warn("Falha ao remover imagem '{}' do Cloudinary (status {}): {}",
                    storageKey, response.statusCode(), response.body());
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Não foi possível remover a imagem do Cloudinary");
        }
    }

    private HttpResponse<String> send(HttpRequest request, String action) {
        try {
            return httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Operação interrompida ao " + action);
        } catch (IOException ex) {
            log.error("Falha de comunicação com Cloudinary ao {}", action, ex);
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Falha de comunicação ao " + action + " no Cloudinary");
        }
    }

    private JsonNode parseJson(String body) {
        try {
            return json.readTree(body);
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Resposta JSON inválida do Cloudinary");
        }
    }

    private String buildFolder(String relativeFolder) {
        String cleanRelative = relativeFolder == null ? "" : relativeFolder.replaceAll("^/+|/+$", "");
        if (cleanRelative.isEmpty()) {
            return baseFolder;
        }
        return baseFolder + "/" + cleanRelative;
    }

    private static String sanitizeSegment(String value) {
        if (value == null || value.isBlank()) {
            return UUID.randomUUID().toString();
        }
        return value.trim().replaceAll("[^a-zA-Z0-9_-]", "-");
    }

    private byte[] buildMultipartBody(
            String boundary,
            Map<String, String> signedParams,
            String signature,
            UploadRequest request) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try {
            for (Map.Entry<String, String> entry : signedParams.entrySet()) {
                writeTextField(out, boundary, entry.getKey(), entry.getValue());
            }
            writeTextField(out, boundary, "api_key", credentials.apiKey());
            writeTextField(out, boundary, "signature", signature);

            String mime = (request.contentType() == null || request.contentType().isBlank())
                    ? "image/jpeg"
                    : request.contentType();
            out.write(("--" + boundary + "\r\n").getBytes(StandardCharsets.UTF_8));
            out.write(("Content-Disposition: form-data; name=\"file\"; filename=\"image.jpg\"\r\n").getBytes(StandardCharsets.UTF_8));
            out.write(("Content-Type: " + mime + "\r\n\r\n").getBytes(StandardCharsets.UTF_8));
            out.write(request.data());
            out.write(("\r\n--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8));
            return out.toByteArray();
        } catch (IOException ex) {
            throw new IllegalStateException("Erro ao montar requisição multipart", ex);
        }
    }

    private static void writeTextField(ByteArrayOutputStream out, String boundary, String name, String value)
            throws IOException {
        out.write(("--" + boundary + "\r\n").getBytes(StandardCharsets.UTF_8));
        out.write(("Content-Disposition: form-data; name=\"" + name + "\"\r\n\r\n").getBytes(StandardCharsets.UTF_8));
        out.write(value.getBytes(StandardCharsets.UTF_8));
        out.write("\r\n".getBytes(StandardCharsets.UTF_8));
    }

    private static String encodeForm(Map<String, String> params) {
        StringBuilder sb = new StringBuilder();
        for (Map.Entry<String, String> entry : params.entrySet()) {
            if (!sb.isEmpty()) {
                sb.append('&');
            }
            sb.append(URLEncoder.encode(entry.getKey(), StandardCharsets.UTF_8));
            sb.append('=');
            sb.append(URLEncoder.encode(entry.getValue(), StandardCharsets.UTF_8));
        }
        return sb.toString();
    }

    static String sign(TreeMap<String, String> sortedParams, String apiSecret) {
        StringBuilder payload = new StringBuilder();
        for (Map.Entry<String, String> entry : sortedParams.entrySet()) {
            if (entry.getValue() == null || entry.getValue().isBlank()) {
                continue;
            }
            if (!payload.isEmpty()) {
                payload.append('&');
            }
            payload.append(entry.getKey()).append('=').append(entry.getValue());
        }
        payload.append(apiSecret);
        try {
            MessageDigest sha1 = MessageDigest.getInstance("SHA-1");
            byte[] digest = sha1.digest(payload.toString().getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("Algoritmo SHA-1 indisponível", ex);
        }
    }
}
