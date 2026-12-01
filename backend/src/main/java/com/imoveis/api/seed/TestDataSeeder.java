package com.imoveis.api.seed;

import com.imoveis.api.domain.Agency;
import com.imoveis.api.domain.AgencyLogo;
import com.imoveis.api.domain.Property;
import com.imoveis.api.domain.PropertyImage;
import com.imoveis.api.domain.PropertyImageBlob;
import com.imoveis.api.domain.User;
import com.imoveis.api.repository.AgencyLogoRepository;
import com.imoveis.api.repository.AgencyRepository;
import com.imoveis.api.repository.PropertyImageBlobRepository;
import com.imoveis.api.repository.PropertyImageRepository;
import com.imoveis.api.repository.PropertyRepository;
import com.imoveis.api.repository.UserRepository;
import com.imoveis.api.service.ImageProcessor;
import java.awt.Color;
import java.awt.GradientPaint;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.math.BigDecimal;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Carga inicial de dados para testes e homologação.
 * Ativada somente nos perfis dev/homolog/test com app.seed-enabled=true.
 */
@Component
@Profile({"dev", "homolog", "test"})
@ConditionalOnProperty(name = "app.seed-enabled", havingValue = "true")
@RequiredArgsConstructor
@Slf4j
public class TestDataSeeder implements ApplicationRunner {

    private final AgencyRepository agencyRepository;
    private final AgencyLogoRepository agencyLogoRepository;
    private final UserRepository userRepository;
    private final PropertyRepository propertyRepository;
    private final PropertyImageRepository propertyImageRepository;
    private final PropertyImageBlobRepository propertyImageBlobRepository;
    private final PasswordEncoder passwordEncoder;
    private final ImageProcessor imageProcessor;
    private final TransactionTemplate transactionTemplate;

    @Override
    public void run(ApplicationArguments args) {
        transactionTemplate.executeWithoutResult(status -> {
            if (agencyRepository.count() > 0) {
                log.info("Carga inicial ignorada: já existem imobiliárias cadastradas.");
                return;
            }
            seedAurora();
            seedMarAzul();
            log.info("Carga inicial de testes aplicada com sucesso (2 imobiliárias, 3 usuários, 9 imóveis).");
        });
    }

