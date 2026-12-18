CREATE TABLE `agent_applications` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(254) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `phone` VARCHAR(40) NOT NULL,
  `password_hash` VARCHAR(191) NOT NULL,
  `provider` VARCHAR(20) NOT NULL DEFAULT 'PASSWORD',
  `google_sub` VARCHAR(255) NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  `reviewed_by_id` INTEGER NULL,
  `reviewed_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `agent_applications_email_key` (`email`),
  UNIQUE INDEX `agent_applications_google_sub_key` (`google_sub`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
