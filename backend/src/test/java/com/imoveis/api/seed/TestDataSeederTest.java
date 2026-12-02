package com.imoveis.api.seed;

import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.imoveis.api.repository.AgencyLogoRepository;
import com.imoveis.api.repository.AgencyRepository;
import com.imoveis.api.repository.PropertyRepository;
import com.imoveis.api.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class TestDataSeederTest {

    @Autowired
    private TestDataSeeder seeder;

    @Autowired
    private AgencyRepository agencyRepository;

    @Autowired
    private AgencyLogoRepository agencyLogoRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PropertyRepository propertyRepository;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void seedsIdempotentlyAndExposesWorkingDemoData() throws Exception {
        assertEquals(2, agencyRepository.count());
        assertEquals(2, agencyLogoRepository.count());
        assertEquals(3, userRepository.count());
        assertEquals(9, propertyRepository.count());

        // Execução repetida não deve duplicar dados
        seeder.run(new DefaultApplicationArguments());
        assertEquals(2, agencyRepository.count());
        assertEquals(3, userRepository.count());
        assertEquals(9, propertyRepository.count());

        // Vitrine pública da Aurora mostra os 5 imóveis ativos (ignora o rascunho inativo)
        MvcResult publicResult = mockMvc.perform(get("/api/public/agencies/aurora-imoveis/properties"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(5)))
                .andReturn();

        // Filtros por Venda (4) e Aluguel (3) incluem os imóveis com ambas as modalidades
        mockMvc.perform(get("/api/public/agencies/aurora-imoveis/properties")
                        .param("transactionType", "SALE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(4)));

        mockMvc.perform(get("/api/public/agencies/aurora-imoveis/properties")
                        .param("transactionType", "RENT"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(3)));

        String coverUrl = objectMapper.readTree(publicResult.getResponse().getContentAsByteArray())
                .path("content").get(0).path("coverImageUrl").asText();

        mockMvc.perform(get(coverUrl))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_JPEG));

        mockMvc.perform(get("/api/media/agencies/mar-azul/logo"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_JPEG));

        // Login com usuário seedado e consulta ao summary
        MvcResult login = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"admin@aurora.test","password":"teste123"}
                                """))
                .andExpect(status().isOk())
                .andReturn();

        String token = objectMapper.readTree(login.getResponse().getContentAsByteArray())
                .path("token").asText();

        mockMvc.perform(get("/api/agency/summary")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalProperties").value(6))
                .andExpect(jsonPath("$.activeProperties").value(5))
                .andExpect(jsonPath("$.forSale").value(4))
                .andExpect(jsonPath("$.forRent").value(3))
                .andExpect(jsonPath("$.teamCount").value(2));
    }
}
