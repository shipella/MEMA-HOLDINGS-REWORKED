<?php
/**
 * MEMA Holdings — CRM pipeline config (T11).
 * Vanilla PHP, no framework. Secrets via environment / .env only.
 *
 * Single MySQL database: `mema_crm` (same handle as config/database.php).
 * Optional CRM_DB_* overrides fall back to the canonical DB_* vars, so the
 * website and the CRM NEVER diverge onto duplicate databases.
 *
 * Table map: canonical tables reused as-is (users, leads, customers,
 * products, services, service_requests). No new lead/customer tables.
 *
 * Legacy: mema-crm/ (mysqli) is PRESERVED untouched until migrated.
 * Dual-write to legacy tables runs ONLY when CRM_LEGACY_DUALWRITE=1.
 */

declare(strict_types=1);

$memaCrmEnv = static function (string $key, string $default = ''): string {
    if (function_exists('mema_env_str')) {
        return mema_env_str($key, $default);
    }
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
};

$memaCrmBool = static function (string $key, bool $default) use ($memaCrmEnv): bool {
    $raw = strtolower(trim($memaCrmEnv($key, $default ? '1' : '0')));
    return in_array($raw, ['1', 'true', 'yes', 'on'], true);
};

// Same MySQL as the website: CRM_DB_* overrides, DB_* fallback.
$dbHost = $memaCrmEnv('CRM_DB_HOST', $memaCrmEnv('DB_HOST', 'localhost'));
$dbPort = (int) $memaCrmEnv('CRM_DB_PORT', $memaCrmEnv('DB_PORT', '3306'));
$dbName = $memaCrmEnv('CRM_DB_NAME', $memaCrmEnv('DB_NAME', 'mema_crm'));
$dbUser = $memaCrmEnv('CRM_DB_USER', $memaCrmEnv('DB_USER', 'root'));
$dbPass = $memaCrmEnv('CRM_DB_PASS', $memaCrmEnv('DB_PASS', ''));
if ($dbPort <= 0) {
    $dbPort = 3306;
}

$root = dirname(__DIR__);

return [
    // Master switch for the pipeline (customer link + legacy mirror).
    // The website lead save itself is unaffected when disabled.
    'enabled' => $memaCrmBool('CRM_ENABLED', true),

    // Canonical lead defaults (match database/schema.sql + T9).
    'defaults' => [
        'source' => 'WEBSITE',
        'status' => 'New',
    ],

    // PDO handle info — informational only; the pipeline reuses the
    // caller's PDO (same mema_crm DB). Never opens a second database.
    'db' => [
        'host' => $dbHost,
        'port' => $dbPort,
        'name' => $dbName,
        'user' => $dbUser,
        'dsn'  => sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $dbHost, $dbPort, $dbName),
    ],

    // Canonical table map — reused, never duplicated.
    'tables' => [
        'users'            => 'users',
        'leads'            => 'leads',
        'customers'        => 'customers',
        'products'         => 'products',
        'services'         => 'services',
        'service_requests' => 'service_requests',
        // Legacy-only (mema-crm/database/schema.sql). Mirrored ONLY when
        // legacy dual-write is enabled AND the table exists in mema_crm.
        'opportunities'    => 'opportunities',
    ],

    // Legacy mema-crm/ preservation: directory stays untouched until the
    // migration is complete. Dual-write is opt-in per environment.
    'legacy' => [
        'enabled'    => $memaCrmBool('CRM_LEGACY_ENABLED', false),
        'dual_write' => $memaCrmBool('CRM_LEGACY_DUALWRITE', false),
        'path'       => $root . '/mema-crm',
    ],

    // File fallback: when MySQL is down (or enrichment fails), the payload
    // is appended as JSONL here for later replay. The web 201 is unaffected.
    'queue' => [
        'enabled' => $memaCrmBool('CRM_QUEUE_ENABLED', true),
        'dir'     => $root . '/storage/crm-queue',
    ],
];
