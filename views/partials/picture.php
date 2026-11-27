<?php
/**
 * MEMA Holdings — Responsive lazy image partial (T4).
 * Serves public/assets/img/* with lazy loading + srcset.
 *
 * Usage in any view:
 *   <?php mema_img('router-4g.png', 'Vodacom 4G router', ['sizes' => '(max-width:640px) 100vw, 50vw']); ?>
 *
 * WebP variants (*-400.webp / *-800.webp) are produced by
 *   node scripts/optimize-images.mjs
 * (sharp → public/assets/img/; audit-only without sharp).
 * The helper advertises WebP via srcset when the files exist and
 * falls back to the original raster otherwise — no 404 risk.
 */
declare(strict_types=1);

if (!function_exists('mema_img_url')) {
    /**
     * Resolve a public image path, preferring public/assets/img/web/ when
     * the file exists there, else public/assets/img/. Always falls back to
     * /assets/img/vodacom-logo.png (clean lowercase-dash, no spaces) so
     * callers never emit a 404. Each URL segment is rawurlencoded.
     */
    function mema_img_url(string $raw): string
    {
        $raw = trim($raw) !== '' ? trim($raw) : '/assets/img/vodacom-logo.png';
        // Legacy /images/ spaced/uppercase paths → /assets/img lowercase-dash.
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
        // Prefer web/ variant: /assets/img/<f> → /assets/img/web/<f> if present.
        if (str_starts_with($raw, '/assets/img/') && !str_starts_with($raw, '/assets/img/web/')) {
            $base = basename($raw);
            if (is_file(MEMA_ROOT . '/public/assets/img/web/' . $base)) {
                $raw = '/assets/img/web/' . $base;
            } elseif (!is_file(MEMA_ROOT . '/public/assets/img/' . $base)) {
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
function mema_img(string $file, string $alt, array $opts = []): void
{
    $base = basename(trim($file) !== '' ? trim($file) : 'vodacom-logo.png');
    // Resolve web/ first, /assets/img second, vodacom-logo.png fallback.
    $webPath = MEMA_ROOT . '/public/assets/img/web/' . $base;
    $imgPath = MEMA_ROOT . '/public/assets/img/' . $base;
    $public = '/assets/img/' . $base;
    if (is_file($webPath)) {
        $public = '/assets/img/web/' . $base;
    } elseif (!is_file($imgPath)) {
        $base = 'vodacom-logo.png';
        $public = '/assets/img/' . $base;
    }
    $dot = strrpos($base, '.');
    $stem = $dot === false ? $base : substr($base, 0, $dot);

    // Candidate scaled WebP twins: web/ first, then img/ — <stem>-400/800.webp
    $srcset = [];
    foreach ([400, 800] as $w) {
        $twin = $stem . '-' . $w . '.webp';
        if (is_file(MEMA_ROOT . '/public/assets/img/web/' . $twin)) {
            $srcset[] = mema_url('/assets/img/web/' . rawurlencode($twin)) . ' ' . $w . 'w';
        } elseif (is_file(MEMA_ROOT . '/public/assets/img/' . $twin)) {
            $srcset[] = mema_url('/assets/img/' . rawurlencode($twin)) . ' ' . $w . 'w';
        }
    }

    $src = mema_img_url($public);
    $sizes = (string) ($opts['sizes'] ?? '(max-width:640px) 100vw, 50vw');
    $width = (string) ($opts['width'] ?? '');
    $height = (string) ($opts['height'] ?? '');
    // Team portraits are 400px squares — pass width/height to kill CLS.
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
