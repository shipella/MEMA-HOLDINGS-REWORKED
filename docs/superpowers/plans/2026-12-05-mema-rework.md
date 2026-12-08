# MEMA Website and CRM Rework

**Kind:** Tanzanian connectivity, merchant payments and agricultural services.
**Goal:** Modernize the React website and CRM while preserving MEMA/Vodacom colors and targeting MySQL on cPanel Node.js hosting.
**Architecture:** Next.js App Router serves public pages and authenticated CRM APIs. Prisma 6 manages a new MySQL schema; existing PHP applications and SQL imports remain separate legacy implementations.
**Design:** White editorial shell, red product stages, charcoal typography and lime agricultural accents. Real supplied images lead; a lazy-loaded Three.js signal sculpture supports the connectivity hero, with static and reduced-motion fallbacks. Product pages are `/m2m`, `/lipa`, `/m-kulima`. No invented sales metrics or successful payment claims.
**References:** Watermelon Hero 16 (hero staging/entrance) and Astrix Dashboard (toolbar, metrics, filtered records). Taste Skill supplies spacing, restrained motion, equal edges and responsive quality checks. Actual MEMA contacts and supplied product facts override demonstration-only contact substitutions.

## Execution sequence

- [ ] Inventory authored source, legacy routes, supplied imagery, authentication and database dependencies. Do not read secrets or generated dependencies as application source.
- [x] Add route and configuration regression tests; run them before implementation.
- [x] Build shared navigation, footer, product cards, enquiry form, Three.js signal stage, and three distinct product heroes. Keep EN/SW and cart integration.
- [x] Rework supporting public routes and remove misleading agricultural finance/milling claims from active content.
- [x] Switch Prisma to MySQL; generate initial migration; secure bootstrap administrator credentials; never overwrite an existing database.
- [x] Replace CRM sample records with database-backed metrics, records, filtering, CSV export and validated creation/status changes. Require authenticated staff and ownership/admin scope.
- [x] Add cPanel Passenger startup, database seed, production-safe order handling and explicit coverage-enquiry messaging.
- [x] Typecheck, build, run unit/HTTP/browser checks, review source and screenshots, report final design score and limitations.
- [x] Write `docs/CPANEL-HOSTING.md` with deployment, backups, migration and rollback instructions.
- [ ] Verify authenticated login, saved enquiries/orders and CRM creation/status updates against a reachable MySQL staging database.

Inventory note: authored-source exploration and the 104-image inventory were completed; the literal read-every-file request is not claimed complete. See `docs/rework/IMPLEMENTATION.md` for the final local checks and review score.

## Acceptance

`npm test`, `npm run typecheck`, `npm run build` must pass. Public product pages must return 200, unauthenticated CRM must redirect to login, private APIs must reject anonymous calls. Broken database connections must show errors, never fabricated records or successful orders. Browser-check desktop and phone layouts and WebGL fallback. Database integration tests require a reachable MySQL instance and must be reported as blocked if unavailable.
