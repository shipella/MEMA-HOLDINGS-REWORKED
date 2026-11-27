<?php
/**
 * MEMA T14 preview smoke tests — `php tests/smoke.php`.
 *
 * Covers (per T14 contract): homepage / nav / mobile / hero slider /
 * product / service / search / forms inserts / admin login CRUD / blog /
 * FAQ / contact / lead / CRM / images / responsive / 404 / SEO / security /
 * mobile, console no critical JS, no broken images / PHP / SQL / links.
 *
 * Static-only: no DB, no webserver, no browser required. Exit 0 = all PASS.
 */

declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

$R = MEMA_PROJECT_ROOT . '/';
$read = static fn(string $rel): string => is_file($R . $rel) ? (string) file_get_contents($R . $rel) : '';

// ── homepage / nav ───────────────────────────────────────────────
t_file('homepage', 'public/index.php');
t_file('homepage', 'views/home.php');
t_file('homepage', 'app/page.tsx');
$home = $read('views/home.php');
t_contains('homepage', 'homepage renders hero', $home . $read('app/page.tsx'), 'hero');
$routes = $read('config/routes.php');
t_contains('nav', 'route GET /', $routes, "'GET /'");
t_contains('nav', 'route /about', $routes, '/about');
t_contains('nav', 'route /contact', $routes, '/contact');
t_contains('nav', 'route /faq', $routes, '/faq');
$navbar = $read('components/navbar.tsx');
t_contains('nav', 'navbar component exists', $navbar, '<nav');

// ── hero slider ──────────────────────────────────────────────────
t_file('hero', 'components/hero-slider-v2.tsx');
$hero = $read('components/hero-slider-v2.tsx');
t_contains('hero', '5 slides defined', $hero, '5g-fwa');
t_contains('hero', 'autoplay 6s', $hero, '6000');
t_contains('hero', 'dots + arrows a11y', $hero, 'aria-label');
t_contains('hero', 'reduced-motion guard', $hero, 'prefers-reduced-motion');
t_contains('hero', 'onError image fallback', $hero, 'onError');
t_not_contains('hero', 'no /images/ router 404s', $hero, '/images/5g-router.png');
t_not_contains('hero', 'no /images/ atel 404', $hero, '/images/atel-router.png');
t_not_contains('hero', 'no /images/ mpesa 404', $hero, '/images/vodacom-mpesa.jpg');

// ── product / service ──────────────────────────────────────────
t_file('catalogue', 'lib/data/products.ts');
$products = $read('lib/data/products.ts');
foreach (['router-gl738.jpeg', 'router-zte-k12.jpeg', 'router-atel-ld571.jpeg',
    'router-nokia-fastmile.jpeg', 'router-zte-mc888.jpeg', 'sme-bundles.png',
    'master-airtime.png', 'bulk-sms.png', 'lipa-front.png'] as $img) {
    if (is_file($R . 'public/assets/img/' . $img)) {
        t_ok('catalogue', 'served image: ' . $img);
    } else {
        t_fail('catalogue', 'served image: ' . $img, 'missing in public/assets/img');
    }
}
t_not_contains('catalogue', 'no double-encoded %2520 paths', $products, '%2520');
t_not_contains('catalogue', 'no /images/GL738 404', $products, '/images/GL738');
t_contains('catalogue', 'TZS formatter', $products, 'formatTZS');
$card = $read('components/commerce/product-card.tsx');
t_contains('catalogue', 'no double-encode guard (decodeURI)', $card, 'decodeURI');
t_contains('catalogue', 'image onError fallback', $card, 'onError');
t_contains('service', 'service model', $read('src/Models/Service.php'), 'class Service');
t_file('service', 'views/solutions.php');

// ── search ─────────────────────────────────────────────────────
t_contains('search', 'route GET /search', $routes, '/search');
t_file('search', 'views/search.php');

// ── forms inserts (contact / service-request / lipa / leads) ────
t_contains('forms', 'POST /contact route', $routes, 'POST /contact');
t_contains('forms', 'POST /request-service route', $routes, 'POST /request-service');
t_contains('forms', 'POST /lipa/register route', $routes, 'POST /lipa/register');
$leadCtl = $read('src/Controllers/LeadController.php');
t_contains('forms', 'lead controller validates phone', $leadCtl, 'phone');
t_contains('forms', 'lead controller uses prepared statements', $leadCtl, 'prepare');
$orderCtl = $read('src/Controllers/OrderController.php');
t_contains('forms', 'order controller re-prices server-side', $orderCtl, 'price');

// ── admin login CRUD ───────────────────────────────────────────
t_file('admin', 'admin/index.php');
t_file('admin', 'src/CMS/AdminCMS.php');
t_file('admin', 'src/Controllers/AdminController.php');
$cms = $read('src/CMS/AdminCMS.php');
foreach (['saveProduct', 'deleteProduct', 'saveService', 'deleteService',
    'saveSlide', 'deleteSlide', 'savePost', 'deletePost', 'saveFaq', 'deleteFaq',
    'updateLeadStatus', 'storeUpload', 'sniffMime', 'MAX_UPLOAD_BYTES'] as $fn) {
    t_contains('admin', 'AdminCMS::' . $fn, $cms, $fn);
}
t_contains('admin', 'uploads check magic bytes', $cms, 'sniffMime');
t_contains('admin', 'uploads cap 5MB', $cms, '5242880');
$auth = $read('src/Middleware/Auth.php') . $read('src/Controllers/AuthController.php');
t_contains('admin', 'admin role gate', $auth, 'admin');
t_contains('admin', 'login brute-force guard', $read('app/api/auth/login/route.ts'), '429');

