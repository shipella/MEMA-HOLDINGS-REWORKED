<?php
/** MEMA Holdings — View + URL + escaping helpers (T1). */
declare(strict_types=1);

function e(?string $v): string
{
    return htmlspecialchars((string) $v, ENT_QUOTES, 'UTF-8');
}

function mema_url(string $path = '/'): string
{
    $base = defined('MEMA_BASE_URL') ? MEMA_BASE_URL : '';
    if ($path === '' || $path[0] !== '/') {
        $path = '/' . $path;
    }
    return rtrim($base, '/') . $path;
}

function mema_asset(string $path): string
{
    $v = '20261001'; // T1 scaffold cache-buster; bump on deploy.
    $sep = str_contains($path, '?') ? '&' : '?';
    return mema_url('/assets/' . ltrim($path, '/')) . $sep . 'v=' . $v;
}

/** Render a view file from /views inside layouts/base.php (T3) with legacy fallback. */
function mema_view(string $name, array $data = [], int $status = 200): void
{
    http_response_code($status);
    $file = MEMA_ROOT . '/views/' . $name . '.php';
    $config = $GLOBALS['memaConfig'] ?? [];
    if (!is_file($file)) {
        $file = MEMA_ROOT . '/views/errors/404.php';
        http_response_code(404);
    }
    $base = MEMA_ROOT . '/views/layouts/base.php';
    if (is_file($base)) {
        extract($data, EXTR_SKIP);
        ob_start();
        require $file;
        $content = (string) ob_get_clean();
        require $base;
        return;
    }
    extract($data, EXTR_SKIP);
    require MEMA_ROOT . '/views/partials/head.php';
    require MEMA_ROOT . '/includes/header.php';
    require $file;
    require MEMA_ROOT . '/includes/footer.php';
}

/** Permanent/temporary redirect helper (used for legacy /products etc.). */
function mema_redirect(string $to, int $code = 302): void
{
    if ($code < 300 || $code > 399) {
        $code = 302;
    }
    http_response_code($code);
    header('Location: ' . $to, true, $code);
    exit;
}

/** Normalize trailing slash: /about/ → 301 /about (except root). */
function mema_normalize_trailing_slash(string $uri): ?string
{
    $path = parse_url($uri, PHP_URL_PATH) ?? '/';
    if (strlen($path) > 1 && str_ends_with($path, '/')) {
        return rtrim($path, '/');
    }
    return null;
}

