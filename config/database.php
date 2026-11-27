<?php
/**
 * MEMA Holdings — Database config + PDO factory (T2).
 * SINGLE PDO SOURCE for MySQL. Vanilla PHP, no framework.
 * Secrets via environment / .env only. includes/db.php :: mema_pdo()
 * is a deprecated wrapper that delegates here — do NOT add a second
 * connection path.
 *
 * Prefers discrete DB_HOST / DB_NAME / DB_USER / DB_PASS (/ DB_PORT).
 * Falls back to parsing DATABASE_URL (mysql://... only; postgres URLs
 * from the Next.js preview dummy are REJECTED with a clear log line).
 *
 * DSN: mysql host/db charset utf8mb4. Options: ERRMODE EXCEPTION,
 * EMULATE_PREPARES false, FETCH_ASSOC default.
 *
 * Guarded with function_exists() so includes/db.php (T1 mema_pdo())
 * and this file can coexist; PdoStore prefers these helpers.
 */

declare(strict_types=1);

if (!function_exists('mema_env_str')) {
    function mema_env_str(string $key, string $default = ''): string
    {
        $v = getenv($key);
        if ($v !== false && $v !== '') {
            return (string) $v;
        }
        if (isset($_ENV[$key]) && (string) $_ENV[$key] !== '') {
            return (string) $_ENV[$key];
        }
        if (isset($_SERVER[$key]) && (string) $_SERVER[$key] !== '') {
            return (string) $_SERVER[$key];
        }
        return $default;
    }
}

if (!function_exists('mema_database_config')) {
    /**
     * Resolve DB config from env. Never throws; returns array with
     * keys: host, port, name, user, pass, dsn (+ 'skipped_reason' when
     * the URL fallback is unusable).
     */
    function mema_database_config(?array $override = null): array
    {
        $host = $override['host'] ?? mema_env_str('DB_HOST', 'localhost');
        $port = (int) ($override['port'] ?? (mema_env_str('DB_PORT', '') !== '' ? mema_env_str('DB_PORT', '') : 3306));
        $name = $override['name'] ?? mema_env_str('DB_NAME', 'mema_crm');
        $user = $override['user'] ?? mema_env_str('DB_USER', 'root');
        $pass = $override['pass'] ?? mema_env_str('DB_PASS', '');
        if (($override['pass'] ?? null) === null && array_key_exists('DB_PASS', $_ENV) && $_ENV['DB_PASS'] === '') {
            $pass = '';
        }

        $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $host, $port, $name);
        $reason = '';

        if (!isset($override['dsn'])) {
            $url = mema_env_str('DATABASE_URL', '');
            $hasDiscrete = mema_env_str('DB_HOST', '') !== '' || mema_env_str('DB_NAME', '') !== '';
            if ($url !== '' && !$hasDiscrete) {
                $parts = parse_url($url);
                if (is_array($parts) && isset($parts['scheme'])) {
                    $scheme = strtolower((string) $parts['scheme']);
                    if (str_starts_with($scheme, 'postgres')) {
                        // Preview dummy (postgresql://preview:...) — never use for PDO MySQL.
                        $reason = 'DATABASE_URL is postgres (preview dummy); set DB_HOST/DB_NAME/DB_USER/DB_PASS for MySQL.';
                    } elseif (str_starts_with($scheme, 'mysql')) {
                        $host = $parts['host'] ?? $host;
                        $port = isset($parts['port']) ? (int) $parts['port'] : $port;
                        $name = isset($parts['path']) ? ltrim((string) $parts['path'], '/') : $name;
                        $user = isset($parts['user']) ? urldecode((string) $parts['user']) : $user;
                        $pass = isset($parts['pass']) ? urldecode((string) $parts['pass']) : $pass;
                        $dsn  = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $host, $port, $name);
                    } else {
                        $reason = 'DATABASE_URL scheme unsupported (' . $scheme . '); using DB_* vars.';
                    }
                }
            }
        } else {
            $dsn = (string) $override['dsn'];
        }

        $cfg = [
            'host' => $host,
            'port' => $port,
            'name' => $name,
            'user' => $user,
            'pass' => $pass,
            'dsn'  => $dsn,
        ];
        if ($reason !== '') {
            $cfg['skipped_reason'] = $reason;
        }
        return $cfg;
    }
}

if (!function_exists('mema_database_connect')) {
    /**
     * PDO factory. Returns ?PDO (null on failure, never throws to callers).
     * Lazily caches one instance per process.
     */
    function mema_database_connect(?array $override = null): ?PDO
    {
        static $pdo = null;
        static $failed = false;
        if ($pdo instanceof PDO && $override === null) {
            return $pdo;
        }
        if ($failed && $override === null) {
            return null;
        }
        $cfg = mema_database_config($override);
        if (isset($cfg['skipped_reason'])) {
            error_log('[MEMA][DB] ' . $cfg['skipped_reason']);
        }
        try {
            $pdo = new PDO(
                $cfg['dsn'],
                $cfg['user'],
                $cfg['pass'],
                [
                    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                    PDO::ATTR_EMULATE_PREPARES   => false,
                ]
            );
            // Enforce connection charset even if DSN is overridden.
            try {
                $pdo->exec("SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci");
            } catch (Throwable $ignored) {
            }
            return $pdo;
        } catch (Throwable $e) {
            if ($override === null) {
                $failed = true;
            }
            error_log('[MEMA][DB] connection failed: ' . $e->getMessage());
            return null;
        }
    }
}

if (!function_exists('mema_db_tx')) {
    /**
     * Transactions helper: runs $fn(PDO $pdo) inside a transaction.
     * Commits on success; rolls back and rethrows on failure.
     *
     * @template T
     * @param callable(PDO):T $fn
     * @return T
     */
    function mema_db_tx(callable $fn, ?PDO $pdo = null)
    {
        $pdo = $pdo ?? mema_database_connect();
        if (!$pdo instanceof PDO) {
            throw new RuntimeException('Database unavailable (PDO connect failed).');
        }
        $nested = $pdo->inTransaction();
        if ($nested) {
            // Already in a transaction — just run the callback.
            return $fn($pdo);
        }
        $pdo->beginTransaction();
        try {
            $result = $fn($pdo);
            $pdo->commit();
            return $result;
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }
}

// `require config/database.php` returns the resolved config array.
return mema_database_config();
