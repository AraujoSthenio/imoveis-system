package com.imoveis.api.media;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.imoveis.api.repository.AgencyLogoRepository;
import com.imoveis.api.repository.MediaBlobRepository;
import com.imoveis.api.repository.PropertyImageBlobRepository;
import com.sun.net.httpserver.HttpServer;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
class CloudinaryIntegrationFlowTest {

    private static HttpServer mockCloudinary;
    private static final List<String> destroyedKeys = new ArrayList<>();
    private static final AtomicInteger uploadCounter = new AtomicInteger();

    @DynamicPropertySource
    static void registerCloudinaryProps(DynamicPropertyRegistry registry) throws IOException {
        mockCloudinary = HttpServer.create(new InetSocketAddress(0), 0);
        mockCloudinary.createContext("/v1_1/test-cloud/image/upload", exchange -> {
            int seq = uploadCounter.incrementAndGet();
            String publicId = "imoveis/uploads/asset-" + seq;
            String secureUrl = "https://res.cloudinary.com/test-cloud/image/upload/v" + seq + "/" + publicId + ".jpg";
            byte[] json = ("{\"public_id\":\"" + publicId + "\",\"secure_url\":\"" + secureUrl + "\"}")
                    .getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, json.length);
            exchange.getResponseBody().write(json);
            exchange.close();
        });
        mockCloudinary.createContext("/v1_1/test-cloud/image/destroy", exchange -> {
            String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
            destroyedKeys.add(body);
            byte[] json = "{\"result\":\"ok\"}".getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, json.length);
            exchange.getResponseBody().write(json);
            exchange.close();
        });
        mockCloudinary.start();

        int port = mockCloudinary.getAddress().getPort();
        registry.add("app.media.provider", () -> "cloudinary");
        registry.add("app.media.cloudinary.cloud-name", () -> "test-cloud");
        registry.add("app.media.cloudinary.api-key", () -> "test-key");
        registry.add("app.media.cloudinary.api-secret", () -> "test-secret");
        registry.add("app.media.cloudinary.api-base-url", () -> "http://localhost:" + port + "/v1_1");
    }

    @AfterAll
    static void stopServer() {
        if (mockCloudinary != null) {
            mockCloudinary.stop(0);
        }
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private MediaBlobRepository mediaBlobRepository;

    @Autowired
    private PropertyImageBlobRepository propertyImageBlobRepository;

    @Autowired
    private AgencyLogoRepository agencyLogoRepository;

    @Test
    void storesAndDeletesPropertyImagesAndLogosInCloudinaryWithoutDatabaseBlobs() throws Exception {
        MvcResult setup = mockMvc.perform(post("/api/setup/agencies")
                        .header("X-Setup-Key", "local-setup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "slug": "cloud-imoveis",
                                  "agencyName": "Cloud Imóveis",
                                  "ownerName": "Ana Cloud",
                                  "ownerEmail": "ana@cloud.test",
                                  "ownerPassword": "secret123"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();

        JsonNode setupJson = objectMapper.readTree(setup.getResponse().getContentAsByteArray());
        String token = setupJson.path("token").asText();
        UUID agencyId = UUID.fromString(setupJson.path("agency").path("id").asText());

        // 1. Upload de logotipo vai para Cloudinary e não grava BYTEA no banco
        MockMultipartFile logoFile = new MockMultipartFile("file", "logo.png", "image/png", createPngBytes(200, 200));
        mockMvc.perform(multipart("/api/agency/logo")
                        .file(logoFile)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.logoUrl")
                        .value("https://res.cloudinary.com/test-cloud/image/upload/v1/imoveis/uploads/asset-1.jpg"));

        var savedLogo = agencyLogoRepository.findById(agencyId).orElseThrow();
        assertEquals("cloudinary", savedLogo.getStorageProvider());
        assertNull(savedLogo.getData());

        mockMvc.perform(get("/api/media/agencies/cloud-imoveis/logo"))
                .andExpect(status().isFound())
                .andExpect(header().string("Location",
                        "https://res.cloudinary.com/test-cloud/image/upload/v1/imoveis/uploads/asset-1.jpg"));

        // 2. Cria imóvel e envia foto para Cloudinary
        MvcResult prop = mockMvc.perform(post("/api/agency/properties")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Casa na Nuvem",
                                  "transactionTypes": ["SALE"],
                                  "salePrice": 750000,
                                  "propertyType": "HOUSE"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();

        String propertyId = objectMapper.readTree(prop.getResponse().getContentAsByteArray()).path("id").asText();

        MockMultipartFile photo = new MockMultipartFile("file", "casa.png", "image/png", createPngBytes(640, 480));
        MvcResult imgRes = mockMvc.perform(multipart("/api/agency/properties/{id}/images", propertyId)
                        .file(photo)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.url")
                        .value("https://res.cloudinary.com/test-cloud/image/upload/v2/imoveis/uploads/asset-2.jpg"))
                .andReturn();

        String imageId = objectMapper.readTree(imgRes.getResponse().getContentAsByteArray()).path("id").asText();

        assertEquals(0, mediaBlobRepository.count());
        assertEquals(0, propertyImageBlobRepository.count());

        mockMvc.perform(get("/api/public/agencies/cloud-imoveis/properties"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].coverImageUrl")
                        .value("https://res.cloudinary.com/test-cloud/image/upload/v2/imoveis/uploads/asset-2.jpg"));

        mockMvc.perform(get("/api/media/properties/{imageId}", imageId))
                .andExpect(status().isFound())
                .andExpect(header().string("Location",
                        "https://res.cloudinary.com/test-cloud/image/upload/v2/imoveis/uploads/asset-2.jpg"));

        // 3. Exclusão de foto e logo aciona destroy no Cloudinary
        mockMvc.perform(delete("/api/agency/properties/{id}/images/{imgId}", propertyId, imageId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isNoContent());

        mockMvc.perform(delete("/api/agency/logo")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        assertEquals(2, destroyedKeys.size());
    }

    private static byte[] createPngBytes(int width, int height) throws Exception {
        BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = image.createGraphics();
        g.setColor(new Color(29, 78, 216));
        g.fillRect(0, 0, width, height);
        g.dispose();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(image, "png", out);
        return out.toByteArray();
    }
}
