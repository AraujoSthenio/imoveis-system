package com.imoveis.api;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
class MultiTenantApiIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void fullMultiTenantLifecycleSecurityAndMediaIsolation() throws Exception {
        // 1. Rotas protegidas exigem login e setup exige chave válida
        mockMvc.perform(get("/api/agency/summary"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/setup/agencies")
                        .header("X-Setup-Key", "wrong-key")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(setupBody("norte-imoveis", "Norte Imóveis", "owner.norte@test.com")))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/setup/agencies")
                        .header("X-Setup-Key", "local-setup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(setupBody("painel", "Reservado", "reservado@test.com")))
                .andExpect(status().isBadRequest());

        // 2. Cria duas imobiliárias distintas
        String ownerNorteToken = setupAgencyAndGetToken("norte-imoveis", "Norte Imóveis", "owner.norte@test.com");
        String ownerSulToken = setupAgencyAndGetToken("sul-imoveis", "Sul Imóveis", "owner.sul@test.com");

        // 3. Login e /api/auth/me
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"owner.norte@test.com","password":"wrongpass"}
                                """))
                .andExpect(status().isUnauthorized());

        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"owner.norte@test.com","password":"secret123"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.agency.slug").value("norte-imoveis"))
                .andReturn();

        String loginToken = readJson(loginResult).path("token").asText();

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + loginToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("OWNER"))
                .andExpect(jsonPath("$.agency.slug").value("norte-imoveis"));

        // 4. Cria corretor (AGENT) e valida RBAC (AGENT não altera marca/equipe)
        mockMvc.perform(post("/api/agency/users")
                        .header("Authorization", "Bearer " + ownerNorteToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Corretor A","email":"agent.norte@test.com","password":"secret123","role":"AGENT"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("AGENT"));

        MvcResult agentLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"agent.norte@test.com","password":"secret123"}
                                """))
                .andExpect(status().isOk())
                .andReturn();
        String agentToken = readJson(agentLogin).path("token").asText();

        mockMvc.perform(put("/api/agency/profile")
                        .header("Authorization", "Bearer " + agentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Hack"}
                                """))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/agency/users")
                        .header("Authorization", "Bearer " + agentToken))
                .andExpect(status().isForbidden());

        // 5. OWNER atualiza tema e envia logotipo
        mockMvc.perform(put("/api/agency/profile")
                        .header("Authorization", "Bearer " + ownerNorteToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name":"Norte Imóveis Premium",
                                  "tagline":"Casas e apartamentos selecionados",
                                  "city":"Curitiba",
                                  "state":"pr",
                                  "themePrimary":"#1d4ed8",
                                  "themeAccent":"#ea580c",
                                  "themeSurface":"#f8fafc",
                                  "themeInk":"#0f172a",
                                  "themeFont":"SERIF",
                                  "themeRadius":"PILL"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.state").value("PR"))
                .andExpect(jsonPath("$.theme.font").value("SERIF"));

        MockMultipartFile logoFile = new MockMultipartFile("file", "logo.png", "image/png", createPngBytes(200, 200));
        mockMvc.perform(multipart("/api/agency/logo")
                        .file(logoFile)
                        .header("Authorization", "Bearer " + ownerNorteToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.logoUrl").value("/api/media/agencies/norte-imoveis/logo"));

        mockMvc.perform(get("/api/media/agencies/norte-imoveis/logo"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_JPEG));

        // 6. Valida constraint de coordenadas, regras de valor por modalidade e cria imóvel pelo AGENT
        mockMvc.perform(post("/api/agency/properties")
                        .header("Authorization", "Bearer " + agentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title":"Casa incompleta",
                                  "salePrice":350000,
                                  "transactionTypes":["SALE"],
                                  "propertyType":"HOUSE",
                                  "latitude":-25.4284
                                }
                                """))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/agency/properties")
                        .header("Authorization", "Bearer " + agentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title":"Sem valor de aluguel",
                                  "salePrice":350000,
                                  "transactionTypes":["SALE","RENT"],
                                  "propertyType":"HOUSE"
                                }
                                """))
                .andExpect(status().isBadRequest());

        MvcResult propResult = mockMvc.perform(post("/api/agency/properties")
                        .header("Authorization", "Bearer " + agentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title":"Apartamento Batel",
                                  "description":"3 suítes com varanda",
                                  "salePrice":890000,
                                  "transactionTypes":["SALE"],
                                  "propertyType":"APARTMENT",
                                  "areaM2":125.5,
                                  "bedrooms":3,
                                  "bathrooms":4,
                                  "parkingSpaces":2,
                                  "neighborhood":"Batel",
                                  "city":"Curitiba",
                                  "state":"pr",
                                  "latitude":-25.4411,
                                  "longitude":-49.2816
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.state").value("PR"))
                .andExpect(jsonPath("$.transactionTypes", hasSize(1)))
                .andExpect(jsonPath("$.salePrice").value(890000))
                .andReturn();

        String propertyId = readJson(propResult).path("id").asText();

        // Atualiza para Venda + Aluguel com dois valores distintos
        mockMvc.perform(put("/api/agency/properties/{id}", propertyId)
                        .header("Authorization", "Bearer " + agentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title":"Apartamento Batel",
                                  "description":"3 suítes com varanda",
                                  "salePrice":890000,
                                  "rentPrice":4500,
                                  "transactionTypes":["SALE","RENT"],
                                  "propertyType":"APARTMENT",
                                  "areaM2":125.5,
                                  "bedrooms":3,
                                  "bathrooms":4,
                                  "parkingSpaces":2,
                                  "neighborhood":"Batel",
                                  "city":"Curitiba",
                                  "state":"pr",
                                  "latitude":-25.4411,
                                  "longitude":-49.2816
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transactionTypes", hasSize(2)))
                .andExpect(jsonPath("$.salePrice").value(890000))
                .andExpect(jsonPath("$.rentPrice").value(4500));

        // 7. Upload e reordenação de 2 fotos
        MockMultipartFile photo1 = new MockMultipartFile("file", "p1.png", "image/png", createPngBytes(800, 600));
        MockMultipartFile photo2 = new MockMultipartFile("file", "p2.png", "image/png", createPngBytes(800, 600));

        String img1Id = readJson(mockMvc.perform(multipart("/api/agency/properties/{id}/images", propertyId)
                        .file(photo1)
                        .header("Authorization", "Bearer " + agentToken))
                .andExpect(status().isCreated())
                .andReturn()).path("id").asText();

        String img2Id = readJson(mockMvc.perform(multipart("/api/agency/properties/{id}/images", propertyId)
                        .file(photo2)
                        .header("Authorization", "Bearer " + agentToken))
                .andExpect(status().isCreated())
                .andReturn()).path("id").asText();

        mockMvc.perform(patch("/api/agency/properties/{id}/images/reorder", propertyId)
                        .header("Authorization", "Bearer " + agentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"imageIds\":[\"" + img2Id + "\",\"" + img1Id + "\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(img2Id))
                .andExpect(jsonPath("$[0].sortOrder").value(0));

        // 8. Isolamento entre tenants: Sul Imóveis não acessa nem altera imóvel da Norte Imóveis
        mockMvc.perform(get("/api/agency/properties/{id}", propertyId)
                        .header("Authorization", "Bearer " + ownerSulToken))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/agency/properties/{id}", propertyId)
                        .header("Authorization", "Bearer " + ownerSulToken))
                .andExpect(status().isNotFound());

        // 9. Vitrine pública lista apenas imóveis ativos da imobiliária solicitada
        mockMvc.perform(get("/api/public/agencies"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].slug", hasItem("norte-imoveis")))
                .andExpect(jsonPath("$[*].slug", hasItem("sul-imoveis")));

        mockMvc.perform(get("/api/public/agencies/norte-imoveis/properties")
                        .param("city", "curitiba")
                        .param("transactionType", "SALE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.content[0].salePrice").value(890000))
                .andExpect(jsonPath("$.content[0].rentPrice").value(4500))
                .andExpect(jsonPath("$.content[0].coverImageUrl").value("/api/media/properties/" + img2Id));

        mockMvc.perform(get("/api/public/agencies/norte-imoveis/properties")
                        .param("transactionType", "RENT")
                        .param("maxPrice", "5000"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)));

        mockMvc.perform(get("/api/public/agencies/sul-imoveis/properties"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(0)));

        mockMvc.perform(get("/api/media/properties/{imageId}", img2Id))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_JPEG));

        // 10. Soft delete remove imóvel e mídia da vitrine pública
        mockMvc.perform(delete("/api/agency/properties/{id}", propertyId)
                        .header("Authorization", "Bearer " + ownerNorteToken))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/public/agencies/norte-imoveis/properties/{id}", propertyId))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/media/properties/{imageId}", img2Id))
                .andExpect(status().isNotFound());

        // 11. Summary da agência e remoção de logo
        mockMvc.perform(get("/api/agency/summary")
                        .header("Authorization", "Bearer " + ownerNorteToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalProperties").value(1))
                .andExpect(jsonPath("$.activeProperties").value(0))
                .andExpect(jsonPath("$.teamCount").value(2));

        mockMvc.perform(delete("/api/agency/logo")
                        .header("Authorization", "Bearer " + ownerNorteToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.logoUrl", nullValue()));

        mockMvc.perform(get("/api/media/agencies/norte-imoveis/logo"))
                .andExpect(status().isNotFound());
    }

    private String setupAgencyAndGetToken(String slug, String name, String email) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/setup/agencies")
                        .header("X-Setup-Key", "local-setup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(setupBody(slug, name, email)))
                .andExpect(status().isCreated())
                .andReturn();
        return readJson(result).path("token").asText();
    }

    private JsonNode readJson(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsByteArray());
    }

    private static String setupBody(String slug, String name, String email) {
        return """
                {
                  "slug": "%s",
                  "agencyName": "%s",
                  "tagline": "Vitrine de testes",
                  "ownerName": "Dono %s",
                  "ownerEmail": "%s",
                  "ownerPassword": "secret123"
                }
                """.formatted(slug, name, name, email);
    }

    private static byte[] createPngBytes(int width, int height) throws Exception {
        BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = image.createGraphics();
        g.setColor(new Color(15, 118, 110));
        g.fillRect(0, 0, width, height);
        g.dispose();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(image, "png", out);
        return out.toByteArray();
    }
}