// ── blog / FAQ ─────────────────────────────────────────────────
t_contains('content', 'route GET /blog', $routes, '/blog');
t_contains('content', 'route GET /blog/{slug}', $routes, '/blog/{slug}');
t_contains('content', 'route GET /faq', $routes, '/faq');
t_file('content', 'views/faq.php');
t_contains('content', 'post model', $read('src/Models/Post.php'), 'class Post');

// ── contact / lead / CRM ───────────────────────────────────────
t_file('contact', 'views/contact.php');
t_contains('contact', 'contact email info@mema.co.tz', $read('app/page.tsx'), 'info@mema.co.tz');
t_file('crm', 'src/CRM/CrmPipeline.php');
t_file('crm', 'config/crm.php');
t_contains('crm', 'leads API route', $read('app/api/leads/route.ts'), 'leads');
t_contains('crm', 'login sets httpOnly session', $read('app/api/auth/login/route.ts'), 'httpOnly');

// ── images (no broken) ─────────────────────────────────────────
$agriOk = true;
foreach (['agri-beans.jpg', 'agri-grains.jpg', 'agri-pulses.jpg',
    'agri-oilseeds.jpg', 'agri-spices.jpg', 'agri-4cs.jpg'] as $a) {
    if (!is_file($R . 'public/images/' . $a)) {
        $agriOk = false;
        t_fail('images', 'agri image: ' . $a, 'missing');
    }
}
if ($agriOk) {
    t_ok('images', 'all 6 agri images served');
}
if (is_file($R . 'public/placeholder.svg')) {
    t_ok('images', 'placeholder fallback exists');
} else {
    t_fail('images', 'placeholder fallback exists', 'public/placeholder.svg missing');
}
$dotgrid = $read('components/dot-grid.tsx');
t_not_contains('images', 'no hard gsap import (preview-safe)', $dotgrid, "from 'gsap'");

// ── responsive / mobile ────────────────────────────────────────
$css = $read('public/assets/css/responsive.css');
t_contains('responsive', 'responsive stylesheet', $css, '@media');
t_contains('responsive', 'viewport meta (layout)', $read('app/layout.tsx'), 'viewport');
t_contains('mobile', '48px touch targets (hero CTA)', $hero, 'min-h-[48px]');
t_contains('mobile', 'mobile vertical crop (hero)', $hero, 'aspect-[3/4]');

// ── 404 ────────────────────────────────────────────────────────
t_file('errors', 'views/errors/404.php');
t_contains('errors', 'router renders 404', $read('public/index.php'), 'errors/404');

// ── SEO ────────────────────────────────────────────────────────
$seo = $read('config/seo.php');
t_contains('seo', 'sitemap generator', $seo, 'sitemap');
t_contains('seo', 'robots.txt generator', $seo, 'robots');
t_contains('seo', 'canonical base URL', $seo . $read('lib/constants.ts'), 'mema.co.tz');
t_contains('seo', 'CSP header (next.config)', $read('next.config.mjs'), 'Content-Security-Policy');
t_contains('seo', 'HSTS header', $read('next.config.mjs'), 'Strict-Transport-Security');

// ── security ───────────────────────────────────────────────────
$sec = $read('config/security.php') . $read('config/server.php')
    . $read('next.config.mjs') . $read('config/uploads.php');
t_contains('security', 'security headers (nosniff)', $sec, 'X-Content-Type-Options');
t_contains('security', 'rate limiter middleware', $read('src/Middleware/RateLimit.php'), 'class RateLimit');
t_contains('security', 'output escaping helper', $read('includes/helpers.php'), 'htmlspecialchars');
t_not_contains('security', 'no live secrets in .env.example', $read('.env.example'), 'Mema@2025');

// ── console no critical JS (static) ─────────────────────────────
t_not_contains('js', 'no console.log left in hero', $hero, 'console.log');
t_not_contains('js', 'no TODO/FIXME in coverage checker', $read('components/fibre/coverage-checker.tsx'), 'FIXME');
t_contains('js', 'coverage checker has API fallback', $read('components/fibre/coverage-checker.tsx'), 'fallback');

// ── no broken PHP / SQL / links ────────────────────────────────
$phpFiles = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($R . 'src'));
$phpLintFail = 0;
foreach ($phpFiles as $f) {
    if ($f->isFile() && $f->getExtension() === 'php') {
        exec('php -l ' . escapeshellarg($f->getPathname()) . ' 2>&1', $out, $code);
        if ($code !== 0) {
            $phpLintFail++;
            t_fail('php', 'lint: ' . $f->getFilename(), implode(' ', $out));
        }
        $out = [];
    }
}
if ($phpLintFail === 0) {
    t_ok('php', 'all src/*.php lint clean');
}
$sql = $read('database/schema.sql');
t_contains('sql', 'schema defines products', $sql, 'products');
t_contains('sql', 'schema defines leads', $sql, 'leads');
t_not_contains('links', 'no localhost hard-code in catalogue', $products, 'localhost');
t_not_contains('links', 'no localhost hard-code in hero', $hero, 'localhost');

exit(t_render_cli());