/** CSRF token (session-bound, for POST forms in T2+). */
function mema_csrf(): string
{
    if (empty($_SESSION['mema_csrf'])) {
        $_SESSION['mema_csrf'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['mema_csrf'];
}

function mema_csrf_check(?string $token): bool
{
    return is_string($token)
        && isset($_SESSION['mema_csrf'])
        && hash_equals((string) $_SESSION['mema_csrf'], $token);
}

/** KUMO language: EN/SW toggle (?lang=sw, cookie mema_lang, default en). */
function mema_lang(): string
{
    $q = strtolower((string) ($_GET['lang'] ?? ''));
    if ($q === 'sw' || $q === 'en') {
        try {
            setcookie('mema_lang', $q, time() + 31536000, '/');
        } catch (Throwable $ignored) {
        }
        $_COOKIE['mema_lang'] = $q;
        return $q;
    }
    $c = strtolower((string) ($_COOKIE['mema_lang'] ?? 'en'));
    return $c === 'sw' ? 'sw' : 'en';
}

/** Pick EN/SW copy. Usage: mema_t('Explore Solutions', 'Chungua Huduma'). */
function mema_t(string $en, string $sw, ?string $lang = null): string
{
    $l = $lang ?? mema_lang();
    return $l === 'sw' ? $sw : $en;
}

/** Lang-switch URL preserving current path + query (sets ?lang=). */
function mema_lang_url(string $lang): string
{
    $uri = $_SERVER['REQUEST_URI'] ?? '/';
    $parts = parse_url($uri);
    $path = $parts['path'] ?? '/';
    $qs = [];
    if (!empty($parts['query'])) {
        parse_str((string) $parts['query'], $qs);
    }
    $qs['lang'] = $lang;
    return $path . '?' . http_build_query($qs);
}

if (!function_exists('mema_img_url')) {
    /**
     * Resolve a public image path, preferring public/assets/img/web/ when
     * the file exists there, else public/assets/img/. Falls back to
     * /assets/img/vodacom-logo.png (clean lowercase-dash, no spaces).
     * Each URL segment is rawurlencoded. Mirrors views/partials/picture.php.
     */
    function mema_img_url(string $raw): string
    {
        $raw = trim($raw) !== '' ? trim($raw) : '/assets/img/vodacom-logo.png';
        $map = [
            '/images/office 1.jpeg' => '/assets/img/office-1.jpeg',
            '/images/office 2.jpeg' => '/assets/img/office-2.jpeg',
            '/images/lipa front mema.png' => '/assets/img/lipa-front.png',
            '/images/5G main atel dw 516.png' => '/assets/img/router-atel-dw516.png',
            '/images/vodacom-logo.png' => '/assets/img/vodacom-logo.png',
            '/images/agri-beans.jpg' => '/assets/img/foot-image.png',
            '/images/agri-grains.jpg' => '/assets/img/foot-image.png',
        ];
        if (isset($map[$raw])) {
            $raw = $map[$raw];
        }
        if (str_starts_with($raw, '/assets/img/') && !str_starts_with($raw, '/assets/img/web/')) {
            $base = basename($raw);
            $root = defined('MEMA_ROOT') ? MEMA_ROOT : dirname(__DIR__);
            if (is_file($root . '/public/assets/img/web/' . $base)) {
                $raw = '/assets/img/web/' . $base;
            } elseif (!is_file($root . '/public/assets/img/' . $base)) {
                $raw = '/assets/img/vodacom-logo.png';
            }
        }
        $parts = explode('/', $raw);
        foreach ($parts as $i => $seg) {
            if ($seg === '' || str_contains($seg, '?') || str_contains($seg, '#')) {
                continue;
            }
            $parts[$i] = rawurlencode($seg);
        }
        $enc = implode('/', $parts);
        return function_exists('mema_url') ? mema_url($enc) : $enc;
    }
}

if (!function_exists('mema_img')) {
    /**
     * Responsive lazy image: prefers web/ then /assets/img, falls back to
     * vodacom-logo.png. Encodes URL, advertises WebP twins
     * (<stem>-400.webp / <stem>-800.webp) via lazy srcset when present.
     */
    function mema_img(string $file, string $alt, array $opts = []): void
    {
        $root = defined('MEMA_ROOT') ? MEMA_ROOT : dirname(__DIR__);
        $base = basename(trim($file) !== '' ? trim($file) : 'vodacom-logo.png');
        $public = '/assets/img/' . $base;
        if (is_file($root . '/public/assets/img/web/' . $base)) {
            $public = '/assets/img/web/' . $base;
        } elseif (!is_file($root . '/public/assets/img/' . $base)) {
            $base = 'vodacom-logo.png';
            $public = '/assets/img/' . $base;
        }
        $dot = strrpos($base, '.');
        $stem = $dot === false ? $base : substr($base, 0, $dot);
        $srcset = [];
        foreach ([400, 800] as $w) {
            $twin = $stem . '-' . $w . '.webp';
            if (is_file($root . '/public/assets/img/web/' . $twin)) {
                $srcset[] = mema_url('/assets/img/web/' . rawurlencode($twin)) . ' ' . $w . 'w';
            } elseif (is_file($root . '/public/assets/img/' . $twin)) {
                $srcset[] = mema_url('/assets/img/' . rawurlencode($twin)) . ' ' . $w . 'w';
            }
        }
        $src = mema_img_url($public);
        $sizes = (string) ($opts['sizes'] ?? '(max-width:640px) 100vw, 50vw');
        $width = (string) ($opts['width'] ?? '');
        $height = (string) ($opts['height'] ?? '');
        $cls = ($width !== '' && $height !== '') ? " width=\"{$width}\" height=\"{$height}\"" : '';
        $eager = !empty($opts['eager']);
        $loading = $eager ? 'eager' : 'lazy';
        $fetch = $eager ? ' fetchpriority="high"' : '';
        echo '<img src="' . e($src) . '"';
        if ($srcset !== []) {
            echo ' srcset="' . e(implode(', ', $srcset)) . '" sizes="' . e($sizes) . '"';
        }
        echo ' alt="' . e($alt) . '" loading="' . $loading . '" decoding="async"' . $fetch . $cls . '>';
    }
}
