# MEMA Holdings — MySQL Import Guide (Single Source: `mema_crm`)

Vanilla PHP + PDO (MySQL only). Single factory: `config/database.php :: mema_database_connect()`.
`includes/db.php :: mema_pdo()` is a deprecated wrapper that delegates here — no second connection,
no `pgsql` path. Postgres `DATABASE_URL` preview dummies are rejected with a log line.

Expected `.env` (live file — never commit):

```ini
DB_HOST=localhost
DB_PORT=3306
DB_NAME=mema_crm
DB_USER=root
DB_PASS=
```

## 1. Install MySQL

Windows (winget):

```powershell
winget install Oracle.MySQL.8.0
```

Ubuntu / Debian:

```bash
sudo apt install mysql-server
```

macOS (Homebrew):

```bash
brew install mysql
brew services start mysql
```

## 2. Enable PHP `pdo_mysql`

```bash
php -m | findstr pdo_mysql
# expected: pdo_mysql
```

- Windows: enable `extension=pdo_mysql` in `php.ini`, then restart PHP.
- Linux: `sudo apt install php-mysql`, then restart PHP-FPM / CLI.
- If missing, the app fail-softs (null PDO, placeholders render) and logs `[MEMA][DB]`.

## 3. Create database

```bash
mysql -u root -e "CREATE DATABASE IF NOT EXISTS mema_crm CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
```

With password:

```bash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS mema_crm CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
```

## 4. Import schema + seeds

From repo root (`E:\OPENCODE_PROJECTS\MEMA\`):

```bash
mysql -u root mema_crm < database/schema.sql
mysql -u root mema_crm < database/seeds.sql
```

With password, add `-p`:

```bash
mysql -u root -p mema_crm < database/schema.sql
mysql -u root -p mema_crm < database/seeds.sql
```

## 5. Set `.env` (do NOT overwrite blindly)

```powershell
Copy-Item .env.example .env
# then edit DB_HOST / DB_PORT / DB_NAME=mema_crm / DB_USER=root / DB_PASS
```

Keep `BASE_URL=http://127.0.0.1:8000` for local `php -S`. Production uses `https://mema.co.tz`.
Template reference only — live `.env` is never overwritten by this guide.

## 6. Restart dev server

```powershell
php -S 127.0.0.1:8000 -t public
```

## 7. Verify

```bash
php -l config/database.php
php -l includes/db.php
php -m | findstr pdo_mysql
mysql -u root -e "USE mema_crm; SHOW TABLES;"
```

PHP smoke (expects `object` or `null`, never a throw):

```bash
php -r "require 'config/database.php'; var_dump(mema_database_connect() instanceof PDO);"
```

- `bool(true)` → connected (`utf8mb4`, `ERRMODE EXCEPTION`, `EMULATE_PREPARES false`).
- `bool(false)` → check MySQL service + `.env` DB_*, then read PHP error log for `[MEMA][DB]`.
