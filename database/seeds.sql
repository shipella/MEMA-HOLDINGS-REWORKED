-- ============================================================================
-- MEMA Holdings — Seed data (T2). Import AFTER schema.sql:
--   mysql -u root -p mema_crm < database/seeds.sql
-- Source: lib/data/products.ts (20 PRODUCTS, 5 FIBRE tiers, 8 PACKAGES,
--         PROMOS) + hero/why-mema/faqs/settings. Idempotent via
--         INSERT ... ON DUPLICATE KEY UPDATE.
-- Rules: price NULL = "Contact us" (M-Kulima farm-gate is seasonal, hence
--        NULL); old_price ONLY where the source shows a real markdown
--        (ZTE MC888); M2M worded "Machine-to-Machine"; no fake SALE/stats.
-- ============================================================================

USE `mema_crm`;
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ── Categories ──────────────────────────────────────────────────────────────
INSERT INTO `categories` (`id`, `name`, `slug`, `description`, `sort_order`, `is_active`) VALUES
  (1, 'Fixed Wireless Access', 'fwa',   'Vodacom 4G/5G routers and unlimited FWA plans.', 10, 1),
  (2, 'VodaFibre',             'fibre', 'VodaFibre home and business fibre tiers with free router.', 20, 1),
  (3, 'SME Broadband',         'sme',   'Vodacom SME Broadband bundles for growing businesses.', 30, 1),
  (4, 'Machine-to-Machine',    'm2m',   'Machine-to-Machine SIMs, master airtime and bulk SMS.', 40, 1),
  (5, 'Lipa na M-Pesa',        'lipa',  'Lipa na M-Pesa Till numbers with free registration.', 50, 1),
  (6, 'M-Kulima Agri',         'agri',  'M-Kulima farm-gate produce, seasonal pricing on request.', 60, 1)
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `description` = VALUES(`description`);

