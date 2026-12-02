-- Permite que um imóvel tenha 1 ou mais tipos de negócio (venda e/ou aluguel) com valores próprios.

ALTER TABLE properties
    ADD COLUMN for_sale BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN for_rent BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN sale_price NUMERIC(14, 2),
    ADD COLUMN rent_price NUMERIC(14, 2);

UPDATE properties
SET for_sale   = (transaction_type = 'SALE'),
    sale_price = CASE WHEN transaction_type = 'SALE' THEN price ELSE NULL END,
    for_rent   = (transaction_type = 'RENT'),
    rent_price = CASE WHEN transaction_type = 'RENT' THEN price ELSE NULL END;

ALTER TABLE properties
    ADD CONSTRAINT chk_properties_transaction_modes CHECK (
        (for_sale OR for_rent)
            AND (NOT for_sale OR (sale_price IS NOT NULL AND sale_price > 0))
            AND (NOT for_rent OR (rent_price IS NOT NULL AND rent_price > 0))
    );

DROP INDEX IF EXISTS idx_properties_transaction_type;
DROP INDEX IF EXISTS idx_properties_agency_transaction;

ALTER TABLE properties
    DROP COLUMN transaction_type,
    DROP COLUMN price;

CREATE INDEX idx_properties_agency_modes ON properties (agency_id, active, for_sale, for_rent);
