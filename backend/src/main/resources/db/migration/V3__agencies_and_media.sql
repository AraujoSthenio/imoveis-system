-- Imobiliárias (cada uma é um site), vínculo dos usuários e fotos.

UPDATE users SET email = lower(email);

CREATE TABLE agencies (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug            VARCHAR(40)  NOT NULL UNIQUE,
    name            VARCHAR(80)  NOT NULL,
    tagline         VARCHAR(160),
    email           VARCHAR(120),
    phone           VARCHAR(30),
    whatsapp        VARCHAR(30),
    street          VARCHAR(150),
    number          VARCHAR(20),
    neighborhood    VARCHAR(100),
    city            VARCHAR(100),
    state           VARCHAR(2),
    zip_code        VARCHAR(12),
    theme_primary   VARCHAR(7)   NOT NULL DEFAULT '#0f766e',
    theme_accent    VARCHAR(7)   NOT NULL DEFAULT '#c2410c',
    theme_surface   VARCHAR(7)   NOT NULL DEFAULT '#f6f3ee',
    theme_ink       VARCHAR(7)   NOT NULL DEFAULT '#1c1917',
    theme_font      VARCHAR(16)  NOT NULL DEFAULT 'SANS',
    theme_radius    VARCHAR(16)  NOT NULL DEFAULT 'SOFT',
    active          BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_by      VARCHAR(120),
    version         BIGINT       NOT NULL DEFAULT 0
);

CREATE TRIGGER trg_agencies_audit
    BEFORE INSERT OR UPDATE ON agencies
    FOR EACH ROW
    EXECUTE FUNCTION audit_trigger_func();

ALTER TABLE users ADD COLUMN agency_id UUID REFERENCES agencies(id);
ALTER TABLE users ALTER COLUMN role SET DEFAULT 'AGENT';

ALTER TABLE properties ADD COLUMN agency_id UUID REFERENCES agencies(id);
ALTER TABLE properties ADD COLUMN latitude NUMERIC(9, 6);
ALTER TABLE properties ADD COLUMN longitude NUMERIC(9, 6);

ALTER TABLE properties ADD CONSTRAINT chk_properties_coordinates CHECK (
    (latitude IS NULL AND longitude IS NULL)
        OR (latitude IS NOT NULL AND longitude IS NOT NULL)
);

-- Dados que já existiam ficam numa imobiliária "principal", com os usuários como donos.
DO $$
DECLARE
    aid UUID;
BEGIN
    IF EXISTS (SELECT 1 FROM properties) OR EXISTS (SELECT 1 FROM users) THEN
        aid := gen_random_uuid();
        INSERT INTO agencies (id, slug, name, tagline)
        VALUES (aid, 'principal', 'Imobiliária', 'Encontre o imóvel certo');

        UPDATE users SET agency_id = aid, role = 'OWNER' WHERE agency_id IS NULL;
        UPDATE properties SET agency_id = aid WHERE agency_id IS NULL;
    END IF;
END $$;

ALTER TABLE users ALTER COLUMN agency_id SET NOT NULL;
ALTER TABLE properties ALTER COLUMN agency_id SET NOT NULL;

CREATE INDEX idx_users_agency ON users (agency_id);
CREATE INDEX idx_properties_agency_created ON properties (agency_id, active, created_at DESC);
CREATE INDEX idx_properties_agency_city ON properties (agency_id, lower(city));
CREATE INDEX idx_properties_agency_transaction ON properties (agency_id, transaction_type);

CREATE TABLE property_images (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id     UUID         NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    content_type    VARCHAR(40)  NOT NULL,
    sort_order      INTEGER      NOT NULL,
    width           INTEGER      NOT NULL,
    height          INTEGER      NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_by      VARCHAR(120),
    version         BIGINT       NOT NULL DEFAULT 0
);

CREATE INDEX idx_property_images_property ON property_images (property_id, sort_order);

CREATE TRIGGER trg_property_images_audit
    BEFORE INSERT OR UPDATE ON property_images
    FOR EACH ROW
    EXECUTE FUNCTION audit_trigger_func();

-- Bytes fora da listagem: a consulta pública nunca lê esta tabela.
CREATE TABLE property_image_blobs (
    id      UUID PRIMARY KEY REFERENCES property_images(id) ON DELETE CASCADE,
    data    BYTEA NOT NULL
);

CREATE TABLE agency_logos (
    agency_id     UUID PRIMARY KEY REFERENCES agencies(id) ON DELETE CASCADE,
    content_type  VARCHAR(40) NOT NULL,
    data          BYTEA       NOT NULL,
    width         INTEGER     NOT NULL,
    height        INTEGER     NOT NULL
);