-- ── Products: 20 canonical rows from lib/data/products.ts ───────────────────
-- FWA routers (5)
INSERT INTO `products`
  (`category_id`, `name`, `slug`, `short_desc`, `description`, `price`, `old_price`, `image`, `gallery`, `badge`, `status`, `featured`, `sort_order`) VALUES
  (1, 'Vodacom GL738 4G Router', 'vodacom-gl738-4g',
   'Budget-friendly 4G router, 32 users, up to 150 Mbps.',
   'Vodacom GL738 4G Router. Specs: 4G Router, 32 Users, Up to 150 Mbps. Bonus: Free delivery in Dar es Salaam.',
   105000.00, NULL, '/images/GL738.jpeg', JSON_ARRAY('/images/GL738.jpeg'), NULL, 'active', 0, 10),
  (1, 'ZTE K12 4G+ WiFi 6 Router', 'zte-k12-4g-plus',
   'Popular universal 4G+ CPE with WiFi 6.',
   'ZTE K12 4G+ WiFi 6 Router. Specs: Universal 4G+ CPE, WiFi 6 Technology, Up to 150 Mbps, 32 Users, Portable design. Bonus: Free SIM + activation.',
   135000.00, NULL, '/images/ZTE K12.jpeg', JSON_ARRAY('/images/ZTE K12.jpeg'), 'POPULAR', 'active', 1, 20),
  (1, 'ATEL LD571 5G Router', 'atel-ld571-5g',
   'Best-value 5G router, dual band, WiFi 6.',
   'ATEL LD571 5G Router. Specs: 5G Network, High speed, Dual Band, 32 Users, WiFi 6. Bonus: Free 5G SIM + setup.',
   343000.00, NULL, '/images/ATEL LD 571.jpeg', JSON_ARRAY('/images/ATEL LD 571.jpeg'), 'POPULAR', 'active', 0, 30),
  (1, 'Nokia 5G FastMile Router', 'nokia-fastmile-5g',
   'Premium 5G router with touch screen, up to 600 Mbps.',
   'Nokia 5G FastMile Router. Specs: 5G Router, Touch screen, Up to 600 Mbps, 256 Users, Universal. Bonus: Free installation support.',
   450000.00, NULL, '/images/NOKIA 5G FASTMILE.jpeg', JSON_ARRAY('/images/NOKIA 5G FASTMILE.jpeg'), 'FEATURED', 'active', 0, 40),
  (1, 'ZTE MC888 5G Flagship Router', 'zte-mc888-5g-flagship',
   'Flagship 5G router, up to 3,600 Mbps, 64 users.',
   'ZTE MC888 5G Flagship Router. Specs: 5G Router, High speed, Up to 3,600 Mbps, 64 Users, WiFi 6. Bonus: Free 5G SIM + priority support.',
   550000.00, 599000.00, '/images/ZTE MC888.jpeg', JSON_ARRAY('/images/ZTE MC888.jpeg'), 'FEATURED', 'active', 1, 50),
  -- SME bundles (4)
  (3, 'SME Broadband 4G 20 Mbps Unlimited', 'sme-broadband-4g-20mbps',
   'SME starter bundle, unlimited data.',
   'SME Broadband 4G, 20 Mbps, unlimited data. SME bundle for small teams.',
   115000.00, NULL, '/images/SME BUNDLES.png', JSON_ARRAY('/images/SME BUNDLES.png'), 'BUSINESS', 'active', 0, 60),
  (3, 'SME Broadband 5G 30 Mbps Unlimited', 'sme-broadband-5g-30mbps',
   'Popular SME bundle, unlimited data.',
   'SME Broadband 5G, 30 Mbps, unlimited data. SME bundle for growing teams.',
   120000.00, NULL, '/images/SME BUNDLES.png', JSON_ARRAY('/images/SME BUNDLES.png'), 'POPULAR', 'active', 1, 70),
  (3, 'SME Broadband 5G 100 Mbps Unlimited', 'sme-broadband-5g-100mbps',
   'Growth bundle for busy offices.',
   'SME Broadband 5G, 100 Mbps, unlimited data. Growth bundle for busy offices.',
   250000.00, NULL, '/images/SME BUNDLES.png', JSON_ARRAY('/images/SME BUNDLES.png'), 'BUSINESS', 'active', 0, 80),
  (3, 'SME Fibre 50 Mbps Unlimited', 'sme-fibre-50mbps',
   'SME fibre with free router.',
   'SME Fibre, 50 Mbps, unlimited data, free router.',
   185000.00, NULL, '/images/SME BUNDLES.png', JSON_ARRAY('/images/SME BUNDLES.png'), 'BUSINESS', 'active', 0, 90),
  -- M2M Machine-to-Machine (3)
  (4, 'Master Airtime 100,000 Bulk Distribution', 'm2m-master-airtime-100k',
   'Corporate and reseller bulk airtime, 90 days validity.',
   'Master Airtime 100,000 TSh. 90 days validity. Corporate and reseller distribution.',
   100000.00, NULL, '/images/master-airtime.png', JSON_ARRAY('/images/master-airtime.png'), NULL, 'active', 0, 100),
  (4, 'Bulk SMS 1,000 Pack', 'm2m-bulk-sms-1000',
   'Promo + transactional SMS, 90 days validity.',
   'Bulk SMS 1,000 Pack. 90 days validity. Promo + transactional.',
   25000.00, NULL, '/images/bulk-sms.png', JSON_ARRAY('/images/bulk-sms.png'), NULL, 'active', 0, 110),
  (4, 'Managed M2M SIM IoT Starter', 'm2m-managed-sim',
   'Machine-to-Machine SIM with remote management.',
   'Managed Machine-to-Machine SIM for IoT. Remote management. Works in 4G routers and trackers. Bonus: Free portal onboarding.',
   10000.00, NULL, '/images/stock 4G.webp', JSON_ARRAY('/images/stock 4G.webp'), NULL, 'active', 0, 120),
  -- VodaFibre anchor (1; full tier list follows below)
  (2, 'VodaFibre Home 30 Mbps + Free Router', 'vodafibre-vf30-home',
   'Fibre starter with free router + installation.',
   'VodaFibre Home, 30 Mbps, unlimited, free router, 30 days. Bonus: Free router + installation.',
   55000.00, NULL, '/images/vodacom-logo.png', JSON_ARRAY('/images/vodacom-logo.png'), NULL, 'active', 1, 130),
  -- Lipa (1; TSh 0 = verified free registration, NOT Contact-us)
  (5, 'Lipa na M-Pesa Till Free Registration', 'lipa-mpesa-till-free-reg',
   'Free Till registration, number in 24h, QR stand included.',
   'Lipa na M-Pesa Till. Free registration. Till number in 24h. QR stand included. Bonus: Free QR stand.',
   0.00, NULL, '/images/lipa front mema.png', JSON_ARRAY('/images/lipa front mema.png'), 'PROMOTION', 'active', 1, 140),
  -- M-Kulima agri (6): price NULL = seasonal farm-gate, Contact us
  (6, 'M-Kulima Beans 100 kg Bag', 'm-kulima-beans-100kg',
   'Sorted and graded beans, Dar delivery available. Contact us for today price.',
   'M-Kulima Beans, 100 kg bag. Sorted and graded. Dar delivery available. Seasonal price: contact us.',
   NULL, NULL, '/images/agri-beans.jpg', JSON_ARRAY('/images/agri-beans.jpg'), NULL, 'active', 0, 150),
  (6, 'M-Kulima Maize / Rice 100 kg Bag', 'm-kulima-grains-100kg',
   'Farm-gate sourced, moisture tested. Contact us for today price.',
   'M-Kulima Maize / Rice, 100 kg bag. Farm-gate sourced. Moisture tested. Seasonal price: contact us.',
   NULL, NULL, '/images/agri-grains.jpg', JSON_ARRAY('/images/agri-grains.jpg'), NULL, 'active', 0, 160),
  (6, 'M-Kulima Pulses 100 kg', 'm-kulima-pulses-100kg',
   'Export grade dengu / choroko. Contact us for today price.',
   'M-Kulima Pulses (Dengu / Choroko), 100 kg. Export grade, partner farms. Seasonal price: contact us.',
   NULL, NULL, '/images/agri-pulses.jpg', JSON_ARRAY('/images/agri-pulses.jpg'), NULL, 'active', 0, 170),
  (6, 'M-Kulima Sunflower / Sesame 100 kg', 'm-kulima-oilseeds-100kg',
   'High oil content, M-Kulima verified. Contact us for today price.',
   'M-Kulima Sunflower / Sesame, 100 kg. High oil content. M-Kulima verified. Seasonal price: contact us.',
   NULL, NULL, '/images/agri-oilseeds.jpg', JSON_ARRAY('/images/agri-oilseeds.jpg'), NULL, 'active', 0, 180),
  (6, 'M-Kulima Spices 50 kg', 'm-kulima-spices-50kg',
   'Pilipili / karafuu, dried and packed. Contact us for today price.',
   'M-Kulima Spices (Pilipili / Karafuu), 50 kg. Zanzibar + mainland. Dried and packed. Seasonal price: contact us.',
   NULL, NULL, '/images/agri-spices.jpg', JSON_ARRAY('/images/agri-spices.jpg'), NULL, 'active', 0, 190),
  (6, 'M-Kulima 4Cs Coffee / Cashew 60 kg', 'm-kulima-4cs-coffee-cashew',
   'Coffee / cashew / cotton / cocoa, co-op direct. Contact us for today price.',
   'M-Kulima 4Cs (Coffee / Cashew), 60 kg. Coffee, cashew, cotton, cocoa. Co-op direct. Seasonal price: contact us.',
   NULL, NULL, '/images/agri-4cs.jpg', JSON_ARRAY('/images/agri-4cs.jpg'), 'BUSINESS', 'active', 0, 200)
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `price` = VALUES(`price`);

