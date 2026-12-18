-- RTM field force: territories, outlets, attendance, visits, GPS pings,
-- commission configuration/ledger, Lipa import batches, mobile sessions.

CREATE TABLE `territories` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `region` VARCHAR(120) NULL,
  `supervisor_id` INTEGER NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `territories_name_key`(`name`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `outlets` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(200) NOT NULL,
  `type` VARCHAR(40) NOT NULL DEFAULT 'SHOP',
  `phone` VARCHAR(40) NULL,
  `region` VARCHAR(120) NULL,
  `city` VARCHAR(120) NULL,
  `address` VARCHAR(500) NULL,
  `lat` DOUBLE NULL,
  `lng` DOUBLE NULL,
  `merchant_code` VARCHAR(40) NULL,
  `till_number` VARCHAR(40) NULL,
  `assigned_user_id` INTEGER NULL,
  `territory_id` INTEGER NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
  `source` VARCHAR(20) NOT NULL DEFAULT 'MANUAL',
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `outlets_merchant_code_key`(`merchant_code`),
  INDEX `outlets_assigned_user_id_status_idx`(`assigned_user_id`, `status`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `attendance_days` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `user_id` INTEGER NOT NULL,
  `date` DATE NOT NULL,
  `check_in_at` DATETIME(3) NULL,
  `check_in_lat` DOUBLE NULL,
  `check_in_lng` DOUBLE NULL,
  `check_out_at` DATETIME(3) NULL,
  `check_out_lat` DOUBLE NULL,
  `check_out_lng` DOUBLE NULL,
  `selfie_taken` BOOLEAN NOT NULL DEFAULT false,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `attendance_days_user_id_date_key`(`user_id`, `date`),
  INDEX `attendance_days_date_idx`(`date`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `visits` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `sync_id` VARCHAR(64) NOT NULL,
  `user_id` INTEGER NOT NULL,
  `outlet_id` INTEGER NULL,
  `product_line` VARCHAR(20) NOT NULL DEFAULT 'GENERAL',
  `outcome` VARCHAR(60) NOT NULL,
  `check_in_at` DATETIME(3) NOT NULL,
  `check_out_at` DATETIME(3) NULL,
  `lat` DOUBLE NULL,
  `lng` DOUBLE NULL,
  `package_ref` VARCHAR(100) NULL,
  `package_name` VARCHAR(200) NULL,
  `sale_amount` DECIMAL(18, 2) NULL,
  `notes` TEXT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `visits_sync_id_key`(`sync_id`),
  INDEX `visits_user_id_check_in_at_idx`(`user_id`, `check_in_at`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `gps_pings` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `sync_id` VARCHAR(64) NOT NULL,
  `user_id` INTEGER NOT NULL,
  `lat` DOUBLE NOT NULL,
  `lng` DOUBLE NOT NULL,
  `accuracy` DOUBLE NULL,
  `captured_at` DATETIME(3) NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `gps_pings_sync_id_key`(`sync_id`),
  INDEX `gps_pings_user_id_captured_at_idx`(`user_id`, `captured_at`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `commission_configs` (
  `key` VARCHAR(80) NOT NULL,
  `value` JSON NOT NULL,
  `label` VARCHAR(200) NULL,
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `commission_ledgers` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `user_id` INTEGER NOT NULL,
  `line` VARCHAR(20) NOT NULL,
  `type` VARCHAR(40) NOT NULL,
  `amount` DECIMAL(18, 2) NOT NULL,
  `base_amount` DECIMAL(18, 2) NULL,
  `period_month` INTEGER NOT NULL,
  `period_year` INTEGER NOT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'ESTIMATED',
  `reference_type` VARCHAR(40) NULL,
  `reference_id` VARCHAR(100) NULL,
  `idempotency_key` VARCHAR(160) NOT NULL,
  `note` TEXT NULL,
  `visit_id` INTEGER NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `commission_ledgers_idempotency_key_key`(`idempotency_key`),
  INDEX `commission_ledgers_user_id_period_year_period_month_idx`(`user_id`, `period_year`, `period_month`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `lipa_import_batches` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `month` INTEGER NOT NULL,
  `year` INTEGER NOT NULL,
  `file_name` VARCHAR(200) NOT NULL,
  `total_rows` INTEGER NOT NULL DEFAULT 0,
  `qualified_rows` INTEGER NOT NULL DEFAULT 0,
  `hvc_rows` INTEGER NOT NULL DEFAULT 0,
  `agent_count` INTEGER NOT NULL DEFAULT 0,
  `status` VARCHAR(20) NOT NULL DEFAULT 'IMPORTED',
  `imported_by_id` INTEGER NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX `lipa_import_batches_year_month_idx`(`year`, `month`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `mobile_sessions` (
  `id` CHAR(36) NOT NULL,
  `user_id` INTEGER NOT NULL,
  `refresh_token_hash` CHAR(64) NOT NULL,
  `device_name` VARCHAR(120) NULL,
  `expires_at` DATETIME(3) NOT NULL,
  `revoked_at` DATETIME(3) NULL,
  `last_used_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `mobile_sessions_refresh_token_hash_key`(`refresh_token_hash`),
  INDEX `mobile_sessions_user_id_expires_at_idx`(`user_id`, `expires_at`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `territories` ADD CONSTRAINT `territories_supervisor_id_fkey` FOREIGN KEY (`supervisor_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `outlets` ADD CONSTRAINT `outlets_assigned_user_id_fkey` FOREIGN KEY (`assigned_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `outlets` ADD CONSTRAINT `outlets_territory_id_fkey` FOREIGN KEY (`territory_id`) REFERENCES `territories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `attendance_days` ADD CONSTRAINT `attendance_days_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `visits` ADD CONSTRAINT `visits_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `visits` ADD CONSTRAINT `visits_outlet_id_fkey` FOREIGN KEY (`outlet_id`) REFERENCES `outlets`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `gps_pings` ADD CONSTRAINT `gps_pings_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `commission_ledgers` ADD CONSTRAINT `commission_ledgers_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `commission_ledgers` ADD CONSTRAINT `commission_ledgers_visit_id_fkey` FOREIGN KEY (`visit_id`) REFERENCES `visits`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `lipa_import_batches` ADD CONSTRAINT `lipa_import_batches_imported_by_id_fkey` FOREIGN KEY (`imported_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `mobile_sessions` ADD CONSTRAINT `mobile_sessions_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
