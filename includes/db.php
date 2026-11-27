<?php
/**
 * MEMA Holdings — PDO factory (T1) — DEPRECATED wrapper.
 *
 * SINGLE SOURCE: config/database.php :: mema_database_connect().
 * This file exists only for backward compatibility with legacy callers
 * (BaseController, views/m-kulima.php, views/lipa/index.php) that call
 * mema_pdo($config). It MUST NOT open its own connection and MUST NOT
 * support pgsql — all connects delegate to the single MySQL factory.
 * Postgres DATABASE_URL preview dummies are rejected with a log line
 * inside config/database.php.
 */
declare(strict_types=1);

if (!function_exists('mema_pdo')) {
    function mema_pdo(?array $config = null): ?PDO
    {
        $single = dirname(__DIR__) . '/config/database.php';
        if (is_file($single)) {
            require_once $single;
        }
        // Translate legacy T1 config shape ['DB' => ['HOST','NAME','USER','PASS','URL','PORT']]
        // into the single-factory override shape ['host','port','name','user','pass'].
        $override = null;
        if (is_array($config)) {
            $db = $config['DB'] ?? null;
            if (is_array($db)) {
                $override = [
                    'host' => (string) ($db['HOST'] ?? 'localhost'),
                    'port' => (int) ($db['PORT'] ?? 3306),
                    'name' => (string) ($db['NAME'] ?? 'mema_crm'),
                    'user' => (string) ($db['USER'] ?? 'root'),
                    'pass' => (string) ($db['PASS'] ?? ''),
                ];
                // Legacy URL key is intentionally IGNORED here: the single
                // factory resolves DATABASE_URL from env itself and rejects
                // postgres dummies. Passing it through would risk a pgsql DSN.
            } elseif (isset($config['host']) || isset($config['name']) || isset($config['dsn'])) {
                // Already in single-factory override shape — pass through.
                $override = $config;
            }
        }
        if (function_exists('mema_database_connect')) {
            return mema_database_connect($override);
        }
        error_log('[MEMA][DB] single source config/database.php missing; mema_pdo() returns null.');
        return null;
    }
}