-- ── Fibre tiers: 5 VodaFibre plans (VF30–VF200) from FIBRE_TIERS ─────────────
INSERT INTO `products`
  (`category_id`, `name`, `slug`, `short_desc`, `description`, `price`, `image`, `badge`, `status`, `featured`, `sort_order`) VALUES
  (2, 'VF30 30 Mbps Essential', 'vodafibre-vf30-essential',
   'Essential fibre, free router, unlimited.',
   'VodaFibre VF30: 30 Mbps down, Essential tier. Free router. Unlimited.',
   55000.00, '/images/vodacom-logo.png', NULL, 'active', 0, 210),
  (2, 'VF50 50 Mbps Essential', 'vodafibre-vf50-essential',
   'Essential fibre, free router, unlimited.',
   'VodaFibre VF50: 50 Mbps down, Essential tier. Free router. Unlimited.',
   70000.00, '/images/vodacom-logo.png', NULL, 'active', 0, 220),
  (2, 'VF75 75 Mbps Family', 'vodafibre-vf75-family',
   'Family fibre, free router, unlimited.',
   'VodaFibre VF75: 75 Mbps down, Family tier. Free router. Unlimited.',
   100000.00, '/images/vodacom-logo.png', 'POPULAR', 'active', 1, 230),
  (2, 'VF100 100 Mbps Family', 'vodafibre-vf100-family',
   'Family fibre, free router, unlimited.',
   'VodaFibre VF100: 100 Mbps down, Family tier. Free router. Unlimited.',
   130000.00, '/images/vodacom-logo.png', NULL, 'active', 0, 240),
  (2, 'VF200 200 Mbps Premium', 'vodafibre-vf200-premium',
   'Premium fibre, free router, unlimited.',
   'VodaFibre VF200: 200 Mbps down, Premium tier. Free router. Unlimited.',
   240000.00, '/images/vodacom-logo.png', 'FEATURED', 'active', 0, 250)
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `price` = VALUES(`price`);

