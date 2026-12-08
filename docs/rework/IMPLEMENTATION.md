# December 2026 React rework

## Active architecture

- React 19 / Next.js 16.5 App Router. The Node startup file is **server.cjs**, not the old root app.js.
- Prisma 6.19 with MySQL, a versioned initial migration and no default administrator password.
- Three.js signal rings are lazy-loaded behind actual router artwork. The scene pauses offscreen, in a hidden tab, on user pause and under reduced motion. Resize observers and GPU resources are cleaned up on unmount.
- The approved cinematic pass adds full-width product scenes, a glass navigation/dock, GSAP entrances and section choreography, and one desktop-only Lenis smooth-scroll owner. Touch and reduced-motion users keep native scrolling. Meaningful text is not faded, so contrast is preserved throughout the introduction.
- Public routes: `/`, `/m2m`, `/lipa`, `/m-kulima`, `/products`, `/products/[slug]`, `/packages`, `/about`, `/contact`, `/privacy`, `/cart`. `/agri-business` redirects.
- CRM: `/crm/login`, `/crm`, opportunities, leads, cases, credit, invoices, accounts, targets, knowledge, reports, WhatsApp and settings.
- `/crm/preview` intentionally exposes only the read-only design: no sample customer identities, fake sales statistics or database access.

## What is genuinely connected

- Public enquiries → MySQL leads. Anonymous enquiries are unassigned and visible to managers.
- Staff records → authenticated MySQL APIs with ownership restrictions; managers see all.
- Staff leads/opportunities/cases → persisted status updates.
- Dashboard/reports → scoped database aggregates, not browser-only values.
- CSV export → current filtered page, with spreadsheet formula neutralization.
- Financial/account creation → visible, existing lead IDs. Targets are manager-only, for the signed-in manager's account.
- Knowledge resources → manager-managed HTTPS document links, not pretend file uploads.
- Account settings → current-password-verified name/password change.
- Router order enquiry → one atomic Order + OrderItem write with server-repriced product snapshots.
- WhatsApp → review-before-send external link, not an embedded or falsely connected WhatsApp session.

## Intentional boundaries

- **No live M-Pesa/card processing:** no payment is taken or claimed. The checkout is an order enquiry. Build a separately approved Tanzanian payment integration before enabling payments.
- **No live coverage lookup:** staff must verify the exact address.
- **No simulated AI assistant:** the old route points staff to approved resources.
- **No automatic old-data migration:** new MySQL tables are not interchangeable with old PostgreSQL or PHP schemas. Back up/map/import separately.
- Existing EN/SW language storage is preserved; hero, navigation, primary enquiry flow and catalogue labels respond to the toggle. New long-form company/product editorial copy remains English pending a reviewed Kiswahili translation.
- Credit entries are a recorded-payment ledger, not an accounting reconciliation service. Invoice rows are saved survey records; automated PDF issuance, account import and live payment reconciliation are not implemented.
- Existing PHP implementations, legacy components and source assets are retained; they are not the new website's runtime. See `docs/CPANEL-HOSTING.md` for the upload allowlist.

## Content and assets

- Company identity, establishment, management and cooperative facts come from the supplied profile.
- Approximate six-Union / ~715 AMCOS / ~TSh 140bn figures are explicitly attributed as cumulative profile figures, not live metrics.
- Milling is explicitly inactive; retained Kiteto machinery is a possible restart capability only.
- Public M-Kulima page uses enquiry-based commodity trading, not unsupported agricultural financing claims or fixed commodity prices.
- `scripts/prepare-rework-assets.mjs` indexes supplied images into a locally generated `docs/rework/assets.json` (not versioned). The contact sheet was visually inspected. Selected assets are optimized under `public/media/`.
- Router tiles extract the actual supplied product art; no invented 3D hardware is passed off as a real device.
- `public/media/lipa-story.mp4` is the supplied Lipa film, click-to-play, no autoplay.
- Marketing photos/videos are user-supplied; management should confirm current offer language, consent and publishing rights.

## References used

