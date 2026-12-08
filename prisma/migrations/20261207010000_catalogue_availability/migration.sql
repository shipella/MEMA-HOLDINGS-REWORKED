ALTER TABLE `catalogue_entries`
    ADD COLUMN `availabilityOverride` ENUM('OUT_OF_STOCK', 'UNAVAILABLE') NULL;

UPDATE `catalogue_entries`
SET `availabilityOverride` = CASE WHEN `kind` = 'PLAN' THEN 'UNAVAILABLE' ELSE 'OUT_OF_STOCK' END
WHERE `inStock` = false;
