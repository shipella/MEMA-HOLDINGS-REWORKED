-- Lipa weekly reporting: batch period fields + per-merchant dedupe table.

ALTER TABLE `lipa_import_batches`
  ADD COLUMN `period_type` VARCHAR(20) NOT NULL DEFAULT 'WEEKLY',
  ADD COLUMN `week_start` DATE NULL,
  ADD COLUMN `week_end` DATE NULL;

CREATE TABLE `lipa_qualified_merchants` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `batch_id` INTEGER NOT NULL,
  `user_id` INTEGER NULL,
  `agent_name` VARCHAR(200) NOT NULL,
  `merchant_code` VARCHAR(40) NOT NULL,
  `value_amount` DECIMAL(18, 2) NULL,
  `volume` INTEGER NULL,
  `qualified` BOOLEAN NOT NULL DEFAULT false,
  `is_hvc` BOOLEAN NOT NULL DEFAULT false,
  `period_month` INTEGER NOT NULL,
  `period_year` INTEGER NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `lqm_merchant_period_key`(`merchant_code`, `period_year`, `period_month`),
  INDEX `lqm_user_period_idx`(`user_id`, `period_year`, `period_month`),
  INDEX `lqm_period_idx`(`period_year`, `period_month`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `lipa_qualified_merchants`
  ADD CONSTRAINT `lipa_qualified_merchants_batch_id_fkey`
  FOREIGN KEY (`batch_id`) REFERENCES `lipa_import_batches`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
