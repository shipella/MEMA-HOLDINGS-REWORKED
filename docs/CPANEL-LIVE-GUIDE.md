# MEMA cPanel live deployment — step-by-step guide

Use this guide to put the Next.js MEMA storefront and CRM live on cPanel. The application must run through **cPanel → Setup Node.js App** (Passenger). It is not a static PHP/HTML upload.

> **Safety rule:** never upload a filled `.env`, database dump, private uploads, `node_modules`, `.next`, or credentials into `public_html`. Keep the app and private uploads outside the web root.

## 0. What you need from the hosting provider

Ask/confirm in cPanel or with the host:

- Node.js **22.12+ or 24** in Setup Node.js App
- MySQL **8+**
- Terminal access in cPanel
- Ability to create a staging subdomain, for example `preview.mema.co.tz`
- Enough memory to build Next.js (preferably 2 GB or more)
- SSL/AutoSSL for the staging and live domains
- SMTP mailbox settings for invitation email

If the Node selector only offers an older Node version, do not deploy this build there until the host upgrades it.

## 1. Back up first

1. In cPanel, run a full backup or at least back up website files and export every existing database.
2. Download/keep an off-server copy.
3. Do not delete or overwrite the old site/database yet. The new app uses a **new empty MySQL database**.

## 2. Build the clean cPanel package on your computer

From the project folder in PowerShell:

```powershell
npm run icons:generate
npm run typecheck
npm test
npm run build
powershell -ExecutionPolicy Bypass -File scripts/package-cpanel.ps1
```

The last command creates `.cache\mema-cpanel-<timestamp>.zip`. It contains only the allowlisted Next.js app files and public assets. It excludes `.env`, `node_modules`, `.next`, `.cache`, `.git`, private uploads, backups, legacy PHP folders, `public/index.php`, and `.htaccess` rewrites.

Keep the ZIP in `.cache` on your computer. Do not extract it inside `public_html`.

## 3. Create the new production database

In **cPanel → MySQL Database Wizard**:

1. Create a new database, for example `YOURACCOUNT_mema_next` (cPanel will show the full prefixed name).
2. Create a dedicated database user with a new strong password.
3. Grant that user **ALL PRIVILEGES** on the new database for migrations and normal app use.
4. Save the full database name, full username, password, and host (`localhost` on most shared hosting) in a private password manager.

Do not use the old PHP database for the first migration.

## 4. Upload and extract the app outside `public_html`

Recommended locations:

```text
/home/YOUR_CPANEL_USERNAME/mema-app
/home/YOUR_CPANEL_USERNAME/mema-private-uploads
```

1. Open **File Manager**.
2. Go to the cPanel home directory, **not** `public_html`.
3. Create `mema-app` if it does not exist.
4. Upload the ZIP from `.cache` into the home directory.
5. Extract it into `mema-app`.
6. Confirm `mema-app/package.json`, `mema-app/server.cjs`, `mema-app/prisma/schema.prisma`, and `mema-app/public/favicon.ico` are directly inside `mema-app`. If extraction created `mema-app/mema-app/...`, move the inner contents up one level.
7. Create `mema-private-uploads` beside `mema-app`. Set permissions to `700` if File Manager allows it. The Node app user must be able to write there.

## 5. Create the Node application

In **cPanel → Setup Node.js App → Create Application**, use:

| Field | Value |
|---|---|
| Node.js version | 22.12+ or 24 |
| Application mode | Production |
| Application root | `mema-app` |
| Application URL | staging subdomain first, for example `preview.mema.co.tz` |
| Application startup file | `server.cjs` |

Do not choose the legacy `app.js` file.

### Generate secrets privately

