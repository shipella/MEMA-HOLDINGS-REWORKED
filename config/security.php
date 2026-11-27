<?php
/**
 * MEMA Holdings — Security policy single source (T13).
 * Vanilla PHP, no framework. Documents AND enforces the baseline:
 *
 *  - PDO prepared statements everywhere (ATTR_EMULATE_PREPARES false;
 *    never interpolate input into SQL — LIMIT/OFFSET are clamped ints).
 *  - CSRF tokens on ALL POST (mema_csrf()/mema_csrf_check(); admin 419s).
 *  - XSS: e() (htmlspecialchars ENT_QUOTES UTF-8) on every echo of
 *    user/DB content; JSON APIs set charset + no raw HTML reflection.
 *  - Validation: Mema\Validation\Validator + per-controller rules
 *    (TZ phone, email, length caps, enums, MIME magic-bytes + finfo).
 *  - Sessions: HttpOnly + SameSite=Lax always, Secure on HTTPS,
 *    use_strict_mode + use_only_cookies, regenerate on login/logout.
 *  - Passwords: password_hash()/password_verify() only, never plain;
 *    generic "Invalid email or password" (no enumeration); 5/min/IP guard.
 *  - Roles: admin gate on /admin/* (Auth::normalizeRole legacy maps).
 *  - Uploads: 5MB cap, ext allowlist, magic-bytes + finfo agreement,
 *    random stored names, outside webroot, capability-URL downloads.
 *  - SQLi: no string-concat queries; LIKE params bound; order/limit fixed.
 *  - Cookies: crm_session HttpOnly + SameSite=Lax (+Secure on HTTPS).
 *  - Secrets via .env only (see .env.example); .env gitignored + denied
 *    by .htaccess; error logs never carry PII (Validator::maskPhone).
 *
 * Runtime: mema_security_harden() is idempotent and safe to call before
 * session_start(). includes/bootstrap.php calls it on every request.
 */

declare(strict_types=1);

if (!function_exists('mema_is_https')) {
    /** True when the current request is served over HTTPS (incl. proxy). */
    function mema_is_https(): bool
    {
        if (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') {
            return true;
        }
        return (isset($_SERVER['HTTP_X_FORWARDED_PROTO'])
            && $_SERVER['HTTP_X_FORWARDED_PROTO'] === 'https');
    }
}

if (!function_exists('mema_security_harden')) {
    /**
     * Harden PHP runtime for production. Idempotent; call BEFORE
     * session_start() so cookie params apply (bootstrap does this).
     * Never throws — best-effort ini + error-mode guards.
     */
    function mema_security_harden(?array $config = null): void
    {
        $env = '';
        if (is_array($config) && isset($config['ENV'])) {
            $env = (string) $config['ENV'];
        } else {
            $env = (string) (getenv('APP_ENV') ?: ($_ENV['APP_ENV'] ?? 'production'));
        }
        $isDebug = ($env === 'development' || $env === 'local');

        // ── Sessions: fixation + hijack guards ────────────────
        @ini_set('session.use_strict_mode', '1');
        @ini_set('session.use_only_cookies', '1');
        @ini_set('session.use_trans_sid', '0');
        @ini_set('session.cookie_httponly', '1');
        @ini_set('session.cookie_samesite', 'Lax');
        if (mema_is_https()) {
            @ini_set('session.cookie_secure', '1');
        }

        // ── Errors: never leak traces/creds in production ─────
        @ini_set('display_errors', $isDebug ? '1' : '0');
        @ini_set('log_errors', '1');
        if (!$isDebug) {
            error_reporting(E_ALL & ~E_DEPRECATED & ~E_NOTICE);
        } else {
            error_reporting(E_ALL);
        }

        // ── CSP: allow Google Maps embed (contact page Victoria House) ──
        // frame-src covers *.google.com + maps.google.com; rest stays 'self'.
        mema_security_send_csp();
    }
}

if (!function_exists('mema_security_send_csp')) {
    /**
     * Emit Content-Security-Policy allowing the Victoria House Google Map
     * iframe. Idempotent, CLI-safe, respects headers already sent.
     */
    function mema_security_send_csp(): void
    {
        if (PHP_SAPI === 'cli' || headers_sent()) {
            return;
        }
        $csp = implode('; ', [
            "default-src 'self'",
            "script-src 'self' 'unsafe-inline'",
            "style-src 'self' 'unsafe-inline'",
            "img-src 'self' data: blob: https:",
            "font-src 'self' data: https:",
            "connect-src 'self' https:",
            "frame-src 'self' https://*.google.com https://maps.google.com",
            "object-src 'none'",
            "base-uri 'self'",
            "form-action 'self'",
            "frame-ancestors 'self'",
        ]);
        header('Content-Security-Policy: ' . $csp);
    }
}

if (!function_exists('mema_require_csrf')) {
    /**
     * Enforce CSRF on a POST request. 419 + exit when the token is
     * missing/invalid. Controllers prefer inline mema_csrf_check() so
     * they can re-render the form; use this for fire-and-forget POSTs.
     */
    function mema_require_csrf(): void
    {
        if (function_exists('mema_csrf_check')) {
            $tok = (string) ($_POST['_csrf'] ?? '');
            if (!mema_csrf_check($tok)) {
                http_response_code(419);
                header('Content-Type: text/plain; charset=utf-8');
                echo 'Invalid session. Please reload and try again.';
                exit;
            }
            return;
        }
        // No CSRF helper loaded — fail closed on POST.
        if (strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
            http_response_code(419);
            header('Content-Type: text/plain; charset=utf-8');
            echo 'Invalid session. Please reload and try again.';
            exit;
        }
    }
}

if (!function_exists('mema_security_policy')) {
    /** Machine-readable policy summary (audits, admin health page). */
    function mema_security_policy(): array
    {
        return [
            'pdo_prepared'      => true,
            'emulate_prepares'  => false,
            'csrf_all_post'     => true,
            'xss_escape'        => 'e() htmlspecialchars ENT_QUOTES UTF-8',
            'passwords'         => 'password_hash/password_verify only',
            'session_regenerate_on_login' => true,
            'session_cookie'    => 'HttpOnly + SameSite=Lax (+Secure on HTTPS)',
            'login_rate_limit'  => '5/min/IP -> 429',
            'uploads_max_bytes' => 5 * 1024 * 1024,
            'uploads_mime'      => ['application/pdf', 'image/jpeg', 'image/png'],
            'uploads_store'     => 'outside webroot, random names, capability URLs',
            'secrets'           => '.env only (gitignored, .htaccess-denied)',
            'display_errors_prod' => '0',
            'csp'               => "default-src 'self'; frame-src 'self' https://*.google.com https://maps.google.com",
            'csp_frame_src'     => "'self' https://*.google.com https://maps.google.com",
        ];
    }
}

// `require config/security.php` returns the policy for inspection/tooling.
return mema_security_policy();
