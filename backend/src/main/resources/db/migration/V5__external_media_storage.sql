-- Suporte a armazenamento externo de mídia (ex.: Cloudinary, S3, R2) preservando compatibilidade com dados existentes.

ALTER TABLE property_images
    ADD COLUMN storage_provider VARCHAR(30) NOT NULL DEFAULT 'database',
    ADD COLUMN storage_key      VARCHAR(255),
    ADD COLUMN url              VARCHAR(500);

UPDATE property_images
SET storage_key = id::text,
    url = '/api/media/properties/' || id::text
WHERE storage_key IS NULL;

ALTER TABLE agency_logos
    ADD COLUMN storage_provider VARCHAR(30) NOT NULL DEFAULT 'database',
    ADD COLUMN storage_key      VARCHAR(255),
    ADD COLUMN url              VARCHAR(500),
    ALTER COLUMN data DROP NOT NULL;

UPDATE agency_logos l
SET storage_key = l.agency_id::text,
    url = '/api/media/agencies/' || a.slug || '/logo'
FROM agencies a
WHERE a.id = l.agency_id AND l.storage_key IS NULL;

CREATE TABLE media_blobs (
    storage_key  VARCHAR(255) PRIMARY KEY,
    content_type VARCHAR(40)  NOT NULL,
    data         BYTEA        NOT NULL
);