Run these on your own computer or in cPanel Terminal. Never paste the results into chat, email, screenshots, or Git.

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"  # AUTH_SECRET
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"  # CRM_MFA_KEY
```

Use `.env.cpanel.example` as the checklist. In **Setup Node.js App → Environment variables**, set at least:

```dotenv
NODE_ENV=production
DATABASE_URL=mysql://CPANEL_DB_USER:URL_ENCODED_PASSWORD@localhost:3306/CPANEL_DB_NAME
AUTH_SECRET=<48-byte hex value generated above>
CRM_MFA_KEY=<64-character hex value generated above>
CRM_MFA_REQUIRED=false
APP_BASE_URL=https://preview.mema.co.tz
NEXT_PUBLIC_MEMA_WHATSAPP=255753221868
PRIVATE_UPLOAD_DIR=/home/YOUR_CPANEL_USERNAME/mema-private-uploads
TRUSTED_PROXY_HOPS=0
SMTP_HOST=<mail host>
SMTP_PORT=587
SMTP_USER=<mailbox user>
SMTP_PASS=<mailbox password>
SMTP_FROM=noreply@mema.co.tz
SMTP_FROM_NAME=MEMA Holdings
SMTP_SECURE=tls
ADMIN_EMAIL=info@mema.co.tz
ADMIN_PASSWORD=<new unique password, at least 16 characters>
```

Notes:

- Percent-encode `@`, `#`, `:`, `/`, `%`, and similar characters in the database password inside `DATABASE_URL`. A generated alphanumeric database password avoids most encoding errors.
- `APP_BASE_URL` must be the exact HTTPS origin used in the browser, including `www` only if that is the canonical host. A mismatch causes CRM `Invalid origin` errors and wrong invitation links.
- Keep `CRM_MFA_REQUIRED=false` only during first enrollment. Turn it to `true` after §9 passes.
- Leave `CATALOGUE_PREVIEW` and `MEMA_CRM_UI_FIXTURES` unset in production.
- Passenger supplies `PORT`; do not invent a conflicting port unless the host instructs otherwise.
- Save the app. Run **Restart** once so cPanel creates the virtual environment.

## 6. Install, migrate, seed, and build in Terminal

1. Open **cPanel → Terminal**.
2. Copy and run the virtual-environment activation command shown on the Setup Node.js App page. It looks like:

```bash
source /home/YOUR_CPANEL_USERNAME/nodevenv/mema-app/<node-version>/bin/activate
```

3. Enter the app folder and confirm the versions:

```bash
cd /home/YOUR_CPANEL_USERNAME/mema-app
node -v
npm -v
```

4. If the Terminal shell does not inherit the Setup Node.js App variables, export the same values in that shell or create a restricted `mema-app/.env` file with the same values and `chmod 600 .env`. Never print the file contents.
5. Run the production preflight. It prints errors/warnings only, never secret values:

```bash
npm run prod:preflight
```

Fix every **ERROR** before continuing.

6. Install with development dependencies because Prisma/TypeScript are needed for the build:

```bash
npm ci --include=dev
npm run db:generate
npm run db:migrate
npm run db:seed
npm run db:seed:catalogue
npm run typecheck
npm run build
npm run prod:preflight
```

`db:seed` creates the administrator from `ADMIN_EMAIL`/`ADMIN_PASSWORD`. It does not overwrite an existing account. After seeding succeeds, remove `ADMIN_PASSWORD` from the cPanel environment variables and restart the app.

## 7. Enable SSL and restart

1. In **cPanel → SSL/TLS Status**, run AutoSSL for the staging subdomain.
2. In **Domains**, enable **Force HTTPS Redirect** only after the certificate is active.
3. In **Setup Node.js App**, click **Restart**.
4. Open Passenger/Node app logs if the page shows 503 or 500.

## 8. Staging acceptance test — do not skip

Test with the staging URL before pointing the live domain:

### Public site

