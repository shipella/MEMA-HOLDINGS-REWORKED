# MEMA Holdings — PHP Rebuild Final Delivery (T15)

> Final delivery docs for the PHP rebuild. Codebase root: `E:\OPENCODE_PROJECTS\MEMA\`
>
> Stack: **PHP 8+ vanilla (no framework, no Composer) + MySQL 8 via PDO**.
> Front controller `public/index.php` → `config/routes.php` → controllers → `views/*.php`.
> Admin gate `admin/index.php` → `Mema\Controllers\AdminController` → `Mema\CMS\AdminCMS`.
> CRM pipe `Mema\CRM\CrmPipeline`. DB-driven catalogue, hero, FAQs, blog, promos.
>
> `docs/REWORK.md` is preserved as the **Next.js reference only** — do not use it for PHP deploy.
> Verify PHP rebuild with: `php tests/smoke.php` and `php tests/smoke-php-routes.php`.

## 1. Architecture

```
Browser
 └─ public/index.php (front controller)
     ├─ includes/bootstrap.php (session, headers, security harden, helpers, PDO)
     ├─ config/routes.php (pretty-URL table + 301 legacy + admin gate)
     ├─ controllers/BaseController.php + controllers/Controllers.php
     │   + controllers/DownloadController.php + src/Controllers/* (Lead, Order, Coverage, Auth, Admin)
     ├─ models/Models.php (Setting, HeroSlide, HomepageSection, Category, Product,
     │   Service, BlogPost, Faq, Lead, ServiceRequest, ContactMessage + mema_format_tzs)
     ├─ src/Store/PdoStore.php (PDO singleton around config/database.php)
     ├─ src/CRM/CrmPipeline.php (customer link + legacy mirror + queue)
     ├─ src/CMS/AdminCMS.php (dashboard + whitelisted CRUD + uploads)
     └─ views/*.php inside views/layouts/base.php (partials/head, header, footer)
```

| Layer | Source | Notes |
|---|---|---|
| Public root | `public/index.php`, `public/.htaccess` | Trailing-slash 301, GET/POST only (else 405), pretty-URL match with `{slug}`/`{path}` |
| Bootstrap | `includes/bootstrap.php` | Defines `MEMA_ROOT/BASE_URL/APP_NAME`; secure session (HttpOnly, SameSite=Lax, Secure on HTTPS); headers `nosniff/SAMEORIGIN/Referrer/Permissions/HSTS`; prod error mode |
| Helpers | `includes/helpers.php` | `e()` escaping, `mema_url()`, `mema_asset()` (`?v=20261001`), `mema_view()`, `mema_redirect()`, `mema_csrf()/mema_csrf_check()`, `mema_lang()/mema_t()/mema_lang_url()` EN/SW |
| DB handle | `includes/db.php`, `config/database.php`, `src/Store/PdoStore.php` | Single `mema_crm` MySQL via PDO; `ERRMODE EXCEPTION`, `EMULATE_PREPARES false`, `FETCH_ASSOC`; `mema_db_tx()` transactions; postgres `DATABASE_URL` preview dummy rejected with log line |
| Config | `config/app.php`, `config/crm.php`, `config/uploads.php`, `config/seo.php`, `config/security.php`, `config/server.php` | App truth, CRM pipeline, uploads store, SEO single source, security baseline, cache helpers |
| Database | `database/schema.sql`, `database/seeds.sql` | Canonical schema + idempotent seeds; import with `mysql` (see §10) |
| Controllers | `controllers/Controllers.php`, `controllers/DownloadController.php`, `src/Controllers/LeadController.php`, `src/Controllers/CoverageController.php`, `src/Controllers/OrderController.php`, `src/Controllers/AuthController.php`, `src/Controllers/AdminController.php` | Page, Product, Service, Vertical (M-Kulima/M2M/Lipa), Blog, Search, Contact, Lead capture, Coverage, Download (signed URLs) |
| Models | `models/Models.php`, `src/Models/Product.php`, `src/Models/Service.php`, `src/Models/Post.php`, `src/Models/Lead.php`, `src/Models/Hero.php` | PDO + prepared statements only; `LIMIT` clamped ints; `LIKE` bound params; null-DB → safe empty (controllers render placeholders) |
| Views | `views/home.php`, `views/about.php`, `views/solutions.php`, `views/faq.php`, `views/contact.php`, `views/request-service.php`, `views/m-kulima.php`, `views/m2m/`, `views/lipa/`, `views/products/`, `views/services/`, `views/blog/`, `views/search.php`, `views/admin/`, `views/layouts/base.php`, `views/partials/`, `views/errors/` | All content DB-driven; every user/DB echo via `e()`; EN/SW via `mema_t()` + `?lang=` cookie `mema_lang` |
| Admin | `admin/index.php`, `src/CMS/AdminCMS.php` | Admin-only gate, CSRF on POST, 5/min/IP login guard; whitelisted CRUD, int-cast pagination, slugify + unique checks, 5 MB magic-byte uploads to `storage/uploads/` |
| CRM | `src/CRM/CrmPipeline.php`, `config/crm.php` | `sync()`/`push()` never throw, never break web 201; customer find-or-create by phone; legacy mirror opt-in; JSONL queue `storage/crm-queue/` |
| Router | `public/index.php` `$matchRoute` | Exact `METHOD PATH` first, then `{slug}`/`{path}` regex; legacy `redirect` + `code` 301; `/admin` delegated to `admin/index.php`; SEO endpoints `sitemap.xml`/`robots.txt` when no route matches |
| PdoStore | `src/Store/PdoStore.php` | Lazy singleton `PdoStore::pdo()`; `PdoStore::tx(fn)` wrapper around `mema_db_tx()`; `reset()` for tests |

## 2. Major changes (PHP rebuild)

- **mysqli → PDO everywhere.** Legacy `mema-crm/` (mysqli) is preserved untouched as reference. All new code uses PDO with `ERRMODE EXCEPTION`, `EMULATE_PREPARES false`, prepared statements only. `LIMIT`/`OFFSET` are clamped ints, `LIKE` params bound.
- **DB-driven catalogue / hero / FAQs / blog.** No hardcoded prices, slides, or copy. `products` (33 rows: 20 catalogue + 5 VodaFibre tiers + 8 FWA packages), `hero_slides` (3, partnership-first), `homepage_sections` (`why_mema` 6 cards + `promo_banner` WELCOME10/FREEDELIVERY), `faqs` (7, one per category), `blog_posts` + `blog_categories`, `settings` (contact truth + promos). `price NULL` = "Contact us" (seasonal M-Kulima farm-gate); `price 0` = "Free" (Lipa Till registration); `old_price` only where a genuine markdown exists (ZTE MC888).
- **KUMO cards.** Product/service catalogue cards render via shared catalogue helpers (`mema_format_tzs()`, `mema_price_label()`, `mema_badge_class()`, `mema_product_image()`) with badges NEW/POPULAR/FEATURED/BUSINESS/PROMOTION, TSh formatting (`TSh 105,000`), "Starting at" / "Contact us" / "Free registration" labels, image fallback (never a broken tile).
- **Coverage checker.** `src/Controllers/CoverageController.php` + `lib/fibre/coverage.ts` rule parity: eligible when ward contains `kigamboni|goba|dodoma|mlimwa|bagamoyo|tegeta` (case-insensitive partial). API-first with local-mock fallback; EN/SW messages; WhatsApp order link on eligible, callback CTA otherwise.
- **Merchant journey (Lipa).** `GET /lipa` → `GET /lipa/register` (form) → `POST /lipa/register` (validated store → lead `source WEBSITE`, service Lipa) → Till number in 24 h + QR stand messaging. Free registration (`price 0.00`, badge PROMOTION).
- **Uploads outside webroot.** New store `storage/uploads/` (0755 dir, 0644 files, `Require all denied` + `index.html` guard) served only via `GET /download/{slug}` (`DownloadController`, signed URLs via `DOWNLOAD_SECRET`). 5 MB cap, ext allowlist (pdf/jpg/jpeg/png, +webp in AdminCMS), magic-bytes + `finfo` agreement, random stored names. Legacy `mema-crm/uploads/` untouched.
- **SEO single source.** `config/seo.php`: `mema_seo_static()` per-path titles/descriptions, `mema_seo_defaults()` (controllers override, layout appends subtitle), `mema_sitemap_xml()` (DB 200s only, 1 h cache), `mema_robots_txt()` (disallow `/admin`, `/download/`, `/search`).

## 3. Database changes

Schema `database/schema.sql` — **20 tables**, `ENGINE=InnoDB`, `utf8mb4_unicode_ci` throughout:

```
users, admins, categories, products, product_images, services, service_features,
hero_slides, homepage_sections, customers, leads, service_requests,
blog_categories, blog_posts, faqs, contact_messages, settings, media,
orders, order_items
```

Key columns:

| Table | Notable columns |
|---|---|
| `leads` | `source VARCHAR(50) DEFAULT 'WEBSITE'`, `service_id FK → services`, `customer_id FK → customers`, `assigned_to FK → users`, `status` enum New/Contacted/In Progress/Qualified/Closed Won/Closed Lost |
| `customers` | `name/phone/email/company/location`; CRM find-or-create key = `phone` |
| `service_requests` | `service_id FK → services`, `status` New/Contacted/Scheduled/Done/Closed |
| `products` | `price NULL` = Contact us, `old_price` genuine markdowns only, `badge` enum, `status` active/inactive/draft, `featured`, `sort_order`, `meta_title/meta_desc`, `gallery JSON` |
| `product_images` | `product_id FK CASCADE`, `image_path`, `alt`, `sort_order` — gallery rows (`Product::images()`) |
| `services` / `service_features` | `price NULL` = Contact us; features `title/description/icon/sort_order` |
| `hero_slides` | `eyebrow/headline/description/primary_label+url/secondary_label+url/sort_order/is_active` |
| `homepage_sections` | `section_key UNIQUE` (`why_mema`, `promo_banner`), `content JSON` (Why-MEMA cards, promo codes) |
| `blog_posts` | `status` draft/published, `published_at`, `featured`, `category_id FK` |
| `faqs` | `category` Internet/FWA/VodaFibre/Lipa/M-Kulima/M2M/General, `is_active`, `sort_order` |
| `orders` / `order_items` | `order_number UNIQUE`, `status` PENDING/CONFIRMED/PROCESSING/COMPLETED/CANCELLED; items `product_id FK SET NULL`, `package_name`, `quantity`, `price` |
| `users` / `admins` | `password_hash` only (bcrypt, never plain); `admins.role` default `superadmin` |
| `settings` | `key_name UNIQUE` — `site_name`, `partner_label`, contact truth, `base_url`, promos |
| `media` | `file_path/file_name/mime_type/size_bytes/alt/uploaded_by FK users` |
| `contact_messages` | `status` New/Read/Replied/Closed |

Seeds `database/seeds.sql` — idempotent (`INSERT … ON DUPLICATE KEY UPDATE`):

- 6 categories (fwa, fibre, sme, m2m, lipa, agri)
- **33 product rows** (20 canonical + 5 VodaFibre VF30–VF200 + 8 unlimited FWA packages)
- 4 services + 9 service_features; 3 hero slides; 2 homepage sections; 7 FAQs; 2 blog categories + 1 published post; 9 settings; 1 default admin (`admin@mema.co.tz` / `Mema@2025!` bcrypt — **rotate before prod**)

```powershell
mysql -u root -p mema_crm < database/schema.sql
mysql -u root -p mema_crm < database/seeds.sql
```

## 4. New routes (all pretty, PHP)

Defined in `config/routes.php`; served by `public/index.php`; rewrites in `public/.htaccess` (DocumentRoot → `public/`) and root `.htaccess`.

| Method + Path | Controller@action | View |
|---|---|---|
| `GET /` | `HomeController@index` | `home` (DB hero + featured + Why MEMA + promos) |
| `GET /about` | `PageController@about` | `about` |
| `GET /solutions` | `PageController@solutions` | `solutions` |
| `GET /faq` | `PageController@faq` | `faq` (grouped by category) |
| `GET /contact` / `POST /contact` | `ContactController@show/store` | `contact` |
| `GET /request-service` / `POST /request-service` | `ServiceController@request/store` | `request-service` |
| `GET /privacy`, `GET /terms` | `PageController` | `privacy`, `terms` |
| `GET /m-kulima` | `VerticalController@mkulima` | `m-kulima` |
| `GET /m2m`, `GET /m2m/{slug}` | `VerticalController@m2mIndex/m2mShow` | `m2m/index`, `m2m/show` |
| `GET /lipa`, `GET /lipa/{slug}` | `VerticalController@lipaIndex/lipaShow` | `lipa/index`, `lipa/show` |
| `GET /lipa/register` / `POST /lipa/register` | `VerticalController@lipaRegister/lipaRegisterStore` | `lipa/register` |
| `GET /products/{slug}` | `ProductController@show` | `products/show` (+ related, gallery) |
| `GET /services/{slug}` | `ServiceController@show` | `services/show` (+ features, related) |
| `GET /blog`, `GET /blog/{slug}` | `BlogController@index/show` | `blog/index` (paginated, category + search), `blog/show` (+ related) |
| `GET /search` | `SearchController@index` | `search` (products + services + posts + FAQs; `noindex, follow`) |
| `GET /download/{slug}` | `DownloadController@file` | — (signed-URL file stream, auth) |
| `GET /admin`, `GET /admin/{path}`, `POST /admin/{path}` | `AdminController@dashboard/route` | — (`admin/index.php` gate, see §5) |
| `GET /sitemap.xml` | — (`mema_sitemap_xml`, 1 h cache) | XML (static 200s + DB active/published slugs, max 2000/section) |
| `GET /robots.txt` | — (`mema_robots_txt`) | Text (allow `/`, disallow admin/download/search, absolute sitemap) |

301 legacy (kept forever, business-critical): `GET /products`, `GET /packages`, `GET /services` → `/solutions`. Trailing slash (`/about/` → `/about`) 301. Unknown path → `views/errors/404.php` (404). Non-GET/POST → 405.

Example requests:

```bash
curl -i http://localhost:8000/                    # 200 home
curl -i http://localhost:8000/products            # 301 → /solutions
curl -i http://localhost:8000/products/zte-k12-4g-plus
curl -i http://localhost:8000/blog                # 200 index
curl -i http://localhost:8000/sitemap.xml         # 200 XML
curl -i http://localhost:8000/robots.txt          # 200 text
curl -X POST http://localhost:8000/contact \
  -d "name=Asha&phone=0754000000&email=a@ex.com&message=Hi&_csrf=TOKEN"
```

## 5. Admin (`/admin`)

Entry `admin/index.php` → `Mema\Controllers\AdminController::route($sub, $method)` → `Mema\CMS\AdminCMS`.

- **Login:** `GET /admin` login form; POST validates + `password_verify()` against `admins` (bcrypt). Generic error (no enumeration), session regenerate, **5/min/IP guard**, CSRF on every POST (419 on failure). Seed: `admin@mema.co.tz` / `Mema@2025!` — **compromised seed, rotate before prod** (DB + any seeded scripts, force logout + rotate `AUTH_SECRET`).
- **Dashboard:** `AdminCMS::dashboard()` counts (products, services, categories, leads new/total, requests new, messages new, posts, slides, FAQs, media) + `recentActivity(8)` (latest leads/requests/messages).
- **Sections (all whitelisted CRUD, int-cast pagination, slugify + unique checks):** products, services, categories, prices (product/service price edits with NULL = Contact us rule), banners (hero_slides), homepage (homepage_sections incl. `why_mema` cards + `promo_banner` codes), promos (settings `promo_*` + product badges), blog (posts + categories), FAQs, leads (status workflow), inquiries (service_requests + contact_messages), media (library backed by `media` table + `storage/uploads/` store), settings (key/value incl. contact truth, WhatsApp, base URL).
- **Media/uploads:** 5 MB cap, ext allowlist + MIME allowlist + magic-bytes + `finfo` agreement, random stored names, `storage/uploads/` only (never web-addressable), served via `DownloadController` capability URLs.

```powershell
# Open admin locally (PHP server, DocumentRoot = public/)
php -S localhost:8000 -t public
# visit http://localhost:8000/admin  → login → dashboard → products/services/…
```

## 6. CRM (`Form → PDO → mema_crm`, source `WEBSITE`)

- **Capture:** website forms (`ContactController`, `ServiceController`, `LeadController::capture()`) validate (name/phone required, TZ phone, email, length caps, enums) → `Lead::capture()` / `ServiceRequest::create()` INSERT with `source` default `WEBSITE`, `status New` → web 201 regardless of CRM outcome.
- **Pipeline:** `CrmPipeline::sync($payload)` / `push($payload)` (same `mema_crm` PDO handle, never a second DB): `ensureCustomer()` find-or-create by `phone` (fills only empty email/company/location, never overwrites staff data) → `touchLead()` links `customer_id` when NULL + backfills empty `source` to `WEBSITE` (status **never** overwritten) → `mirrorLegacy()` dual-write **only** when `CRM_LEGACY_ENABLED=1` **and** `CRM_LEGACY_DUALWRITE=1` **and** the legacy table exists (else `skipped`/`disabled`).
- **Queue:** on DB-down or sync exception, payload appended as JSONL to `storage/crm-queue/crm-YYYYMMDD.jsonl` for later replay. `sync()` never throws, never breaks the web 201 — failures are logged + queued.
- **Config** (`config/crm.php`): `enabled` (`CRM_ENABLED`, default true), `defaults.source WEBSITE / status New`, `tables` map (users, leads, customers, products, services, service_requests + legacy `opportunities`), `legacy.path mema-crm/`, `queue.dir storage/crm-queue`, `queue.enabled` (`CRM_QUEUE_ENABLED`, default true).

```php
$cfg = \Mema\CRM\CrmPipeline::loadConfig();
$pipe = new \Mema\CRM\CrmPipeline($pdo, $cfg);
$result = $pipe->sync([
  'lead_id' => $leadId, 'name' => 'Asha Juma', 'phone' => '255754000000',
  'email' => 'asha@example.com', 'service_id' => 3, 'source' => 'WEBSITE',
]);
// $result: ['ok'=>true,'skipped'=>false,'customer_id'=>12,'legacy'=>'disabled','queued'=>false,'error'=>null]
```

## 7. Assets

`public/assets/` — vanilla CSS/JS + images, versioned via `mema_asset()` (`?v=20261001`, bump on deploy):

- **Images: 34 files in `public/assets/img/`** (routers `router-*.jpeg/png`, `sme-bundles.png`, `master-airtime.png`, `airtime.png`, `bulk-sms.png`, `lipa-front.png`, `m-kulima-logo.png`, `vodacom-logo.png`, `vodacom-logo-white.png`, `vodacom-mpesa.jpg`, `vodacom-x25-max.png`, `customer-service.png`, `foot-image.png`, `office-*.jpeg`, `team-*.png`, `mema-logo*.png`). **WebP conversion pending** — source JPG/PNG/JPEG stay until `scripts/optimize-images.mjs` pass; never link root `images/` (has spaces, 11 MB `SME BUNDLES.png`) directly. All catalogue/hero images carry `onError` → `/placeholder.svg` fallback.
- **Tokens:** `public/assets/css/tokens.css` (Vodacom red `#E60000`, Syne 800 + Manrope, radius 1 rem, red-glow shadows, mesh/glass, spacing scale).
- **Components:** `public/assets/css/components.css` (KUMO cards, badges, buttons 48 px CTAs, forms, footer, mobile menu; `.lucide` sizing rules).
- **Animations:** `public/assets/css/animations.css` + `public/assets/js/ui.js` (clip-reveal, stagger 0.08 s, ease `[0.22,1,0.36,1]`, rAF parallax; `prefers-reduced-motion` static fallbacks). `public/assets/js/app.js` (Lucide `createIcons()`, menus, toasts) + `forms.js` (validation, CSRF). `site.css` legacy bundle kept for reference.

## 8. Dependencies

| Need | Value |
|---|---|
| PHP | **8.0+** (8.1/8.2 recommended; `strict_types`, enums via string checks, `str_contains`/`str_starts_with`) |
| Database | **MySQL 5.7+/8.0** (`mema_crm`, InnoDB, utf8mb4) |
| Web server | Apache 2.4 (`mod_rewrite`, DocumentRoot `public/`) or Nginx + php-fpm; `php -S localhost:8000 -t public` for local |
| PHP extensions | `pdo_mysql`, `mbstring`, `fileinfo`, `json`, `session` |
| Composer | **None — no `vendor/`, no Composer required** (PSR-4 `Mema\` autoload hand-rolled in `public/index.php` + `admin/index.php`) |
| JS libs | **None bundled** — icons via **Lucide CDN** (`data-lucide` + `createIcons()`), CRM charts via **Chart.js CDN** (dashboard pages only) |
| Next.js / Prisma | **Reference only** (`docs/REWORK.md`, `prisma/schema.prisma`, `package.json`, `mema-crm/`) — never required for the PHP deploy; `prisma/` kept ref-only |

## 9. Environment (`.env`)

Template `.env.example`; runtime loaded by `config/app.php` (simple parser, no dependency). **Never commit a live `.env`.**

| Var | Required | Default | Used by |
|---|---|---|---|
| `DB_HOST` | Yes (prod) | `localhost` | `config/database.php` PDO host |
| `DB_NAME` | Yes (prod) | `mema_crm` | PDO dbname |
| `DB_USER` | Yes (prod) | `root` | PDO user |
| `DB_PASS` | Yes (prod) | `` (empty) | PDO pass |
| `DB_PORT` | No | `3306` | PDO port |
| `DATABASE_URL` | Fallback only | — | Parsed when `DB_HOST`/`DB_NAME` unset; **mysql only** — postgres preview dummy rejected with log line |
| `BASE_URL` / `APP_BASE_URL` | No | `https://mema.co.tz` | `MEMA_BASE_URL` canonical, sitemap, share links, SEO |
| `APP_ENV` | No | `production` | `development`/`local` enables error display; prod hides traces |
| `SHOP_WHATSAPP` / `NEXT_PUBLIC_MEMA_WHATSAPP` | No | `255763444442` | Shop WhatsApp (`wa.me` digits only) |
| `CONTACT_EMAIL` / `CONTACT_PHONE` | No | `info@mema.co.tz` / `+255655210316` | Footer/contact truth (DB `settings` wins at render) |
| `AUTH_SECRET` | Yes (admin/CRM JWT) | — (fail-closed 500 logged) | JWT HS256 12 h, cookie `crm_session` (HttpOnly, SameSite=Lax, Secure on HTTPS) |
| `DOWNLOAD_SECRET` | Yes (prod downloads) | — | `DownloadController` signed capability URLs |
| `CRM_ENABLED` | No | `1` | Pipeline master switch |
| `CRM_LEGACY_ENABLED` / `CRM_LEGACY_DUALWRITE` | No | `0` / `0` | Legacy `mema-crm/` mirror opt-in |
| `CRM_QUEUE_ENABLED` | No | `1` | JSONL fallback queue |

Example `.env`:

```env
APP_ENV=production
APP_BASE_URL=https://mema.co.tz
BASE_URL=https://mema.co.tz
DB_HOST=localhost
DB_PORT=3306
DB_NAME=mema_crm
DB_USER=root
DB_PASS=change-me
SHOP_WHATSAPP=255763444442
NEXT_PUBLIC_MEMA_WHATSAPP=255763444442
CONTACT_EMAIL=info@mema.co.tz
CONTACT_PHONE=+255655210316
# Generate: php -r "echo bin2hex(random_bytes(32)), PHP_EOL;"
AUTH_SECRET=paste-64-hex-here
DOWNLOAD_SECRET=paste-64-hex-here
```

## 10. Migration / import

Prerequisites: PHP 8+, MySQL running, DocumentRoot → `public/`.

```powershell
# 1. Env
Copy-Item .env.example .env   # fill DB_*, AUTH_SECRET, DOWNLOAD_SECRET
php -r "echo bin2hex(random_bytes(32)), PHP_EOL;"  # × 2, paste as AUTH/DOWNLOAD secrets

# 2. Database (canonical MySQL; prisma/ is ref-only — do NOT run prisma migrate for PHP)
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS mema_crm CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p mema_crm < database/schema.sql
mysql -u root -p mema_crm < database/seeds.sql

# 3. Rotate seed admin (compromised default admin@mema.co.tz / Mema@2025!)
php -r "$h=password_hash('NEW-STRONG-PASS', PASSWORD_BCRYPT); echo $h, PHP_EOL;"
# mysql> UPDATE mema_crm.admins SET password_hash='<hash>' WHERE email='admin@mema.co.tz';

# 4. Uploads store (outside webroot; already in repo with deny guard)
# storage/uploads/ (0755, Require all denied) — move any legacy mema-crm/uploads files here
# and update media.file_path rows. Legacy dir stays as reference only.

# 5. Verify
php tests/smoke.php              # static suite (expect PASS, 0 FAIL)
php tests/smoke-php-routes.php   # route/controller suite
php -S localhost:8000 -t public  # http://localhost:8000/ , /admin , /sitemap.xml
```

Notes: `prisma/schema.prisma` + `package.json` stay **ref-only** for the Next.js preview (`docs/REWORK.md`); the PHP rebuild never touches them. `mema-crm/` legacy (mysqli) stays preserved until the migration is signed off; dual-write stays off unless both `CRM_LEGACY_*` flags are set.

## 11. Preview URL

No DevOps-hosted preview URL was issued for the PHP rebuild. Use local previews (from `dev-preview.log` + PHP server):

| Surface | URL | How |
|---|---|---|
| PHP rebuild (canonical) | `http://localhost:8000/` | `php -S localhost:8000 -t public` (DocumentRoot `public/`, MySQL `mema_crm` imported) |
| PHP admin | `http://localhost:8000/admin` | Login with rotated admin creds |
| PHP SEO | `http://localhost:8000/sitemap.xml`, `http://localhost:8000/robots.txt` | DB 200s only, 1 h cache |
| Next.js reference (from `@devops` live-preview attempt 2026-09-30, `dev-preview.log`) | `http://localhost:3000` (LAN `http://192.168.1.6:3000`) | `npm run dev -p 3000`; preview-only dummy `.env` (postgres dummy, NOT for production) |

Click-through (PHP): `/` (DB hero 3 slides, EN/SW `?lang=sw`) → `/solutions` → `/products/zte-k12-4g-plus` → `/lipa/register` (merchant form) → `/m-kulima` (Contact-us pricing) → `/faq` → `/contact` (POST) → `/admin` → `/sitemap.xml`.

## 12. Remaining issues (act before prod)

1. **Seed creds rotate** — `admin@mema.co.tz` / `Mema@2025!` is a public seed. Rotate hash in DB + any seeded scripts; force logout + rotate `AUTH_SECRET` to invalidate JWTs.
2. **Role-gate bulk actions** — `GET /api/leads`-equivalent admin lists accept any valid session; require `role === admin` + audit log on bulk export/status changes before prod.
3. **Uploads move done (verify)** — store is `storage/uploads/` with deny guard; confirm no new code writes to `mema-crm/uploads/` and `media.file_path` rows point at the new store; keep magic-byte + 5 MB checks, scan uploads at scale.
4. **XFF trust** — rate-limit IP reads `x-forwarded-for`/`x-real-ip`; behind proxies set trusted-proxy allowlist so limits key on the real client, not a spoofed header.
5. **Forgot-password rate limit** — add 5/min/IP guard + generic response + single-use expiring tokens (same pattern as login guard) before enabling reset.
6. **Legacy CSRF** — `mema-crm/` forms predate `mema_csrf()`; either route them through the new controllers or backport tokens; admin POST already 419s without token.
7. **Logs mask PII** — keep `Validator::maskPhone()` + `logErrorInfo()` (name+message ≤ 500 chars, no PII) on every new log line; audit for residual `$_POST`/phone dumps.
8. **CSP** — security headers ship (`nosniff/SAMEORIGIN/HSTS`), but no `Content-Security-Policy` yet; add restrictive CSP (self + Lucide/Chart.js CDN allowlist) and test with admin + CRM pages.
9. **Residual echoes** — a few legacy `echo` paths predate `e()`; sweep views for unescaped `<?= $var ?>` of user/DB content and replace with `<?= e($var) ?>`; JSON APIs must keep charset + no raw HTML reflection.

---
*PHP rebuild final delivery. Route shapes verified against `config/routes.php`; tables against `database/schema.sql`; seeds against `database/seeds.sql`; CRM against `src/CRM/CrmPipeline.php` + `config/crm.php`; uploads against `config/uploads.php` + `storage/uploads/.htaccess`; SEO against `config/seo.php`. `docs/REWORK.md` kept as Next.js reference only.*
