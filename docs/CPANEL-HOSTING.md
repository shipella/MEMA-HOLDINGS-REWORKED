# Host the new MEMA website on cPanel

For the current step-by-step live checklist (package script, environment variables, MFA/onboarding verification, backups, and rollback), use [CPANEL-LIVE-GUIDE.md](CPANEL-LIVE-GUIDE.md).

This guide is for the **Next.js/React application**, with **MySQL** and cPanel’s **Setup Node.js App** (visible in your screenshot). Do not follow the older PHP/PostgreSQL instructions in `docs/REWORK.md` for this build.

## 1. Before uploading

- Make a complete cPanel backup: website files **and** database export. Keep an off-server copy.
- Test on a staging subdomain first, for example `preview.mema.co.tz`.
- Ask your host for **Node 22.12+ or Node 24**, MySQL 8+, SSH/Terminal access, and enough build RAM (preferably 2 GB or more). The Node selector must actually offer a compatible version.
- The app must run as a Node application, **not** as a static HTML export. API routes, staff sessions and MySQL require a running server.
- The project contains older PHP implementations. They are retained for reference, not used by the new React app. **Do not import their SQL schemas into the new database.**

## 2. Create a NEW MySQL database

In **cPanel → MySQL Database Wizard**:

1. Create an empty database, for example `youraccount_mema_next`.
2. Create a dedicated user with a strong unique password.
3. Assign that user to the new database with the necessary privileges for initial migrations.
4. Record the **full cPanel-prefixed** username/database name and the MySQL hostname.

Keep your existing database untouched. This is a fresh-schema setup, **not** an automatic PostgreSQL/PHP data conversion. If you need existing customer data migrated, map and test a separate import against a backup first.

## 3. Upload the application outside public_html

Recommended application root: `/home/YOUR_CPANEL_USERNAME/mema-app`.

Upload:

```text
app/                 components/          hooks/
lib/                 dictionaries/        styles/
prisma/              public/
package.json         package-lock.json    tsconfig.json
next-env.d.ts        next.config.mjs      postcss.config.mjs
proxy.ts             server.cjs
```

Use the prepared `public/media/` WebP assets and the existing router files in `public/assets/img/`. Keep required fonts/images in `public`.

**Do NOT upload:**

- Local `.env`, database dumps, credentials, `.git/`, `node_modules/`, Windows `.next/`.
- `backup/`, `storage/`, `admin/`, `controllers/`, `models/`, `views/`, `includes/`, `src/`, `mema-crm/`, `WEBSITE/` or the legacy `app.js`.
- Raw `images/` media library, screenshot/test reports or development logs (the selected media has already been optimized into `public/media/`).
- PHP files under `public/`: copy only public assets required by Next.js. Node does not execute PHP.

Never put a ZIP containing secrets in `public_html`.

## 4. Configure Setup Node.js App

In **cPanel → Setup Node.js App → Create Application**:

| Setting | Value |
|---|---|
| Node.js version | 22.12+ or 24 |
| Application mode | Production |
| Application root | `mema-app` |
| Application URL | Your staging subdomain first |
| Application startup file | **`server.cjs`** |

Do **not** select the repository’s legacy `app.js` as startup file. Passenger provides the listening port; `server.cjs` uses it.

Add environment variables (use actual values, not these examples):

```dotenv
NODE_ENV=production
DATABASE_URL=mysql://CPANEL_DB_USER:URL_ENCODED_PASSWORD@localhost:3306/CPANEL_DB_NAME
AUTH_SECRET=AT_LEAST_32_RANDOM_CHARACTERS
APP_BASE_URL=https://preview.mema.co.tz
NEXT_PUBLIC_MEMA_WHATSAPP=255753221868
ADMIN_EMAIL=YOUR_STAFF_ADMIN_EMAIL
ADMIN_PASSWORD=A_NEW_UNIQUE_PASSWORD_AT_LEAST_16_CHARACTERS
```