-- ── Packages: 8 unlimited FWA plans from PACKAGES ────────────────────────────
INSERT INTO `products`
  (`category_id`, `name`, `slug`, `short_desc`, `description`, `price`, `image`, `badge`, `status`, `featured`, `sort_order`) VALUES
  (1, '4G Basic (MiFi) 5 Mbps', '4g-basic-mifi-5mbps',
   'Pre-paid monthly, 30GB volume bonus.',
   '4G Basic (MiFi), 5 Mbps. Pre-paid TZS/month. Bonus: 30GB volume bonus.',
   50000.00, '/images/SME BUNDLES.png', NULL, 'active', 0, 300),
  (1, '4G Special (ZNZ) 10 Mbps', '4g-special-znz-10mbps',
   'Pre-paid monthly, unlimited data.',
   '4G Special (ZNZ), 10 Mbps. Pre-paid TZS/month. Unlimited data.',
   70000.00, '/images/SME BUNDLES.png', NULL, 'active', 0, 310),
  (1, '4G Premium 20 Mbps', '4g-premium-20mbps',
   'Pre-paid monthly, unlimited data.',
   '4G Premium, 20 Mbps. Pre-paid TZS/month. Unlimited data.',
   115000.00, '/images/SME BUNDLES.png', NULL, 'active', 0, 320),
  (1, '5G Basic 30 Mbps', '5g-basic-30mbps',
   'Most popular pre-paid monthly, unlimited data.',
   '5G Basic, 30 Mbps. Pre-paid TZS/month. Unlimited data.',
   120000.00, '/images/SME BUNDLES.png', 'POPULAR', 'active', 1, 330),
  (1, '5G Standard 50 Mbps', '5g-standard-50mbps',
   'Pre-paid monthly, unlimited data.',
   '5G Standard, 50 Mbps. Pre-paid TZS/month. Unlimited data.',
   150000.00, '/images/SME BUNDLES.png', NULL, 'active', 0, 340),
  (1, '5G Premium 100 Mbps', '5g-premium-100mbps',
   'Pre-paid monthly, unlimited data.',
   '5G Premium, 100 Mbps. Pre-paid TZS/month. Unlimited data.',
   250000.00, '/images/SME BUNDLES.png', NULL, 'active', 0, 350),
  (1, '5G Pro 200 Mbps', '5g-pro-200mbps',
   'Pre-paid monthly, unlimited data.',
   '5G Pro, 200 Mbps. Pre-paid TZS/month. Unlimited data.',
   400000.00, '/images/SME BUNDLES.png', NULL, 'active', 0, 360),
  (1, '5G Ultimate 350 Mbps', '5g-ultimate-350mbps',
   'Pre-paid monthly, unlimited data.',
   '5G Ultimate, 350 Mbps. Pre-paid TZS/month. Unlimited data.',
   600000.00, '/images/SME BUNDLES.png', NULL, 'active', 0, 370)
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `price` = VALUES(`price`);

