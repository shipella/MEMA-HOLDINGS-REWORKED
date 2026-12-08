# Red/white storefront review — 6 December 2026

## Scope

Local visual and interaction review of the homepage, shared partner navigation,
company page, catalogue/cart, conditional Lipa forms and synthetic commerce CRM
screens. This is a local self-review, not independent sign-off, database
acceptance, legal approval or a production-readiness certificate.

Primary: jakub-krehel `better-interface`, with accessibility, layout, writing,
typography, colors and UI domain skills.
Secondary: visual hierarchy and all six Gestalt perception laws.
Standalone `interface-review` and `break` skills were not available in this
session's skill catalogue; no pass from those tools is claimed.

## Findings addressed

| Domain | Finding | Resolution |
|---|---|---|
| Layout | New mobile Home shortcut pushed the partner caption 2 px outside a 320 px viewport. | Hide the redundant tiny partner caption only at the narrowest breakpoint; keep the Vodacom mark. |
| Color | Connectivity-card utility labels measured 3.26:1 against the new pale surface. | Use the shared readable muted text color; rerun contrast audits. |
| Accessibility | “Add DEVICE to cart” did not contain the contiguous visible label “Add to cart.” | Accessible names begin with the visible action in the selected language, then identify the item. Add WCAG 2.1 A checks to the browser suite. |
| Layout | Details rows lost their native marker when changed to grid display. | Add an explicit plus/minus disclosure indicator while retaining native keyboard interaction. |
| Interaction | Order cancellation could restore stock irreversibly without confirmation. | Add a native confirmation explaining the stock restoration and inability to reopen the order. |
| Typography | Small form input text could trigger iOS focus zoom. | Use 16 px public/CRM input text on narrow screens. |
| Writing | Mixed device/monthly-plan totals and WhatsApp follow-up could imply a selected payment method. | Separate one-time and first-month totals, label plan lines as first month and explicitly state that no payment was collected. |
| UI | Narrow invoice previews clipped table columns. | Use a contained wrapping table and preserve the PDF download as the full document format. |
| Privacy | A no-JavaScript native form must not put applicant/bank details in a GET query string. | Give Lipa an explicit multipart POST action and no-JavaScript guidance; make checkout use POST as well. |

## Perceptual review

- **Entry point:** the supplied X25 Max is a showcase, framed by oversized type.
  No device price or sale action is attached to that image.
- **Eye flow:** hero → Explore devices / View plans → business sections.
- **Weight / emphasis:** one filled primary hero action; quieter secondary plan link.
- **Proximity:** labels stay with inputs; related form fields and actions are grouped.
- **Similarity:** device/plan cart actions and form controls share a visual vocabulary.
- **Closure:** aligned editorial columns imply structure without extra framing.
- **Common region:** GlassSurface contains navigation; white form sections contain
  application tasks; invoice previews are distinct from payment-recording controls.
- **Continuity:** shared section edges, numbered Lipa groups and persistent site
  navigation maintain a clear path on desktop and narrow screens.
- **Figure-ground:** product/type overlap is deliberately confined to the showcase;
  action labels and form text remain on clear surfaces.

## Evidence

Screenshots are under `docs/rework/vodacom/`:

- `home-desktop.png`, `home-mobile.png`, `about-desktop.png`
- `lipa-application.png`
- `crm-catalogue-fixture.png`, `invoice-preview-fixture.png`
- `synthetic-invoice-test.pdf`

Fixtures are visibly synthetic and do not demonstrate MySQL persistence.
The older cinematic comparison remains historical, not the current red/white design.

## Release limitations and priorities

1. Configure a real test MySQL connection privately, apply the additive migration
   and run the complete acceptance list in `COMMERCE-SETUP.md`. Current local
   `DATABASE_URL` is not a MySQL URL and was preserved.
2. Set a private upload directory outside the document root; establish document
   retention, authorized staff, encrypted backups and PDF malware scanning before
   collecting real NIDA or bank documents.
3. Verify issuer/payment instructions, seed prices/stock, the final hosted domain
   and cPanel proxy/body-size settings before public deployment.