Generate the session secret privately:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Percent-encode reserved characters in the database password (`@`, `#`, `:`, `/`, `%`, etc.) **inside DATABASE_URL**. Do not paste credentials into chat or commit them. `.env.cpanel.example` is a non-secret template.

`NEXT_PUBLIC_…` is baked into the browser bundle: changing it requires rebuilding. `APP_BASE_URL` must be the actual HTTPS domain. If the host uses an external MySQL server, follow their TLS connection requirements.

If CRM sign-in reports `Invalid origin`, check that the browser is on the exact HTTPS address in `APP_BASE_URL`, including any `www` prefix. Keep that setting canonical if Apache rewrites the incoming host before passing the request to Node.

Staff invitations use `APP_BASE_URL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` and `SMTP_SECURE` from the server environment. Use `tls` for STARTTLS on port 587 or `ssl` for implicit TLS on port 465. The mailbox must accept mail from `SMTP_FROM`. New staff set their password through a one-time 24-hour invitation and enroll in an authenticator at first sign-in. Configure and back up `CRM_MFA_KEY` even if `CRM_MFA_REQUIRED` is off for legacy accounts. If mail could not be sent, the pending account stays visible in **Staff accounts** and an administrator can resend the invitation after fixing SMTP. Knowledge Base PDFs use the same private upload directory as registration documents.

`TRUSTED_PROXY_HOPS` defaults to `0`, so `server.cjs` rate-limits by the connection address and ignores incoming forwarding headers. If the host confirms that Passenger is reached only through a trusted proxy chain that appends or overwrites `X-Forwarded-For`, set this to the number of trusted hops (often `1`) and verify that separate clients receive separate quotas. Do not expose the Node listener directly when this option is enabled. Rate limits are per Node process.

### CRM authenticator rollout

After deploying the MFA migration, set `CRM_MFA_KEY` to a stable 32-byte hex key. Generate it privately with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Keep a secure backup; losing or replacing the key requires re-enrolling staff.

1. With the same database and MFA key configured in cPanel Terminal, run `npm run crm:mfa:setup -- staff@example.com` for each account. Keep the resulting one-hour code private and give it to the verified account owner. Include `scripts/crm-mfa-setup.ts` in the application upload.
2. Staff sign in with their password, enter the one-time setup code, scan the QR code in an authenticator app, then enter the six-digit code. They should save the eight one-time recovery codes before continuing.
3. Verify an administrator can sign out and sign back in. Set `CRM_MFA_REQUIRED=true` and restart the Node app to enforce MFA for every staff account. Accounts that already have a setup record require MFA regardless of this flag; unprovisioned accounts are refused while enforcement is on.
4. If staff lose both their authenticator and recovery codes, verify their identity through MEMA’s internal process before running `npm run crm:mfa:setup -- staff@example.com --reset`. Reset invalidates their previous authenticator, recovery codes, and sessions.

## 5. Install, migrate and build

Open **cPanel Terminal**. Copy the environment activation command shown by **Setup Node.js App**; its exact path depends on the host. Then:

```bash
cd /home/YOUR_CPANEL_USERNAME/mema-app
npm ci --include=dev
npm run db:generate
npm run db:migrate
npm run db:seed
npm run typecheck
npm run build
```

Run these commands from the activated Node environment. If cPanel Terminal does not inherit the configured application variables, set them privately in that shell or create a restricted `.env` file outside the webroot. Do not overwrite an existing environment file.

- `db:migrate` creates the schema from `prisma/migrations/` in your **new empty database**.
- `db:seed` creates an administrator and roles. It supplies **no default password** and never overwrites an existing user/password.
- Remove `ADMIN_PASSWORD` from the app environment after successful bootstrap.
- All generated Prisma binaries must match the Linux host: **generate on the server**, not by uploading Windows `node_modules`.
- Do not use `prisma migrate reset`, `db push --accept-data-loss`, or import legacy SQL.
- The build must finish successfully. If the host cannot build due to memory limits, request more build resources or use a matching Linux build environment. Do not deploy a partial `.next`.

Click **Restart** in Setup Node.js App. Check its application/Passenger logs if the URL does not load.