- `/`, `/m2m`, `/products`, `/packages`, `/lipa`, `/m-kulima`, `/about`, `/contact`, `/cart`, `/privacy`
- Browser tab shows the MEMA icon. Directly open `/favicon.ico`, `/icon.png`, and `/apple-icon.png`.
- Desktop dock and mobile menu navigate to the **top** of each new page.
- Product/plan cards show correct prices, images, stock/unavailable states, and Add to cart controls.
- Add a device and a plan, change quantities, reload, and confirm the bag persists.
- Submit a test order and confirm it appears in **CRM → Orders** as `PENDING`.
- Submit a test enquiry and confirm it appears in **CRM → Leads & customers**.
- Submit a test Lipa application with a small valid PDF/image and confirm staff can open the private document in CRM.
- On `/m-kulima`, submit the enquiry form with a real test email address. Confirm it appears in **CRM → M-Kulima enquiries**, the automatic acknowledgement arrives, and the CRM **Resend email** button works. SMTP must be configured for delivery; without SMTP the enquiry is still saved and CRM records the failed attempt.

### CRM and access control

- Sign in as the seeded administrator.
- Confirm Dashboard, Catalogue, Orders, Sales, Commercial invoices, Lipa, M-Kulima enquiries, Targets, Reports, Knowledge base, Staff accounts, and Settings load according to the administrator account.
- In **Staff accounts**, confirm role tags **Manager**, **Director**, **Supervisor**, and **Sales Agent** are available.
- Create a test Sales Agent, deactivate it, confirm sign-in/session access fails, then reactivate or delete the test account after testing.
- As a Manager-role test account, assign a monthly Packages/Routers/SME target and download the target Excel report.
- Upload a profile photo in Settings and confirm it appears in the sidebar/profile menu.
- As Administrator only, upload a Knowledge Base PDF. As a non-admin test account, confirm upload is denied but download works if the Knowledge Base module is enabled.
- Sign out. `/crm` and a protected API such as `/api/crm/leads` must redirect/401 for anonymous users.

### Sales documents

- Create a test commercial invoice from a test order, record a part payment, download the PDF, and confirm totals match.
- Download M2M Sales, Lipa, Mkulima, and Sales Targets Excel reports from Reports/Targets and open each file.

## 9. Staff onboarding and 2FA verification

Do this on staging before enabling enforcement:

1. For the seeded administrator, run in Terminal:

```bash
npm run crm:mfa:setup -- info@mema.co.tz
```

Keep the one-hour setup code private and give it only to the verified account owner.

2. Sign in with password, enter the setup code, scan the QR code with an authenticator app, and enter the six-digit code.
3. Save the eight recovery codes in a password manager. Sign out and sign back in with the authenticator.
4. In **CRM → Staff accounts**, invite a test Manager and a test Sales Agent. Confirm the email arrives.
5. Open the invitation link, set a password, sign in, complete QR/TOTP enrollment, and save recovery codes.
6. Confirm the Sales Agent can only see the CRM sections selected by the administrator.
7. Deactivate the test account and confirm its existing session is revoked.
8. Only after administrator and managers are enrolled, set `CRM_MFA_REQUIRED=true` in Setup Node.js App and restart.

If email cannot be sent, fix SMTP first or use the administrator MFA setup-code process in Terminal. Pending staff remain visible in Staff accounts and can be re-invited. Run this before the optional `npm prune --omit=dev` in §11, or reinstall dev dependencies with `npm ci --include=dev` first.

## 10. Put the live domain on the app

After staging passes:

1. Back up staging database/files again.
2. In Setup Node.js App, change **Application URL** to the live domain (or create the live mapping using the host’s Passenger/domain procedure).
3. Change `APP_BASE_URL` to the exact live HTTPS origin.
4. Run AutoSSL for the live domain and enable Force HTTPS after the certificate is active.
5. If `NEXT_PUBLIC_MEMA_WHATSAPP` changed, rebuild (`npm run build`) because public variables are baked into the browser bundle.
6. Click **Restart**.
7. Repeat the critical checks on the live URL: homepage, products/cart, test order, CRM login, invitation link origin, and MFA sign-in.

