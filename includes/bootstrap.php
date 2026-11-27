<?php
/**
 * MEMA Holdings — Bootstrap (T1).
 * Secure session + security headers + helpers + PDO handle.
 */

declare(strict_types=1);

// Idempotent: public/index.php -> admin/index.php double-loads bootstrap.
if (defined('MEMA_ROOT') && isset($GLOBALS['memaConfig'])) {
    return $GLOBALS['memaConfig'];
}

$memaConfig = require dirname(__DIR__) . '/config/app.php';

if (!defined('MEMA_ROOT')) define('MEMA_ROOT', $memaConfig['PATHS']['ROOT']);
if (!defined('MEMA_BASE_URL')) define('MEMA_BASE_URL', $memaConfig['BASE_URL']);
if (!defined('MEMA_APP_NAME')) define('MEMA_APP_NAME', $memaConfig['APP_NAME']);

// ── T13 security baseline (ini flags + prod error mode, idempotent) ──
// Must run BEFORE session cookie params / session_start() below.
require_once dirname(__DIR__) . '/config/security.php';
mema_security_harden(is_array($memaConfig) ? $memaConfig : []);

// ── Secure session ──────────────────────────────────────────────
$isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && $_SERVER['HTTP_X_FORWARDED_PROTO'] === 'https');

if (PHP_VERSION_ID >= 70300) {
    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'secure'   => $isHttps,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
} else {
    ini_set('session.cookie_httponly', '1');
    if ($isHttps) {
        ini_set('session.cookie_secure', '1');
    }
}
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// ── Security headers (no framework) ─────────────────────────────
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: SAMEORIGIN');
header('Referrer-Policy: strict-origin-when-cross-origin');
header('Permissions-Policy: camera=(), microphone=(), geolocation=(self)');
if ($isHttps) {
    header('Strict-Transport-Security: max-age=31536000; includeSubDomains');
}

// ── Error mode: never leak traces in production ─────────────────
$isDebug = ($memaConfig['ENV'] === 'development' || $memaConfig['ENV'] === 'local');
ini_set('display_errors', $isDebug ? '1' : '0');
error_reporting(E_ALL);

require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/db.php';

return $memaConfig;
