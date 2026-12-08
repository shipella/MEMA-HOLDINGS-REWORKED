-- Additive commerce tables. Existing survey invoices and legacy data are untouched.
CREATE TABLE `catalogue_entries` (
  `id` VARCHAR(100) NOT NULL,
  `slug` VARCHAR(140) NOT NULL,
  `nameEn` VARCHAR(180) NOT NULL,
  `nameSw` VARCHAR(180) NOT NULL DEFAULT '',
  `description` TEXT NOT NULL,
  `category` VARCHAR(20) NOT NULL,
  `kind` VARCHAR(20) NOT NULL,
  `billingPeriod` VARCHAR(20) NOT NULL,
  `price` DECIMAL(18,2) NOT NULL,
  `imageUrl` VARCHAR(300) NOT NULL,
  `specs` JSON NOT NULL,
  `network` VARCHAR(20) NOT NULL,
  `speedMbps` INTEGER NOT NULL DEFAULT 0,
  `stock` INTEGER NULL,
  `inStock` BOOLEAN NOT NULL DEFAULT true,
  `published` BOOLEAN NOT NULL DEFAULT false,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `catalogue_entries_slug_key` (`slug`),
  INDEX `catalogue_entries_published_kind_idx` (`published`,`kind`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `sales_invoices` (
  `id` VARCHAR(191) NOT NULL,
  `number` VARCHAR(191) NOT NULL,
  `orderId` INTEGER NULL,
  `customerName` VARCHAR(200) NOT NULL,
  `customerPhone` VARCHAR(191) NOT NULL,
  `customerEmail` VARCHAR(191) NOT NULL DEFAULT '',
  `customerAddress` TEXT NOT NULL DEFAULT '',
  `issuer` JSON NOT NULL,
  `lines` JSON NOT NULL,
  `subtotal` DECIMAL(18,2) NOT NULL,
  `discount` DECIMAL(18,2) NOT NULL DEFAULT 0,
  `total` DECIMAL(18,2) NOT NULL,
  `paid` DECIMAL(18,2) NOT NULL DEFAULT 0,
  `version` INTEGER NOT NULL DEFAULT 0,
  `status` VARCHAR(191) NOT NULL DEFAULT 'ISSUED',
  `due` VARCHAR(191) NOT NULL DEFAULT 'On receipt',
  `notes` TEXT NOT NULL DEFAULT '',
  `createdBy` INTEGER NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `sales_invoices_number_key` (`number`),
  UNIQUE INDEX `sales_invoices_orderId_key` (`orderId`),
  INDEX `sales_invoices_createdBy_createdAt_idx` (`createdBy`,`createdAt`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `sale_payments` (
  `id` VARCHAR(191) NOT NULL,
  `invoiceId` VARCHAR(191) NOT NULL,
  `amount` DECIMAL(18,2) NOT NULL,
  `reference` VARCHAR(191) NOT NULL,
  `method` VARCHAR(191) NOT NULL,
  `recordedBy` INTEGER NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `sale_payments_reference_key` (`reference`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `lipa_applications` (
  `id` VARCHAR(191) NOT NULL,
  `businessType` VARCHAR(191) NOT NULL,
  `businessName` VARCHAR(200) NOT NULL,
  `phone` VARCHAR(191) NOT NULL,
  `details` JSON NOT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'NEW',
  `reviewNote` TEXT NOT NULL DEFAULT '',
  `reviewedBy` INTEGER NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  INDEX `lipa_applications_status_createdAt_idx` (`status`,`createdAt`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `media_assets` (
  `id` VARCHAR(191) NOT NULL,
  `storageKey` VARCHAR(191) NOT NULL,
  `originalName` VARCHAR(191) NOT NULL,
  `mime` VARCHAR(191) NOT NULL,
  `bytes` INTEGER NOT NULL,
  `publicImage` BOOLEAN NOT NULL DEFAULT false,
  `documentType` VARCHAR(191) NULL,
  `applicationId` VARCHAR(191) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `media_assets_storageKey_key` (`storageKey`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `sales_invoices` ADD CONSTRAINT `sales_invoices_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `orders`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `sale_payments` ADD CONSTRAINT `sale_payments_invoiceId_fkey` FOREIGN KEY (`invoiceId`) REFERENCES `sales_invoices`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `media_assets` ADD CONSTRAINT `media_assets_applicationId_fkey` FOREIGN KEY (`applicationId`) REFERENCES `lipa_applications`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