After setup and future migrations, optionally `npm prune --omit=dev` to remove CLI/build dependencies from the running installation. Restore them with `npm ci --include=dev` before the next build/migration. Keep generated `node_modules/.prisma` and the complete `.next` output.

## 6. Verify staging

1. Enable SSL via **SSL/TLS Status → AutoSSL**.
2. Visit `/`, `/m2m`, `/lipa`, `/m-kulima`, `/products`, `/about`, `/contact`, `/cart`.
3. Test the hero’s three manual product selectors, bag quantity controls, language toggle and phone layout.
4. Submit a real test enquiry with a number you control; only a successful database save should show confirmation.
5. Visit `/crm/login` and sign in with the account you created.
6. Confirm the enquiry in **Leads & customers**. Change status, refresh, sign out/in and verify it persists.
7. Test a staff-created opportunity and case; create financial records only with a valid visible lead ID.
8. Sign out. `/crm`, `/crm/leads` and other staff routes must redirect to sign-in. Anonymous `/api/crm/leads` must return 401.
9. `/crm/preview` is intentionally public and read-only. It shows no customer data, metrics or operational controls.
10. Submit a router order enquiry. Verify it exists in MySQL’s `orders` and `order_items` tables and is `PENDING`.

**Payments:** no live M-Pesa/card collection is configured. Checkout saves an order enquiry and offers a WhatsApp handoff. No PIN prompt is sent and no payment is claimed. Live payment integration requires a separate approved Vodacom Tanzania integration and verified callbacks.

**Coverage:** coverage is confirmed by MEMA staff; the application does not claim real-time network eligibility.

## 7. Go live

After staging verification:

- Update Application URL and `APP_BASE_URL` to the final domain.
- Rebuild if public environment variables changed, then restart.
- Route the domain to the Node application using cPanel’s application mapping. Let Passenger manage the rewrite rules.
- Don’t overwrite Passenger’s generated `.htaccess` with the old PHP `.htaccess`. Avoid broad rewrite rules forwarding requests to `public/index.php`.
- Confirm HTTPS, browser console, login, enquiries and order persistence again.
- Confirm the published phone, prices, marketing images and approximate company-profile figures with MEMA management.

## 8. Maintenance and rollback

- Back up MySQL daily and keep off-server copies; periodically test restoring into a spare database.
- Back up private contracts securely; restrict database access. File contracts are private base64 data in MySQL `LONGTEXT`, not public URLs.
- Staff CSV exports contain personal information; store and share them securely. Formula-like values are neutralized when exporting.
- Rate limits are per Node process. Ask your host to enforce persistent WAF/proxy limits, request body limits and brute-force controls.
- Revoke staff access in MySQL when someone leaves. Rotate `AUTH_SECRET` to invalidate **all** current sessions in an incident.
- Apply dependency/security updates, run tests, regenerate Prisma, migrate and build on staging before each release.
- Roll back by restoring the prior application release and restarting. If the database changed incompatibly, use a tested restore/forward migration plan; never reset the production database.

## Common problems

| Symptom | Check |
|---|---|
| Passenger 503 | Node version, startup `server.cjs`, completed build, error logs |
| MySQL error on forms/CRM | Full cPanel-prefixed names, password encoding, DB host, migrations |
| Prisma engine failure | Run `npm ci` and `db:generate` on Linux; verify host OpenSSL support |
| Build killed | Available memory/process limits; ask host to increase resources |
| Login fails | Correct new administrator, MySQL reachable, AUTH_SECRET length, HTTPS cookies |
| Images missing | Upload `public/media` and `public/assets/img`; Linux names are case-sensitive |
| Old PHP page appears | Wrong application URL mapping or leftover PHP rewrite/index rules |
# Commerce and private Lipa uploads

See [COMMERCE-SETUP.md](rework/COMMERCE-SETUP.md) before enabling the new catalogue,
commercial invoices or document applications. Apply the additive migration, seed
the catalogue and configure a private upload folder outside the document root.
Leave `CATALOGUE_PREVIEW` unset in production.

