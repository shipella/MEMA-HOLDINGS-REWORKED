# CHANGELOG — MEMA Holdings

All notable changes, newest first. T10–T15 scope.

## [T15] — 2026-10-01 — PHP rebuild final delivery docs

### Added
- `docs/README.md` rewritten as PHP rebuild final delivery (12 sections):
  architecture (/public /includes /config /database /controllers /models
  /views /admin + Router/PdoStore/Models/CrmPipeline/AdminCMS),
  major changes (mysqli→PDO, DB-driven catalog/hero/FAQs/blog, KUMO cards,
  coverage, merchant journey, uploads outside webroot, SEO),
  DB changes (20 tables schema.sql + 33 product seed rows, leads
  source/service/customer, product_images etc),
  routes (pretty + admin + sitemap/robots + 301 legacy),
  admin (login/dashboard/products/services/categories/prices/banners/
  homepage/promos/blog/faqs/leads/inquiries/media/settings),
  CRM (Form→PDO→mema_crm source WEBSITE + dual-write opt + queue),
  assets (34 public/assets/img files, WebP pending, tokens/components/animations),
  deps (PHP8+ MySQL, no composer, Lucide CDN, Chart.js CRM),
  env (DB_* BASE_URL SHOP_WHATSAPP AUTH_SECRET DOWNLOAD_SECRET),
  migration/import (mysql schema+seeds, rotate Admin/Mema@2025,
  move uploads, prisma ref-only), preview URLs, remaining 9 items.
- `docs/REWORK.md` kept untouched as Next.js reference only.

## [T14] — 2026-10-01 — Preview test fix docs

### Added
- `tests/bootstrap.php` + `tests/smoke.php`: 101-assertion static smoke suite
  (`php tests/smoke.php`, exit 0). Covers homepage/nav/mobile/hero slider/
  product/service/search/forms inserts/admin login CRUD/blog/FAQ/contact/lead/
  CRM/images/responsive/404/SEO/security/mobile, no critical JS, no broken
  images/PHP/SQL/links.
- `docs/README.md`: architecture, changes, DB, routes, admin, CRM, assets,
  deps, env, migration/import, preview URL, remaining issues.
- `xlsx@^0.18.5` to `package.json` dependencies (CRM Excel import).

### Fixed
- `components/dot-grid.tsx`: removed hard `import { gsap } from 'gsap'`
  (`Module not found: Can't resolve 'gsap'` → 500 on `/crm/login`). Zero-dep
  rAF tween shim (`killTweensOf`/`to`, easeOutCubic + elastic tail); fixed
  `throttle` `unknown[]` typing and `ResizeObserver in window` narrowing.
- `lib/data/products.ts`: 12 catalogue images `/images/*` → `/assets/img/*`
  (were 404; only agri JPGs exist under `public/images`). Same for 4
  `components/hero-slider-v2.tsx` slides.
- `components/commerce/product-card.tsx`: `encodeURI(product.image)` →
  `encodeURI(decodeURI(product.image))` (was double-encoding `%20`→`%2520`).
- Cleared stale `.next` cache (phantom `hooks/use-cart.ts` parse error;
  canonical file is `hooks/use-cart.tsx`).
- `tests/smoke.php` needles corrected after run 1 (98/3): `HttpOnly`→
  `httpOnly` (Next cookies API), security-header scan widened to
  `next.config.mjs`+`config/uploads.php`, escaping check moved to
  `includes/helpers.php`. Final: **PASS 101 / FAIL 0**.
- Verified already-fixed: `coverage-checker.tsx` `??`/`||` parenthesised.

## [T13] — SEO/security (prior)

- `mema_seo_defaults`, `mema_sitemap_xml` (DB 200s only, 1h cache),
  `mema_robots_txt`; CSP/HSTS/X-Frame/X-Content headers in `next.config.mjs`;
  rate limits orders 10/h, coverage 30/h, leads 20/h, login 5/min;
  `maskPhone`/`logErrorInfo` (no PII in logs); `AUTH_SECRET` fail-closed.

## [T12] — Animations (prior)

- `components/animations/{reveal,stagger,counter,marquee}`; HeroV2
  clip-reveal + rAF mouse/scroll parallax; motion tokens in `lib/tokens.ts`;
  `prefers-reduced-motion` static fallbacks everywhere.

## [T11] — CRM (prior)

- `src/CRM/CrmPipeline.php` (`sync`/`push`, enabled flag); `POST /api/leads`
  multipart with 5MB pdf/jpg/png magic-byte check; `GET /api/leads` (auth,
  take 50, blob omitted); `/api/auth/login|me|logout` (HS256 12h JWT cookie
  `crm_session`, brute-force guard); `/crm/*` pages incl. Excel V-Account import.

## [T10] — AdminCMS (prior)

- `src/CMS/AdminCMS.php` + `AdminController` + `admin/index.php` gate:
  products/categories/services/hero slides/homepage sections/blog/FAQs/leads/
  requests/messages/media/settings/prices CRUD; whitelisted tables, int-cast
  pagination, slugify + unique checks, 5MB magic-byte uploads to
  `storage/uploads/` (outside webroot).