    private void seedAurora() {
        Agency aurora = new Agency();
        aurora.setSlug("aurora-imoveis");
        aurora.setName("Aurora Imóveis");
        aurora.setTagline("Curadoria de imóveis residenciais e comerciais");
        aurora.setEmail("contato@aurora.test");
        aurora.setPhone("(11) 3040-1000");
        aurora.setWhatsapp("11999991000");
        aurora.setStreet("Rua dos Pinheiros");
        aurora.setNumber("450");
        aurora.setNeighborhood("Pinheiros");
        aurora.setCity("São Paulo");
        aurora.setState("SP");
        aurora.setZipCode("05422-001");
        aurora.setThemePrimary("#0f766e");
        aurora.setThemeAccent("#c2410c");
        aurora.setThemeSurface("#f6f3ee");
        aurora.setThemeInk("#1c1917");
        aurora.setThemeFont(Agency.Font.SANS);
        aurora.setThemeRadius(Agency.Radius.SOFT);
        aurora.setActive(true);
        aurora = agencyRepository.save(aurora);

        saveLogo(aurora, new Color(15, 118, 110), new Color(194, 65, 12));

        User owner = saveUser(aurora, "Mariana Silva", "admin@aurora.test", "teste123", User.Role.OWNER);
        User agent = saveUser(aurora, "Lucas Ferreira", "corretor@aurora.test", "teste123", User.Role.AGENT);

        Property garden = createProperty(aurora, owner, "Apartamento Garden em Pinheiros",
                "Amplo garden com área externa privativa, cozinha integrada e acabamento em madeira.",
                new BigDecimal("1250000.00"), Property.TransactionType.SALE, Property.PropertyType.APARTMENT,
                new BigDecimal("118.00"), 3, 3, 2,
                "Rua Teodoro Sampaio", "1020", "Pinheiros", "São Paulo", "SP", "05406-050",
                new BigDecimal("-23.566500"), new BigDecimal("-46.691400"), true);
        addSamplePhotos(garden, List.of(
                new Palette(new Color(15, 118, 110), new Color(20, 184, 166)),
                new Palette(new Color(194, 65, 12), new Color(245, 158, 11)),
                new Palette(new Color(51, 65, 85), new Color(100, 116, 139))
        ));

        Property duplex = createProperty(aurora, agent, "Cobertura Duplex Vista Parque",
                "Cobertura iluminada próximo ao Ibirapuera com terraço gourmet e vista panorâmica.",
                new BigDecimal("2480000.00"), Property.TransactionType.SALE, Property.PropertyType.APARTMENT,
                new BigDecimal("210.00"), 4, 4, 3,
                "Av. República do Líbano", "880", "Moema", "São Paulo", "SP", "04502-001",
                new BigDecimal("-23.587400"), new BigDecimal("-46.657600"), true);
        addSamplePhotos(duplex, List.of(
                new Palette(new Color(30, 58, 138), new Color(59, 130, 246)),
                new Palette(new Color(15, 118, 110), new Color(45, 212, 191))
        ));

        Property commercial = createProperty(aurora, agent, "Conjunto Comercial Faria Lima",
                "Laje corporativa pronta para ocupação com 2 salas de reunião e recepção.",
                new BigDecimal("9500.00"), Property.TransactionType.RENT, Property.PropertyType.COMMERCIAL,
                new BigDecimal("145.00"), 0, 2, 3,
                "Av. Brigadeiro Faria Lima", "2355", "Jardim Paulistano", "São Paulo", "SP", "01452-000",
                new BigDecimal("-23.575200"), new BigDecimal("-46.687300"), true);
        addSamplePhotos(commercial, List.of(
                new Palette(new Color(55, 65, 81), new Color(156, 163, 175)),
                new Palette(new Color(17, 94, 89), new Color(94, 234, 212))
        ));

        Property house = createProperty(aurora, owner, "Casa de Vila Reformada",
                "Casa charmosa em vila fechada com quintal arborizado e home office.",
                new BigDecimal("6800.00"), Property.TransactionType.RENT, Property.PropertyType.HOUSE,
                new BigDecimal("160.00"), 3, 3, 2,
                "Rua Harmonia", "310", "Vila Madalena", "São Paulo", "SP", "05435-000",
                null, null, true);
        addSamplePhotos(house, List.of(
                new Palette(new Color(180, 83, 9), new Color(251, 191, 36))
        ));

        Property land = createProperty(aurora, owner, "Terreno Urbano em Alto de Pinheiros",
                "Lote plano com frente de 14 metros em rua residencial arborizada.",
                new BigDecimal("1850000.00"), Property.TransactionType.SALE, Property.PropertyType.LAND,
                new BigDecimal("420.00"), null, null, null,
                "Av. Pedroso de Morais", "1900", "Alto de Pinheiros", "São Paulo", "SP", "05420-003",
                null, null, true);
        addSamplePhotos(land, List.of(
                new Palette(new Color(22, 101, 52), new Color(74, 222, 128))
        ));

        createProperty(aurora, agent, "Studio Mobiliado (Rascunho Inativo)",
                "Imóvel desativado para validar filtro de status no painel administrativo.",
                new BigDecimal("3400.00"), Property.TransactionType.RENT, Property.PropertyType.APARTMENT,
                new BigDecimal("38.00"), 1, 1, 0,
                "Rua Augusta", "1500", "Consolação", "São Paulo", "SP", "01304-001",
                null, null, false);
    }

