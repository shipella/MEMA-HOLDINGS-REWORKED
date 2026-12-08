CREATE TABLE `crm_mfa` (
    `userId` INTEGER NOT NULL,
    `secret` VARCHAR(191) NOT NULL,
    `generation` CHAR(36) NOT NULL,
    `setupDigest` CHAR(64) NULL,
    `setupExpires` DATETIME(3) NULL,
    `enabled` BOOLEAN NOT NULL DEFAULT false,
    `lastCounter` INTEGER NOT NULL DEFAULT 0,
    `revision` INTEGER NOT NULL DEFAULT 0,
    `recovery` JSON NOT NULL,
    PRIMARY KEY (`userId`),
    CONSTRAINT `crm_mfa_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