-- ── Services + features ─────────────────────────────────────────────────────
INSERT INTO `services` (`id`, `name`, `slug`, `short_desc`, `description`, `status`, `featured`, `sort_order`) VALUES
  (1, 'Business Internet (FWA + Fibre)', 'business-internet',
   'Vodacom 4G/5G routers, VodaFibre and SME bundles.',
   'MEMA connects homes and businesses as a Vodacom Business Partner: FWA routers, unlimited 4G/5G plans, VodaFibre tiers and SME bundles with installation support.',
   'active', 1, 10),
  (2, 'Machine-to-Machine (M2M)', 'm2m-platform',
   'Machine-to-Machine SIMs, master airtime and bulk SMS.',
   'MEMA Machine-to-Machine platform: managed IoT SIMs with remote management, master airtime distribution and bulk SMS for corporates and resellers.',
   'active', 1, 20),
  (3, 'Lipa na M-Pesa Onboarding', 'lipa-onboarding',
   'Free Till registration for small businesses.',
   'Free Lipa na M-Pesa Till registration: Till number within 24 hours with QR stand included.',
   'active', 1, 30),
  (4, 'M-Kulima Agri Trade', 'm-kulima-trade',
   'Farm-gate produce sourcing and delivery.',
   'M-Kulima agri trade: beans, grains, pulses, oilseeds, spices and 4Cs sourced farm-gate, sorted, graded and delivered. Seasonal pricing on request.',
   'active', 1, 40)
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);

INSERT INTO `service_features` (`service_id`, `title`, `description`, `sort_order`) VALUES
  (1, 'Free SIM + activation', 'Every router ships with SIM and activation support.', 10),
  (1, 'Free delivery in Dar es Salaam', 'City delivery at no charge on router orders.', 20),
  (1, 'Installation support', 'Setup help on premium and flagship routers.', 30),
  (2, 'Remote SIM management', 'Portal onboarding for managed Machine-to-Machine SIMs.', 10),
  (2, 'Bulk distribution', 'Master airtime and SMS packs with 90 days validity.', 20),
  (3, 'Till in 24h', 'Till number issued within 24 hours of registration.', 10),
  (3, 'QR stand included', 'Counter QR stand with every Till.', 20),
  (4, 'Farm-gate sourced', 'Direct from partner farms and co-ops.', 10),
  (4, 'Sorted and graded', 'Quality checked before dispatch.', 20);

-- ── Hero slides (3): partnership-first, no invented stats ────────────────────
INSERT INTO `hero_slides`
  (`eyebrow`, `headline`, `description`, `primary_label`, `primary_url`, `secondary_label`, `secondary_url`, `sort_order`, `is_active`) VALUES
  ('Vodacom Business Partner', 'Connected Businesses',
   'Vodacom 4G/5G routers, VodaFibre and SME bundles with installation support.',
   'Shop routers', '/solutions', 'WhatsApp us', 'https://wa.me/255763444442', 10, 1),
  ('Vodacom Business Partner', 'Smarter Payments',
   'Free Lipa na M-Pesa Till registration with Till number in 24 hours.',
   'Get a Till', '/lipa', 'How Lipa works', '/lipa', 20, 1),
  ('Vodacom Business Partner', 'Better Agriculture',
   'M-Kulima farm-gate produce, sorted, graded and delivered.',
   'Explore M-Kulima', '/m-kulima', 'Contact us', '/contact', 30, 1);

-- ── Homepage sections: Why MEMA (6, factual) + promos ────────────────────────
INSERT INTO `homepage_sections` (`section_key`, `title`, `subtitle`, `body`, `content`, `sort_order`, `is_active`) VALUES
  ('why_mema', 'Why MEMA', 'A Vodacom Business Partner for your growth.',
   NULL,
   JSON_ARRAY(
     JSON_OBJECT('title', 'Vodacom Business Partner', 'text', 'Authorised Vodacom business connectivity and payments partner.'),
     JSON_OBJECT('title', 'Free SIM + activation', 'text', 'Every router ships with SIM and activation support.'),
     JSON_OBJECT('title', 'Free Dar delivery', 'text', 'No-charge delivery in Dar es Salaam on router orders.'),
     JSON_OBJECT('title', 'Business support', 'text', 'Installation help and priority support on flagship kits.'),
     JSON_OBJECT('title', 'M-Pesa ready', 'text', 'Free Lipa Till registration with QR stand included.'),
     JSON_OBJECT('title', 'Farm-gate sourcing', 'text', 'M-Kulima produce sourced direct, sorted and graded.')
   ), 10, 1),
  ('promo_banner', 'Current offers', 'Ask us on WhatsApp before you order.',
   'WELCOME10: 10% off your first order (routers and SME bundles). FREEDELIVERY: free delivery in Dar es Salaam.',
   JSON_ARRAY(
     JSON_OBJECT('code', 'WELCOME10', 'text', '10% off your first order (routers and SME bundles)'),
     JSON_OBJECT('code', 'FREEDELIVERY', 'text', 'Free delivery in Dar es Salaam')
   ), 20, 1)