    private void seedMarAzul() {
        Agency marAzul = new Agency();
        marAzul.setSlug("mar-azul");
        marAzul.setName("Mar Azul Imóveis");
        marAzul.setTagline("Especialistas no litoral catarinense");
        marAzul.setEmail("contato@marazul.test");
        marAzul.setPhone("(48) 3282-2000");
        marAzul.setWhatsapp("48999992000");
        marAzul.setStreet("Av. dos Búzios");
        marAzul.setNumber("1200");
        marAzul.setNeighborhood("Jurerê");
        marAzul.setCity("Florianópolis");
        marAzul.setState("SC");
        marAzul.setZipCode("88053-300");
        marAzul.setThemePrimary("#1d4ed8");
        marAzul.setThemeAccent("#0284c7");
        marAzul.setThemeSurface("#f0f9ff");
        marAzul.setThemeInk("#0f172a");
        marAzul.setThemeFont(Agency.Font.SERIF);
        marAzul.setThemeRadius(Agency.Radius.PILL);
        marAzul.setActive(true);
        marAzul = agencyRepository.save(marAzul);

        saveLogo(marAzul, new Color(29, 78, 216), new Color(14, 165, 233));

        User owner = saveUser(marAzul, "Rafael Costa", "admin@marazul.test", "teste123", User.Role.OWNER);

        Property beachHouse = createProperty(marAzul, owner, "Casa Pé na Areia em Jurerê",
                "Residência contemporânea a poucos passos do mar com piscina aquecida e deck.",
                new BigDecimal("4600000.00"), Property.TransactionType.SALE, Property.PropertyType.HOUSE,
                new BigDecimal("340.00"), 4, 5, 4,
                "Av. dos Merlins", "400", "Jurerê", "Florianópolis", "SC", "88053-370",
                new BigDecimal("-27.438900"), new BigDecimal("-48.498600"), true);
        addSamplePhotos(beachHouse, List.of(
                new Palette(new Color(29, 78, 216), new Color(56, 189, 248)),
                new Palette(new Color(3, 105, 161), new Color(125, 211, 252)),
                new Palette(new Color(14, 116, 144), new Color(34, 211, 238))
        ));

        Property seaApt = createProperty(marAzul, owner, "Apartamento Vista Mar Beira-Mar",
                "Varanda com vista para a baía norte, duas suítes e condomínio completo.",
                new BigDecimal("7200.00"), Property.TransactionType.RENT, Property.PropertyType.APARTMENT,
                new BigDecimal("110.00"), 2, 2, 2,
                "Av. Jornalista Rubens de Arruda Ramos", "2100", "Centro", "Florianópolis", "SC", "88015-702",
                new BigDecimal("-27.584400"), new BigDecimal("-48.545300"), true);
        addSamplePhotos(seaApt, List.of(
                new Palette(new Color(30, 64, 175), new Color(96, 165, 250)),
                new Palette(new Color(15, 23, 42), new Color(71, 85, 105))
        ));

        Property office = createProperty(marAzul, owner, "Sala Térrea Comercial Centro",
                "Excelente visibilidade para clínica, escritório ou showroom.",
                new BigDecimal("4100.00"), Property.TransactionType.RENT, Property.PropertyType.COMMERCIAL,
                new BigDecimal("75.00"), 0, 1, 1,
                "Rua Bocaiúva", "1950", "Centro", "Florianópolis", "SC", "88015-902",
                null, null, true);
        addSamplePhotos(office, List.of(
                new Palette(new Color(71, 85, 105), new Color(148, 163, 184))
        ));
    }

    private User saveUser(Agency agency, String name, String email, String rawPassword, User.Role role) {
        User user = new User();
        user.setAgency(agency);
        user.setName(name);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setRole(role);
        user.setUpdatedBy("seed");
        return userRepository.save(user);
    }

    private Property createProperty(
            Agency agency,
            User owner,
            String title,
            String description,
            BigDecimal price,
            Property.TransactionType transactionType,
            Property.PropertyType propertyType,
            BigDecimal areaM2,
            Integer bedrooms,
            Integer bathrooms,
            Integer parkingSpaces,
            String street,
            String number,
            String neighborhood,
            String city,
            String state,
            String zipCode,
            BigDecimal latitude,
            BigDecimal longitude,
            boolean active) {
        Property p = new Property();
        p.setAgency(agency);
        p.setOwner(owner);
        p.setTitle(title);
        p.setDescription(description);
        p.setPrice(price);
        p.setTransactionType(transactionType);
        p.setPropertyType(propertyType);
        p.setAreaM2(areaM2);
        p.setBedrooms(bedrooms);
        p.setBathrooms(bathrooms);
        p.setParkingSpaces(parkingSpaces);
        p.setStreet(street);
        p.setNumber(number);
        p.setNeighborhood(neighborhood);
        p.setCity(city);
        p.setState(state);
        p.setZipCode(zipCode);
        p.setLatitude(latitude);
        p.setLongitude(longitude);
        p.setActive(active);
        p.setUpdatedBy("seed");
        return propertyRepository.save(p);
    }