Never copy the old PHP `.htaccess` over Passenger’s generated rules. If an old PHP page appears, the domain is mapped to the wrong app/root or old rewrite rules are still present.

## 11. Optional production trimming

After a successful production build, you may run:

```bash
npm prune --omit=dev
```

This removes build/dev packages to reduce disk use. Before any future migration/build, restore them with `npm ci --include=dev`. Keep `.next`, generated Prisma output, and `package-lock.json`.

## 12. Backups, updates, and rollback

### Backups

- Back up MySQL daily and keep off-server copies.
- Back up `mema-private-uploads` with the database; Lipa/Knowledge files are useless without their database records.
- Back up environment-variable values in a password manager, especially `AUTH_SECRET` and `CRM_MFA_KEY`.
- Periodically test restoring the database into a spare database.

### Updates

1. Take fresh file/database backups.
2. Build a new package with `scripts/package-cpanel.ps1`.
3. Extract it into a new folder such as `mema-app-next` beside the live app.
4. Install, migrate, typecheck, and build in that folder with staging variables.
5. Test staging.
6. Switch the live Node app to the new folder using the host’s Setup Node.js App procedure, or carefully replace the live folder during a maintenance window after preserving the previous release ZIP/folder.
7. Restart and repeat smoke tests.

### Rollback

- Stop/restart is not a rollback. Restore the previous release folder/ZIP and restart.
- If a migration changed the database incompatibly, restore the pre-update database export as well.
- Never run `prisma migrate reset` or `db push --accept-data-loss` on production.

## 13. Security checklist for live operation

- Rotate `AUTH_SECRET` only intentionally: it invalidates all sessions.
- Back up `CRM_MFA_KEY` offline. Losing it requires staff MFA re-enrollment.
- Remove `ADMIN_PASSWORD` after bootstrap.
- Deactivate staff accounts immediately when people leave; deactivation revokes sessions.
- Keep database user limited to the application database credentials in the Node environment; never expose MySQL publicly.
- Keep `.env` permissions restricted and outside `public_html`.
- Keep private uploads outside the web root and download them only through authenticated CRM routes.
- Review Passenger/app logs and failed sign-ins regularly.
- Apply updates on staging first, then migrate/build/restart production.
- Confirm HTTPS cookies are Secure in browser developer tools after going live.

## 14. Troubleshooting

| Problem | Check |
|---|---|
| Passenger 503 | Node version, startup file `server.cjs`, completed build, app/Passenger logs |
| 500 database error | Full cPanel-prefixed DB name/user, encoded password, host, completed migrations |
| Prisma engine error | Re-run `npm ci --include=dev` and `npm run db:generate` on the Linux server |
| Build killed/out of memory | Ask host for more build RAM or build in a matching Linux staging environment |
| CRM `Invalid origin` | Browser origin exactly equals `APP_BASE_URL`; check `www` and staging/live mismatch |
| Login loop on HTTPS | Force HTTPS/AutoSSL active, `NODE_ENV=production`, correct domain after restart |
| Invitation email missing | SMTP host/port/user/pass/from, mailbox sending permission, `APP_BASE_URL`, spam folder |
| Upload fails | `PRIVATE_UPLOAD_DIR` absolute, outside web root, writable by Node user; PDF/image valid and within size limits |
| Images or favicon old/missing | Hard refresh; confirm `/favicon.ico`, `/icon.png`, `public/media`, and `public/assets/img` were extracted |
| Old PHP page appears | Wrong app URL mapping/root or old PHP rewrite rules; Passenger must own the live domain |

## Go-live gate

Do not switch the live domain until all are true:

- `npm run prod:preflight` has no errors
- `npm run typecheck` and `npm run build` pass on the server
- Test order and enquiry reach the CRM
- Administrator MFA sign-in works
- A test invitation email and first-sign-in 2FA enrollment work
- Private PDF upload/download works
- Anonymous CRM/API access is denied
- Full backup and rollback package exist off-server
