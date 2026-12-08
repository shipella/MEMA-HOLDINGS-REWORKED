# MEMA Website

A MEMA business website and administration workspace, containing Next.js and related backend sources.

## Current React rework (December 2026)

The active website is **React / Next.js 16.5 + MySQL**, with Three.js connectivity visuals and a redesigned staff workspace.

- Main products: `/m2m`, `/lipa`, `/m-kulima`.
- Staff sign-in: `/crm/login`; read-only visual preview: `/crm/preview`.
- **Hosting guide:** [Deploy with cPanel Node.js and MySQL](docs/CPANEL-HOSTING.md).
- [Implementation details and limits](docs/rework/IMPLEMENTATION.md).
- Database schema: `prisma/schema.prisma`; use a **new empty MySQL database**, not legacy PHP SQL imports.
- cPanel startup: **`server.cjs`**, not `app.js`.

```bash
npm ci --include=dev
npm run db:generate
# Configure DATABASE_URL and AUTH_SECRET privately before using CRM.
npm run dev
```

Verify with `npm test`, `npm run typecheck`, and `npm run build`. With the site running, use `npm run test:http` and `npm run test:e2e` (Chrome installed; override `PLAYWRIGHT_CHANNEL` if necessary).

Checkout is an **order enquiry**, not live M-Pesa/card collection. MySQL must be configured to save enquiries and staff records.

**Author / project developer:** [Brian Shipella](https://github.com/shipella)  
**Developer signature:** **SHIPELLA.STUDIO**

[Portfolio](https://shipella.github.io/#page4) · [Repository](https://github.com/shipella/MEMA-HOLDINGS-REWORKED)

## Screenshots

Current screenshots (December 2026) from the live build at [preview.mema.co.tz](https://preview.mema.co.tz): homepage hero, devices catalogue, product detail, and internet plans.

<a href="SCREENSHOT/current-2026-12-home.png"><img src="SCREENSHOT/current-2026-12-home.png" alt="MEMA Website — homepage hero (current build)" width="260" loading="lazy"></a>
<a href="SCREENSHOT/current-2026-12-products.png"><img src="SCREENSHOT/current-2026-12-products.png" alt="MEMA Website — devices catalogue (current build)" width="260" loading="lazy"></a>
<a href="SCREENSHOT/current-2026-12-product-detail.png"><img src="SCREENSHOT/current-2026-12-product-detail.png" alt="MEMA Website — product detail (current build)" width="260" loading="lazy"></a>
<a href="SCREENSHOT/current-2026-12-packages.png"><img src="SCREENSHOT/current-2026-12-packages.png" alt="MEMA Website — internet plans (current build)" width="260" loading="lazy"></a>

[Browse all screenshots](SCREENSHOT/)

## Local setup

```powershell
npm ci
# Configure local environment using the supplied example and backend documentation.
npm run dev
```

Dependencies are restored from the committed manifests and lockfiles. Internet access is required for dependency downloads and any external services used by the application. Local SDK paths, real environment files, account sessions and signing credentials are intentionally excluded.

## Repository contents

Source, required application assets, dependency manifests/lockfiles, tests and project screenshots are versioned. Generated dependency folders, build outputs, caches, temporary files and installer binaries are not.

APK / AAB / WGT downloads belong in [GitHub Releases](https://github.com/shipella/MEMA-HOLDINGS-REWORKED/releases), not Git source history. Release availability and verification are recorded separately; this source import is not a claim that every app was freshly built or device-tested.

See [publishing and configuration notes](PUBLISHING.md) before rebuilding or updating this repository.

## Credit and licensing

Maintained and organized by **Brian Shipella — SHIPELLA.STUDIO**. Existing third-party authorship, trademarks, dependency licenses and attribution are preserved. A project credit does not transfer ownership of third-party assets or imply affiliation with external services. Where no license is supplied, no new reuse license is granted by this import.
