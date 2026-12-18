-- AI work-plan settings (API keys stored encrypted at rest).

CREATE TABLE `ai_settings` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `gemini_key_enc` TEXT NULL,
  `places_key_enc` TEXT NULL,
  `enabled` BOOLEAN NOT NULL DEFAULT true,
  `updated_by_id` INTEGER NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