ON DUPLICATE KEY UPDATE `title` = VALUES(`title`), `content` = VALUES(`content`);

-- ── FAQs: one per category + general ─────────────────────────────────────────
INSERT INTO `faqs` (`category`, `question`, `answer`, `sort_order`, `is_active`) VALUES
  ('Internet', 'Which internet option fits my home or office?',
   'Tell us your location and usage on WhatsApp (+255763444442) and we will recommend FWA, VodaFibre or an SME bundle. Coverage checks are free.', 10, 1),
  ('FWA', 'What comes with an FWA router order?',
   'Every router ships with a free SIM and activation. Delivery in Dar es Salaam is free, and premium kits include installation support.', 20, 1),
  ('VodaFibre', 'Does VodaFibre include a router?',
   'Yes. Every VodaFibre tier (VF30 to VF200) includes a free router. Share your location and we confirm fibre availability.', 30, 1),
  ('Lipa', 'How do I get a Lipa na M-Pesa Till?',
   'Registration is free. Share your business details and we issue your Till number within 24 hours, with a QR stand included.', 40, 1),
  ('M-Kulima', 'How does M-Kulima pricing work?',
   'Agri produce is seasonal farm-gate, so prices change. Contact us for today price and delivery to Dar es Salaam.', 50, 1),
  ('M2M', 'What is Machine-to-Machine (M2M)?',
   'Machine-to-Machine connects devices like trackers and routers over managed SIMs with remote management, plus master airtime and bulk SMS for businesses.', 60, 1),
  ('General', 'How do I pay or get support?',
   'Pay via M-Pesa on confirmation. For support, WhatsApp +255763444442 or email info@mema.co.tz.', 70, 1);

-- ── Blog seed (minimal, honest) ──────────────────────────────────────────────
INSERT INTO `blog_categories` (`name`, `slug`, `description`) VALUES
  ('Guides', 'guides', 'Setup guides for routers, fibre, Lipa and M-Kulima.'),
  ('News', 'news', 'MEMA and Vodacom business updates.')
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);

INSERT INTO `blog_posts` (`category_id`, `title`, `slug`, `author`, `published_at`, `excerpt`, `body`, `status`, `featured`) VALUES
  ((SELECT `id` FROM `blog_categories` WHERE `slug` = 'guides' LIMIT 1),
   'How to choose between FWA and VodaFibre', 'fwa-vs-vodafibre-guide', 'MEMA Team', NOW(),
   'A short guide to picking the right business internet in Dar es Salaam.',
   'Start with coverage: share your location on WhatsApp and we confirm what serves you. FWA routers work anywhere with Vodacom 4G/5G; VodaFibre needs fibre at your premises. Both include free SIM/router and activation support.',
   'published', 1)
ON DUPLICATE KEY UPDATE `title` = VALUES(`title`);

-- ── Settings: contact truth + promos ─────────────────────────────────────────
INSERT INTO `settings` (`key_name`, `value`, `description`) VALUES
  ('site_name', 'MEMA Holdings', 'Public site name.'),
  ('partner_label', 'Vodacom Business Partner', 'Partnership strapline.'),
  ('contact_email', 'info@mema.co.tz', 'Canonical contact email.'),
  ('contact_phone', '+255655210316', 'Canonical contact phone.'),
  ('contact_phone_alt', '+255759210314', 'Alternate contact phone.'),
  ('shop_whatsapp', '255763444442', 'Shop WhatsApp (wa.me number, no +).'),
  ('base_url', 'https://mema.co.tz', 'Canonical base URL.'),
  ('promo_welcome10', 'WELCOME10: 10% off your first order (routers and SME bundles).', 'Active promo from source.'),
  ('promo_freedelivery', 'FREEDELIVERY: free delivery in Dar es Salaam.', 'Active promo from source.')
ON DUPLICATE KEY UPDATE `value` = VALUES(`value`);

-- ── Default admin (password MUST be reset on first login) ────────────────────
-- password_hash is bcrypt for 'Mema@2025!' — rotate immediately in production.
INSERT INTO `admins` (`name`, `email`, `password_hash`, `role`, `is_active`) VALUES
  ('MEMA Admin', 'admin@mema.co.tz', '$2y$12$ETGB/qoJTxIszwB5oBOaaeuj9hqIOPGAcjbTfFZt.M4wkatTROhhe', 'superadmin', 1)
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);
