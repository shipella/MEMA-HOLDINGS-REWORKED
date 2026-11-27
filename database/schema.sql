-- ============================================================================
-- MEMA Holdings — Canonical MySQL schema (T2).
-- Vanilla PHP + PDO. ENGINE=InnoDB, utf8mb4 everywhere.
-- Merges: mema-crm/database/schema.sql (CRM legacy) + prisma/schema.prisma
--         (User/Lead/Order/Package/Settings) + website CMS tables.
-- Business-critical legacy preserved at backup/2026-10-01/ (T1).
-- Import:  mysql -u root -p < database/schema.sql
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `mema_crm`
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `mema_crm`;

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
SET FOREIGN_KEY_CHECKS = 0;

-- ── Users (staff / CRM operators; password_hash via password_hash()) ────────
CREATE TABLE IF NOT EXISTS `users` (
  `id`            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`          VARCHAR(100) NOT NULL,
  `email`         VARCHAR(191) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `phone`         VARCHAR(30) NULL,
  `role`          ENUM('admin','staff','customer') NOT NULL DEFAULT 'staff',
  `status`        ENUM('active','inactive') NOT NULL DEFAULT 'active',
  `remember_token` VARCHAR(100) NULL,
  `created_at`    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`),
  KEY `idx_users_role` (`role`),
  KEY `idx_users_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Admins (separate gate for /admin; password_hash only, never plain) ──────
CREATE TABLE IF NOT EXISTS `admins` (
  `id`            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`          VARCHAR(100) NOT NULL,
  `email`         VARCHAR(191) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role`          VARCHAR(50) NOT NULL DEFAULT 'superadmin',
  `is_active`     TINYINT(1) NOT NULL DEFAULT 1,
  `last_login_at` TIMESTAMP NULL,
  `created_at`    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admins_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Catalogue categories (fwa / fibre / sme / m2m / lipa / agri / ...) ──────
CREATE TABLE IF NOT EXISTS `categories` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`        VARCHAR(120) NOT NULL,
  `slug`        VARCHAR(191) NOT NULL,
  `description` TEXT NULL,
  `image`       VARCHAR(255) NULL,
  `sort_order`  INT NOT NULL DEFAULT 0,
  `is_active`   TINYINT(1) NOT NULL DEFAULT 1,
  `created_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_categories_slug` (`slug`),
  KEY `idx_categories_active` (`is_active`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Products (routers, SME bundles, M2M packs, fibre tiers, M-Kulima goods) ──
-- price NULL = "Contact us" (unverified / seasonal, e.g. M-Kulima farm-gate).
-- old_price NULL except genuine markdowns (no fake SALE).
CREATE TABLE IF NOT EXISTS `products` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `category_id` INT UNSIGNED NULL,
  `name`        VARCHAR(191) NOT NULL,
  `slug`        VARCHAR(191) NOT NULL,
  `short_desc`  VARCHAR(255) NULL,
  `description` TEXT NULL,
  `price`       DECIMAL(12,2) NULL,
  `old_price`   DECIMAL(12,2) NULL,
  `currency`    VARCHAR(10) NOT NULL DEFAULT 'TSh',
  `image`       VARCHAR(255) NULL,
  `gallery`     JSON NULL,
  `badge`       ENUM('NEW','POPULAR','FEATURED','BUSINESS','PROMOTION') NULL,
  `status`      ENUM('active','inactive','draft') NOT NULL DEFAULT 'active',
  `featured`    TINYINT(1) NOT NULL DEFAULT 0,
  `sort_order`  INT NOT NULL DEFAULT 0,
  `meta_title`  VARCHAR(191) NULL,
  `meta_desc`   VARCHAR(255) NULL,
  `created_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_products_slug` (`slug`),
  KEY `idx_products_category` (`category_id`),
  KEY `idx_products_status` (`status`, `featured`, `sort_order`),
  KEY `idx_products_badge` (`badge`),
  CONSTRAINT `fk_products_category`
    FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Product gallery images ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `product_images` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id` INT UNSIGNED NOT NULL,
  `image_path` VARCHAR(255) NOT NULL,
  `alt`        VARCHAR(191) NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_product_images_product` (`product_id`, `sort_order`),
  CONSTRAINT `fk_product_images_product`
    FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Services (connectivity, M2M platform, Lipa onboarding, M-Kulima trade) ──
CREATE TABLE IF NOT EXISTS `services` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`        VARCHAR(191) NOT NULL,
  `slug`        VARCHAR(191) NOT NULL,
  `short_desc`  VARCHAR(255) NULL,
  `description` MEDIUMTEXT NULL,
  `icon`        VARCHAR(100) NULL,
  `image`       VARCHAR(255) NULL,
  `price`       DECIMAL(12,2) NULL COMMENT 'NULL = Contact us',
  `status`      ENUM('active','inactive','draft') NOT NULL DEFAULT 'active',
  `featured`    TINYINT(1) NOT NULL DEFAULT 0,
  `sort_order`  INT NOT NULL DEFAULT 0,
  `created_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_services_slug` (`slug`),
  KEY `idx_services_status` (`status`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `service_features` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `service_id` INT UNSIGNED NOT NULL,
  `title`      VARCHAR(191) NOT NULL,
  `description` TEXT NULL,
  `icon`       VARCHAR(100) NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_service_features_service` (`service_id`, `sort_order`),
  CONSTRAINT `fk_service_features_service`
    FOREIGN KEY (`service_id`) REFERENCES `services` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Hero slides (homepage carousel) ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `hero_slides` (
  `id`               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `background_image` VARCHAR(255) NULL,
  `eyebrow`          VARCHAR(191) NULL,
  `headline`         VARCHAR(255) NOT NULL,
  `description`      TEXT NULL,
  `primary_label`    VARCHAR(120) NULL,
  `primary_url`      VARCHAR(255) NULL,
  `secondary_label`  VARCHAR(120) NULL,
  `secondary_url`    VARCHAR(255) NULL,
  `sort_order`       INT NOT NULL DEFAULT 0,
  `is_active`        TINYINT(1) NOT NULL DEFAULT 1,
  `created_at`       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_hero_active` (`is_active`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Homepage sections (why_mema, promo banner, partner strip, ...) ──────────
CREATE TABLE IF NOT EXISTS `homepage_sections` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `section_key` VARCHAR(100) NOT NULL,
  `title`       VARCHAR(255) NULL,
  `subtitle`    VARCHAR(255) NULL,
  `body`        MEDIUMTEXT NULL,
  `content`     JSON NULL COMMENT 'Structured items, e.g. Why-MEMA cards',
  `sort_order`  INT NOT NULL DEFAULT 0,
  `is_active`   TINYINT(1) NOT NULL DEFAULT 1,
  `created_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_homepage_sections_key` (`section_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Customers (website + CRM shared) ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `customers` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`       VARCHAR(150) NOT NULL,
  `phone`      VARCHAR(30) NOT NULL,
  `email`      VARCHAR(191) NULL,
  `company`    VARCHAR(191) NULL,
  `location`   VARCHAR(255) NULL,
  `notes`      TEXT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_customers_phone` (`phone`),
  KEY `idx_customers_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Leads (website capture; source defaults to WEBSITE) ─────────────────────
CREATE TABLE IF NOT EXISTS `leads` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`        VARCHAR(150) NOT NULL,
  `phone`       VARCHAR(30) NOT NULL,
  `email`       VARCHAR(191) NULL,
  `company`     VARCHAR(191) NULL,
  `location`    VARCHAR(255) NULL,
  `package`     VARCHAR(191) NULL,
  `message`     TEXT NULL,
  `source`      VARCHAR(50) NOT NULL DEFAULT 'WEBSITE',
  `status`      ENUM('New','Contacted','In Progress','Qualified','Closed Won','Closed Lost') NOT NULL DEFAULT 'New',
  `service_id`  INT UNSIGNED NULL,
  `customer_id` INT UNSIGNED NULL,
  `assigned_to` INT UNSIGNED NULL,
  `created_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_leads_status` (`status`, `created_at`),
  KEY `idx_leads_source` (`source`),
  KEY `idx_leads_service` (`service_id`),
  KEY `idx_leads_customer` (`customer_id`),
  CONSTRAINT `fk_leads_service`
    FOREIGN KEY (`service_id`) REFERENCES `services` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_leads_customer`
    FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_leads_assigned`
    FOREIGN KEY (`assigned_to`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Service requests (request-service form) ─────────────────────────────────
CREATE TABLE IF NOT EXISTS `service_requests` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`       VARCHAR(150) NOT NULL,
  `phone`      VARCHAR(30) NOT NULL,
  `email`      VARCHAR(191) NULL,
  `service_id` INT UNSIGNED NULL,
  `location`   VARCHAR(255) NULL,
  `message`    TEXT NULL,
  `status`     ENUM('New','Contacted','Scheduled','Done','Closed') NOT NULL DEFAULT 'New',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_service_requests_status` (`status`, `created_at`),
  CONSTRAINT `fk_service_requests_service`
    FOREIGN KEY (`service_id`) REFERENCES `services` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Blog ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `blog_categories` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`        VARCHAR(120) NOT NULL,
  `slug`        VARCHAR(191) NOT NULL,
  `description` TEXT NULL,
  `created_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_blog_categories_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `blog_posts` (
  `id`           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `category_id`  INT UNSIGNED NULL,
  `title`        VARCHAR(255) NOT NULL,
  `slug`         VARCHAR(191) NOT NULL,
  `author`       VARCHAR(120) NULL,
  `published_at` DATETIME NULL,
  `image`        VARCHAR(255) NULL,
  `excerpt`      TEXT NULL,
  `body`         MEDIUMTEXT NULL,
  `meta_title`   VARCHAR(191) NULL,
  `meta_desc`    VARCHAR(255) NULL,
  `status`       ENUM('draft','published') NOT NULL DEFAULT 'draft',
  `featured`     TINYINT(1) NOT NULL DEFAULT 0,
  `created_at`   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_blog_posts_slug` (`slug`),
  KEY `idx_blog_posts_status` (`status`, `published_at`),
  KEY `idx_blog_posts_category` (`category_id`),
  CONSTRAINT `fk_blog_posts_category`
    FOREIGN KEY (`category_id`) REFERENCES `blog_categories` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── FAQs ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `faqs` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `category`   VARCHAR(50) NOT NULL DEFAULT 'General'
    COMMENT 'Internet, FWA, VodaFibre, Lipa, M-Kulima, M2M, General',
  `question`   VARCHAR(255) NOT NULL,
  `answer`     TEXT NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `is_active`  TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_faqs_category` (`category`, `is_active`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Contact messages ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `contact_messages` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`       VARCHAR(150) NOT NULL,
  `phone`      VARCHAR(30) NULL,
  `email`      VARCHAR(191) NOT NULL,
  `subject`    VARCHAR(191) NULL,
  `message`    TEXT NOT NULL,
  `status`     ENUM('New','Read','Replied','Closed') NOT NULL DEFAULT 'New',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_contact_messages_status` (`status`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Settings (key/value; contact info, promos, flags) ───────────────────────
CREATE TABLE IF NOT EXISTS `settings` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `key_name`    VARCHAR(191) NOT NULL,
  `value`       TEXT NULL,
  `description` VARCHAR(255) NULL,
  `created_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_settings_key` (`key_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Media library ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `media` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `file_path`   VARCHAR(255) NOT NULL,
  `file_name`   VARCHAR(191) NULL,
  `mime_type`   VARCHAR(100) NULL,
  `size_bytes`  INT UNSIGNED NULL,
  `alt`         VARCHAR(191) NULL,
  `uploaded_by` INT UNSIGNED NULL,
  `created_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_media_uploaded` (`uploaded_by`),
  CONSTRAINT `fk_media_uploaded`
    FOREIGN KEY (`uploaded_by`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Orders + items (agri checkout / router orders; prisma-compatible) ────────
CREATE TABLE IF NOT EXISTS `orders` (
  `id`             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_number`   VARCHAR(50) NOT NULL,
  `customer_name`  VARCHAR(150) NOT NULL,
  `customer_email` VARCHAR(191) NULL,
  `customer_phone` VARCHAR(30) NOT NULL,
  `total_amount`   DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `status`         ENUM('PENDING','CONFIRMED','PROCESSING','COMPLETED','CANCELLED') NOT NULL DEFAULT 'PENDING',
  `notes`          TEXT NULL,
  `user_id`        INT UNSIGNED NULL,
  `created_at`     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_orders_number` (`order_number`),
  KEY `idx_orders_status` (`status`, `created_at`),
  CONSTRAINT `fk_orders_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `order_items` (
  `id`           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id`     INT UNSIGNED NOT NULL,
  `product_id`   INT UNSIGNED NULL,
  `package_name` VARCHAR(191) NULL,
  `quantity`     INT NOT NULL DEFAULT 1,
  `price`        DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `created_at`   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_order_items_order` (`order_id`),
  CONSTRAINT `fk_order_items_order`
    FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_order_items_product`
    FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
