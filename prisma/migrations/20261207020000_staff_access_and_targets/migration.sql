ALTER TABLE `users`
  ADD COLUMN `active` BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN `access` JSON NULL,
  ADD COLUMN `sessionVersion` INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN `inviteDigest` CHAR(64) NULL,
  ADD COLUMN `inviteExpires` DATETIME(3) NULL,
  ADD UNIQUE INDEX `users_inviteDigest_key` (`inviteDigest`);

ALTER TABLE `crm_mfa` ADD COLUMN `autoEnroll` BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE `crm_profile_photos` (
  `userId` INTEGER NOT NULL,
  `content` MEDIUMBLOB NOT NULL,
  PRIMARY KEY (`userId`),
  CONSTRAINT `crm_profile_photos_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `targets`
  ADD COLUMN `category` ENUM('LEGACY', 'PACKAGES', 'ROUTERS', 'SME') NOT NULL DEFAULT 'LEGACY',
  ADD UNIQUE INDEX `targets_user_id_month_year_category_key` (`user_id`, `month`, `year`, `category`);
ALTER TABLE `targets` DROP INDEX `targets_user_id_month_year_key`;

INSERT IGNORE INTO `roles` (`name`) VALUES ('Manager'), ('Director'), ('Supervisor'), ('Sales Agent');

ALTER TABLE `knowledge_base` ADD COLUMN `storage_key` VARCHAR(191) NULL;
