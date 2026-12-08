# Vodacom storefront, commerce CRM and Lipa applications

**Goal:** Deliver the requested red/white storefront, editable catalogue, order/sales/invoice workflows and private Lipa onboarding.

**Explicit correction:** Hi-Vodacom X25 Max is hero artwork only. Never seed it as a sellable product, assign a price, or attach an add-to-cart action to its showcase.

## Execution order

- [x] Red/white public theme; new screenshot-inspired homepage with supplied X25 artwork; matching company page.
- [x] React Bits GlassSurface navigation, MEMA left / Vodacom right, Home and CRM login links.
- [x] MySQL catalogue schema, initial device/plan seed and manager editing of descriptions, prices, images, publication and stock. (Migration written; execution against a real MySQL database still pending — local `DATABASE_URL` is not MySQL and no local MySQL service was found.)
- [x] Explicit Add to cart controls for both devices and monthly plans; authoritative server pricing/stock validation.
- [x] CRM orders, recorded payments/sales, persisted line-item invoices and downloadable PDFs adapted from the supplied invoice project.
- [x] Conditional Company / NGO-Church-Institute / Personal Lipa form and required documents; private validated uploads; admin-only document review/download.
- [x] Additive migration file, tests, production build, browser review, deployment documentation and final UI score. (Database acceptance tests remain blocked until MySQL is available.)

## Data and security boundaries

Use a new catalogue table and new commercial invoices rather than destroying the old survey invoice records. Preserve immutable order/invoice line snapshots. Payment recording is a staff action, not a live payment-provider integration. Existing MySQL credentials are not overwritten; integration tests require a reachable database.

Product images are manager-uploaded, decoded/re-encoded WebP. Lipa files are limited PDF/JPEG/PNG uploads outside public web paths. Files use generated storage keys; private file reads require a manager session. No identity documents or bank details are forwarded to WhatsApp automatically. The supplied invoice's sample customers and personal payment accounts are not copied into production defaults.

Public catalogue preview must be explicitly enabled with `CATALOGUE_PREVIEW=true`; it is visibly labelled and does not authorize checkout. A failed production database query must not resurrect hidden/out-of-stock products from static fallback data.

## Acceptance

Test product/plan cart behavior and no X25 product entry; conditional validation for all three Lipa business types; anonymous read denial for admin records/files; rejected malformed/oversized uploads; invoice arithmetic and numbering; stock revalidation; red/white public routes at 320–1440px. Run unit, HTTP, browser, typecheck, build and dependency-audit checks. Report database tests as blocked if MySQL is unavailable rather than claiming persistence was verified.