    private void saveLogo(Agency agency, Color primary, Color accent) {
        BufferedImage img = new BufferedImage(320, 320, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        try {
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g.setPaint(new GradientPaint(0, 0, primary, 320, 320, accent));
            g.fillRect(0, 0, 320, 320);

            g.setColor(new Color(255, 255, 255, 235));
            int[] roofX = {64, 160, 256};
            int[] roofY = {152, 72, 152};
            g.fillPolygon(roofX, roofY, 3);
            g.fillRect(92, 150, 136, 102);

            g.setColor(primary);
            g.fillRect(140, 190, 40, 62);
        } finally {
            g.dispose();
        }
        ImageProcessor.Processed processed = imageProcessor.process(img, 512);
        AgencyLogo logo = new AgencyLogo();
        logo.setAgency(agency);
        logo.setContentType("image/jpeg");
        logo.setData(processed.bytes());
        logo.setWidth(processed.width());
        logo.setHeight(processed.height());
        agencyLogoRepository.save(logo);
    }

    private void addSamplePhotos(Property property, List<Palette> palettes) {
        for (int i = 0; i < palettes.size(); i++) {
            Palette palette = palettes.get(i);
            BufferedImage img = renderPropertyIllustration(palette.start(), palette.end(), i);
            ImageProcessor.Processed processed = imageProcessor.process(img, 1200);

            PropertyImage meta = new PropertyImage();
            meta.setProperty(property);
            meta.setContentType("image/jpeg");
            meta.setSortOrder(i);
            meta.setWidth(processed.width());
            meta.setHeight(processed.height());
            meta.setUpdatedBy("seed");
            PropertyImage savedMeta = propertyImageRepository.save(meta);

            PropertyImageBlob blob = new PropertyImageBlob();
            blob.setId(savedMeta.getId());
            blob.setData(processed.bytes());
            propertyImageBlobRepository.save(blob);
        }
    }

    private record Palette(Color start, Color end) {
    }

    private static BufferedImage renderPropertyIllustration(Color start, Color end, int variant) {
        int w = 960;
        int h = 640;
        BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        try {
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g.setPaint(new GradientPaint(0, 0, start, w, h, end));
            g.fillRect(0, 0, w, h);

            g.setColor(new Color(255, 255, 255, 40));
            g.fillOval(680 - variant * 40, 70, 180, 180);

            g.setColor(new Color(15, 23, 42, 65));
            g.fillRect(0, 470, w, 170);

            g.setColor(new Color(255, 255, 255, 220));
            if (variant % 2 == 0) {
                int[] roofX = {240, 480, 720};
                int[] roofY = {290, 150, 290};
                g.fillPolygon(roofX, roofY, 3);
                g.fillRect(290, 290, 380, 180);
                g.setColor(start);
                g.fillRect(445, 360, 70, 110);
                g.fillRect(335, 330, 75, 65);
                g.fillRect(550, 330, 75, 65);
            } else {
                g.fillRect(260, 140, 200, 330);
                g.fillRect(490, 210, 210, 260);
                g.setColor(start);
                for (int row = 0; row < 4; row++) {
                    g.fillRect(295, 175 + row * 65, 50, 40);
                    g.fillRect(375, 175 + row * 65, 50, 40);
                }
                for (int row = 0; row < 3; row++) {
                    g.fillRect(525, 245 + row * 65, 55, 40);
                    g.fillRect(610, 245 + row * 65, 55, 40);
                }
            }
        } finally {
            g.dispose();
        }
        return img;
    }
}
