# Storefront, commerce CRM and Lipa

## What changed

- Red/white public shell and company page; supplied X25 Max image is hero-only artwork.
- React Bits GlassSurface navigation: MEMA left, Vodacom right, visible Home and CRM Login.
- Devices and monthly plans use `catalogue_entries`, including publication and stock controls.
- `/crm/catalogue`, `/crm/orders`, `/crm/sales`, `/crm/sales-invoices`, `/crm/lipa`.
- Commercial invoices are separate from legacy survey invoices. Their issuer, lines and payment instructions are snapshots. PDFs adapt the supplied invoice maker’s bill-to, line-item, discount, balance and payment sections. Sample customer/bank accounts are not copied.
- Lipa has distinct conditional document requirements, required company bank fields and the personal no-M-Pesa confirmation.

## Database prerequisite

A local MariaDB test database is now configured and verified (6 Dec 2026):
portable MariaDB 11.4.4 on `127.0.0.1:3307`, database `mema_test`, both migrations
applied, admin seeded and catalogue seeded (18 entries). Login, CRM catalogue/
orders reads and a real order write were verified against it.

Manage it with:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\local-mysql.ps1 init    # first-time setup
powershell -ExecutionPolicy Bypass -File scripts\local-mysql.ps1 start
powershell -ExecutionPolicy Bypass -File scripts\local-mysql.ps1 stop
powershell -ExecutionPolicy Bypass -File scripts\local-mysql.ps1 status
```

Binaries, data and generated passwords live only under `.cache\` (gitignored).
`.env` points `DATABASE_URL` at `mema_test` and holds the local admin credentials
in `ADMIN_EMAIL`/`ADMIN_PASSWORD` — never commit `.env`.

Still to verify against a real concurrent workload: competing stock reservations
and the full Lipa document round-trip with synthetic files. Production uses the
cPanel MySQL database via environment variables, not chat. After backup and
schema review:

```text
npm run db:generate
npm run db:migrate
npm run db:seed
npm run db:seed:catalogue
npm run build
```

Catalogue seeding only inserts missing IDs; it does not overwrite CRM changes.
It deliberately excludes the X25 showcase. Prices/features in the seed come from the
existing catalogue; staff must verify them before publishing.

`CATALOGUE_PREVIEW=true` is only for visual development: it enables the existing
catalogue as a visibly labelled preview when MySQL fails. It does **not** enable
order persistence. Leave it unset in production. A database failure must not
silently republish hidden or unavailable products.

## Upload hosting

Set `PRIVATE_UPLOAD_DIR` to an absolute writable folder **outside cPanel’s document
root**, for example `/home/ACCOUNT/mema-private`. Do not map it into Apache static
hosting. The default project-local `private-uploads` is gitignored and suitable
only if the project itself is outside the document root. The app rejects paths
inside its `public`, `images` or `.next` folders; it cannot infer every possible
Apache alias, so the host must check that configuration too.

Allow 50 MB multipart bodies in the reverse proxy, with an appropriate timeout.
Each file is limited to 5 MB, with 25 files and 50 MB request limits.
JPEG/PNG uploads are decoded and re-encoded as WebP, removing supplied metadata.
PDFs use signature checks, are delivered as attachments and are **not malware
scanned**. Add antivirus/quarantine before accepting untrusted production PDFs.

Only administrator-equivalent roles may upload catalogue images, edit catalogue,
change orders, issue invoices, record payments, or review/download Lipa documents.
Public image URLs only serve assets explicitly marked public. Lipa documents are
never exposed through that route or automatically sent to WhatsApp.

Define a document retention period, authorized staff list, encrypted disk/backups
and deletion process before collecting real NIDA/bank documents. Application JSON
contains sensitive information and must not be copied to analytics or logs.

## Order and accounting conventions

- Checkout records an enquiry; no live M-Pesa/card charge is initiated.
- Device prices are one-time; plan prices represent the first month. No recurring
  mandate is created.
- Server resolves IDs against published database entries and ignores client prices.
- Stock is checked at enquiry submission and decremented transactionally on staff
  confirmation, not on initial enquiry. Cancellation restores reserved tracked stock.
- Payment recording is a privileged assertion that money was already received,
  not a provider reconciliation integration.
- Invoices have collision-resistant references, not gapless fiscal numbering.
- Current catalogue/invoice entry supports whole TSh; database amounts retain
  `DECIMAL(18,2)`. PDFs are not fiscal EFD receipts.
- CRM lists are bounded (500 catalogue entries, 200 orders/invoices/payments,
  100 applications). Large operations will need pagination.

## Required real-database acceptance

1. Apply the additive migration to a disposable test database; compare schema.
2. Seed an administrator; sign in, create/edit/publish a device and monthly plan.
3. Upload an image; verify the public catalogue and dynamically added product URL.
4. Add device + plan, submit an order; verify authoritative prices and saved lines.
5. Confirm two competing orders against one tracked unit: only one may reserve it.
6. Cancel a reserved order; verify exactly one stock restoration.
7. Issue an order invoice; verify totals, PDF, and duplicate-order protection.
8. Record partial/full payments; test duplicate references and overpayments.
9. Submit each Lipa type with synthetic documents; review and download as admin.
10. Confirm a sales-agent session cannot read any Lipa details or private documents.

Browser request fixtures may verify UI behavior, but are not database evidence.

## Local checks

- `npm test` — pure contracts, authentication and existing regression checks.
- `npm run test:commerce-server` — real file validation/re-encoding, multipart
  byte limits and multi-page PDF generation; no database dependency.
- `npm run test:http` — public rendering, anonymous-access denial and invalid writes.
- `npm run test:e2e` — real browser public workflows and automated accessibility.
  Catalogue interactions require seeded MySQL or explicitly labelled preview mode.
- `npm run test:commerce-ui` — starts an isolated port-3001 server with a random
  temporary session secret, runs browser tests against synthetic API fixtures, then
  stops that server. It does not modify `.env` or authenticate against MySQL.
  The fixture-only tests are skipped in the ordinary browser suite.

Generated `docs/rework/vodacom/*fixture*` captures and `synthetic-invoice-test.pdf`
(not versioned) contain synthetic test data, never real customer records.
