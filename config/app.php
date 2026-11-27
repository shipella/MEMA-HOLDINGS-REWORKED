<?php
/**
 * MEMA Holdings — Application config (T1 scaffold).
 * Vanilla PHP, PDO-ready. No framework, no Next.js new code.
 * All secrets via environment / .env (never hardcoded).
 */

declare(strict_types=1);

// Load .env if present (simple parser, no dependency).
// Existing Next.js .env uses AUTH_SECRET / DATABASE_URL — we reuse keys where sensible.
$memaRoot = dirname(__DIR__);
$envFile  = $memaRoot . '/.env';
if (is_readable($envFile)) {
    $lines = file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [];
    foreach ($lines as $line) {
        $line = trim($line);
        if ($line === '' || $line[0] === '#') {
            continue;
        }
        $pos = strpos($line, '=');
        if ($pos === false) {
            continue;
        }
        $k = trim(substr($line, 0, $pos));
        $v = trim(substr($line, $pos + 1));
        // Strip surrounding quotes.
        if (strlen($v) >= 2 && (($v[0] === '"' && $v[-1] === '"') || ($v[0] === "'" && $v[-1] === "'"))) {
            $v = substr($v, 1, -1);
        }
        if ($k !== '' && getenv($k) === false && !isset($_ENV[$k])) {
            putenv($k . '=' . $v);
            $_ENV[$k]   = $v;
            $_SERVER[$k] = $v;
        }
    }
}

$memaEnv = static function (string $key, string $default = ''): string {
    $v = getenv($key);
    if ($v !== false && $v !== '') {
        return (string) $v;
    }
    if (isset($_ENV[$key]) && $_ENV[$key] !== '') {
        return (string) $_ENV[$key];
    }
    if (isset($_SERVER[$key]) && $_SERVER[$key] !== '') {
        return (string) $_SERVER[$key];
    }
    return $default;
};

return [
    'APP_NAME'    => 'MEMA Holdings',
    'TAGLINE'     => 'Vodacom Business Partner — Internet, M2M, Lipa & M-Kulima',
    'BASE_URL'    => rtrim($memaEnv('APP_BASE_URL', $memaEnv('BASE_URL', 'https://mema.co.tz')), '/'),
    'ENV'         => $memaEnv('APP_ENV', $memaEnv('NODE_ENV', 'production')),

    // Partner / contact (canonical — matches lib/constants.ts + docs/REWORK.md).
    'PARTNER_LABEL'   => 'Vodacom Business Partner',
    'CONTACT_EMAIL'   => 'info@mema.co.tz',
    'CONTACT_PHONE'   => '+255655210316',
    'CONTACT_PHONE_ALT' => '+255759210314',
    'SHOP_WHATSAPP'   => preg_replace('/\D+/', '', $memaEnv('NEXT_PUBLIC_MEMA_WHATSAPP', '255763444442')) ?: '255763444442',
    'SUPPORT_EMAIL'   => 'info@mema.co.tz',

    // PDO database — prefers discrete DB_* vars, falls back to DATABASE_URL.
    // mema-crm legacy used mysqli localhost/root/mema_crm; new code uses PDO only.
    'DB' => [
        'HOST' => $memaEnv('DB_HOST', 'localhost'),
        'NAME' => $memaEnv('DB_NAME', 'mema_crm'),
        'USER' => $memaEnv('DB_USER', 'root'),
        'PASS' => $memaEnv('DB_PASS', ''),
        'URL'  => $memaEnv('DATABASE_URL', ''),
    ],

    // Paths (absolute, resolved at runtime by bootstrap).
    'PATHS' => [
        'ROOT'        => $memaRoot,
        'PUBLIC'      => $memaRoot . '/public',
        'VIEWS'       => $memaRoot . '/views',
        'CONTROLLERS' => $memaRoot . '/controllers',
        'MODELS'      => $memaRoot . '/models',
        'UPLOADS'     => $memaRoot . '/mema-crm/uploads',
    ],
];