No real-database CRUD, payment reconciliation, production deployment, screen-reader
session, Safari/on-device testing, 200% browser-zoom test or performance benchmark
is claimed. Full localization, large-list pagination and fiscal EFD integration
are not part of this delivered slice.

## Final verification (6 December 2026)

- `npm run build` — passes (webpack; Turbopack timed out on this machine and the
  default build script now uses `--webpack`). 49 routes generated.
- `npm run typecheck` — passes.
- `npm test` — 22/22 pass.
- `npm run test:commerce-server` — 5/5 pass (upload validation/re-encoding,
  streamed multipart limits, multi-page PDF).
- `npm run test:http` — 47/47 pass (public routes, anonymous-access denial,
  invalid-write rejection).
- `npm run test:e2e` — 37 passed, 5 fixture tests skipped (they run separately).
- `npm run test:commerce-ui` — 5/5 pass against synthetic API fixtures on an
  isolated port-3001 server with a temporary session secret.
- Homepage Lighthouse — accessibility 100, best practices 100, SEO 100, no
  failures (`docs/rework/vodacom/lighthouse-home.json`). Performance not benchmarked.
- `npm audit --omit=dev` — 0 vulnerabilities.

⭐ Final Review Score (local UI self-assessment):
- Score: 8.5/10
- Verdict: PASS for the interface slice; NOT production-ready until the MySQL
  acceptance below is completed.
- jakub-krehel findings: mobile overflow, contrast, accessible-name and
  narrow-invoice issues above — all fixed and re-verified.
- designer-skills findings: hierarchy, proximity, similarity, closure,
  common-region, continuity and figure-ground reviewed; one emphasis zone on the
  hero, paired labels/controls, contained form/invoice regions.
- Top priorities: (1) real MySQL migration + acceptance tests; (2) private
  upload directory outside the document root plus retention/malware process;
  (3) verify seed prices/stock and issuer payment details before publishing.

## Update - local MySQL test database (same day)

Portable MariaDB 11.4.4 runs locally on 127.0.0.1:3307 (database mema_test) via scripts\local-mysql.ps1. Both migrations applied; administrator seeded; catalogue seeded with 18 entries. Verified against the real database: admin login (Admin role), CRM catalogue/orders/invoices/Lipa reads, a persisted test order (MEMA-20261206-5F66), and the 47-check HTTP suite. Remaining before production: concurrent stock-reservation test, synthetic Lipa document round-trip, private upload directory + retention/malware process on the host, and cPanel environment configuration.


## Update - logo, mobile, parallax, details, plans, map, M-Kulima gallery

- Transparent MEMA logo generated from the supplied alpha source (mema-logo-transparent.png) plus a white monochrome variant for dark/red surfaces; white CSS boxes around the mark removed (login brand, footer).
- Mobile: audited 390px and 320px on home, products, packages, m-kulima, lipa, about, product detail and cart - no horizontal overflow. Mobile menu now animates in with staggered links.
- Homepage X25: 3D mouse parallax (GSAP quickTo rotationX/Y + translation, counter-moving headline), fine-pointer/no-preference only, resets on leave.
- Device/plan details restored and enriched: View details links on every card; detail page has spec facts (type, network, speed, billing, availability), features, perks and quantity/add-to-cart.
- Plans now start at 10 Mbps (5 Mbps unpublished in seed and database), sorted ascending, 4G tab default; every plan uses the Vodacom red logo as its cart/catalogue icon.
- Office location section on the homepage with live Google Map embed at -6.777929516212716, 39.25574493776398 (Victoria House, New Bagamoyo Road) and a Get directions link.
- M-Kulima: commodity cards with images for Coffee, Sesame, Pigeon peas, Tobacco and Cashew nuts, plus a React Bits CircularGallery (WebGL, drag/scroll/keyboard, click-to-open) of cooperative engagement photos from images/MKULIMA, optimized to public/media/kulima-gallery-*.webp.
- Verification: unit 23/23, HTTP 47/47, CRM fixtures 6/6, full browser suite green after gallery contrast fix (accessibility 18/18 rerun), production build passes. Screenshots in docs/rework/vodacom/.