- [Watermelon Hero 16](https://ui.watermelon.sh/block/hero-16): hero entrance/staging principles, adapted to the existing MEMA colors and assets.
- [Watermelon Astrix Dashboard](https://ui.watermelon.sh/dashboard/astrix-dashboard): metric/pipeline/toolbar/table organization, rewritten for MEMA's real data contracts.
- [21st / Moderato Cinematic Landing Hero](https://21st.dev/@jahed/components/cinematic-landing-hero): source fetched and studied for depth staging and GSAP lifecycle patterns; MEMA's implementation is original rather than the demo's phone UI or scroll sequence.
- Slider Revolution [Spatial Scenes](https://www.sliderrevolution.com/templates/spatial-scenes-3d-parallax-slider-wordpress/), [Liquid Glass Cursor](https://www.sliderrevolution.com/templates/liquid-glass-cursor-effect-hero/), and [Drop Line](https://www.sliderrevolution.com/templates/drop-line-streetwear-product-carousel-template/): layered composition, selective glass and product-focus inspiration. No WordPress plugin or licensed template assets were copied.
- Taste Skill guided real product imagery, restrained motion, consistent edges and typography. Its starter-specific automated `.wrap` rule is waived because this application uses the equivalent `.site-wrap` container. The skill checker also encountered an early Chrome exit; a full automated Taste gate pass is not claimed.

## Verification commands

```bash
npm test
npm run typecheck
npm run build
npm run test:http     # running production server required
npm run test:e2e      # installed Chrome required
npm audit
```

Development environment `.env` was not overwritten. A reachable MySQL server and credentials are required to verify create/read/update persistence and staff login end-to-end.

## Initial rework verification — superseded by the cinematic pass below

- Production build and standalone TypeScript check: passed.
- Unit/configuration/authentication tests: **14 passed**.
- Production HTTP smoke tests: **29 passed**, including anonymous API denial, cross-origin rejection and real unknown-product 404.
- Chrome browser tests: **13 passed**, including five automated WCAG A/AA checks. Public layouts were checked at 320, 390, 768, 1024 and 1440 pixels.
- Dependency audit: **0 known vulnerabilities** at verification time.
- Desktop and phone screenshots are in this directory. Marketing captures explicitly load lazy images before capture; screenshots use reduced motion.
- Measured contrast failures were corrected without changing the established red/lime/charcoal palette. Phone validation now focuses and describes its invalid field.
- JWT verification requires an expiry, HS256 and a positive safe-integer user ID. Monetary database columns use fixed-precision decimals.
- **Not verified:** authenticated MySQL login, create/read/update persistence, migration on cPanel, live deployment, full screen-reader usage and a complete automated Taste gate. Independent reviewer/tester launches failed because their configured model was unavailable; independent approval is not claimed.
- **Scope caveat:** relevant authored source and the supplied asset inventory were inspected, not literally every repository file.

### Final review score (local UI only)

**8/10 — PASS for inspected public pages and read-only CRM preview; production acceptance remains blocked on MySQL integration.**

- **jakub-krehel:** consistent controls, typography, alignment and brand color; corrected automated contrast failures; explicit enquiry/payment and read-only states. Long-form Kiswahili translation and manual assistive-technology review remain.
- **designer-skills:** headline-to-action hierarchy is clear; proximity and common regions group products and CRM metrics; similarity keeps peer controls recognizable; aligned edges preserve continuity; familiar icons use closure; quiet surfaces preserve foreground/background separation.
- **Top priorities:** verify MySQL workflows on staging; approve/translate editorial content and current offers; complete keyboard/screen-reader and authenticated workspace review.

## Current cinematic pass — 6 December 2026

See [CINEMATIC-REVIEW.md](CINEMATIC-REVIEW.md) for current evidence and the **9.0/10 local UI self-review**. Current checks: production build, TypeScript, 14 unit tests, 29 HTTP checks and 23 browser tests pass; ten of the browser tests audit accessibility at desktop/phone sizes. The homepage Lighthouse audit returned 100 for accessibility, best practices and SEO, with no reported failures. This is not a performance score or full WCAG certification.

Open [design-comparison.html](design-comparison.html) for the retained before screenshots beside the current website/CRM. Current captures use the `cinematic-` prefix. The Lipa hero uses a text-free crop from supplied `images/LIPA/5.jpg`, reproducible with `scripts/prepare-rework-assets.mjs`.

The public first frame now works with JavaScript disabled; only the decorative WebGL layer uses a local Suspense fallback. Changing reduced-motion preferences disposes its canvas. MySQL integration and deployment remain unverified and unchanged by this visual pass.
