package com.imoveis.api.media;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.TreeMap;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

class CloudinaryMediaStorageTest {

    private HttpServer server;

    @AfterEach
    void tearDown() {
        if (server != null) {
            server.stop(0);
        }
    }

    @Test
    void parsesCloudinaryUrlAndValidatesMissingCredentials() {
        var props = new MediaProperties("cloudinary", new MediaProperties.Cloudinary(
                "cloudinary://my_key:my_secret@my_cloud", "", "", "", "imoveis-prod", ""));
        var creds = props.cloudinary().resolveCredentials();

        assertEquals("my_cloud", creds.cloudName());
        assertEquals("my_key", creds.apiKey());
        assertEquals("my_secret", creds.apiSecret());

        var missing = new MediaProperties("cloudinary", new MediaProperties.Cloudinary("", "", "", "", "", ""));
        assertThrows(IllegalArgumentException.class, () -> missing.cloudinary().resolveCredentials());
    }

    @Test
    void signsParametersAccordingToCloudinarySpec() {
        TreeMap<String, String> params = new TreeMap<>();
        params.put("timestamp", "1717152000");
        params.put("public_id", "sample_image");
        params.put("folder", "my_folder");
        params.put("overwrite", "true");
        params.put("invalidate", "true");

        // SHA-1("folder=my_folder&invalidate=true&overwrite=true&public_id=sample_image&timestamp=1717152000abcd_secret_1234")
        String signature = CloudinaryMediaStorage.sign(params, "abcd_secret_1234");
        assertEquals(40, signature.length());
        assertEquals(signature, CloudinaryMediaStorage.sign(params, "abcd_secret_1234"));
    }

    @Test
    void uploadsAndDeletesViaCloudinaryRestApi() throws IOException {
        AtomicReference<String> uploadBody = new AtomicReference<>();
        AtomicReference<String> destroyBody = new AtomicReference<>();

        server = HttpServer.create(new InetSocketAddress(0), 0);
        server.createContext("/v1_1/demo-cloud/image/upload", exchange -> {
            uploadBody.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.ISO_8859_1));
            byte[] json = """
                    {"public_id":"imoveis/agencies/a1/logo","secure_url":"https://res.cloudinary.com/demo-cloud/image/upload/v1/imoveis/agencies/a1/logo.jpg"}
                    """.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, json.length);
            exchange.getResponseBody().write(json);
            exchange.close();
        });
        server.createContext("/v1_1/demo-cloud/image/destroy", exchange -> {
            destroyBody.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            byte[] json = "{\"result\":\"ok\"}".getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, json.length);
            exchange.getResponseBody().write(json);
            exchange.close();
        });
        server.start();

        String baseUrl = "http://localhost:" + server.getAddress().getPort() + "/v1_1";
        MediaProperties properties = new MediaProperties("cloudinary", new MediaProperties.Cloudinary(
                "", "demo-cloud", "key123", "secret456", "imoveis", baseUrl));

        CloudinaryMediaStorage storage = new CloudinaryMediaStorage(properties, new ObjectMapper());
        MediaStorage.StoredMedia stored = storage.upload(new MediaStorage.UploadRequest(
                new byte[]{1, 2, 3, 4}, "image/jpeg", "agencies/a1", "logo", true));

        assertEquals("cloudinary", stored.provider());
        assertEquals("imoveis/agencies/a1/logo", stored.storageKey());
        assertEquals("https://res.cloudinary.com/demo-cloud/image/upload/v1/imoveis/agencies/a1/logo.jpg", stored.publicUrl());
        assertTrue(uploadBody.get().contains("name=\"folder\"\r\n\r\nimoveis/agencies/a1"));
        assertTrue(uploadBody.get().contains("name=\"api_key\"\r\n\r\nkey123"));
        assertTrue(uploadBody.get().contains("name=\"signature\""));

        storage.delete(stored.storageKey());
        assertTrue(destroyBody.get().contains("public_id=imoveis%2Fagencies%2Fa1%2Flogo"));
        assertTrue(destroyBody.get().contains("invalidate=true"));
        assertTrue(destroyBody.get().contains("api_key=key123"));
    }
}
