ALTER TABLE `users` ADD COLUMN `phone` VARCHAR(40) NULL;

CREATE TABLE `visit_photos` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `sync_id` VARCHAR(100) NOT NULL,
  `visit_id` INTEGER NULL,
  `user_id` INTEGER NOT NULL,
  `content` MEDIUMBLOB NOT NULL,
  `content_type` VARCHAR(60) NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `visit_photos_sync_id_key` (`sync_id`),
  INDEX `visit_photos_visit_id_idx` (`visit_id`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
