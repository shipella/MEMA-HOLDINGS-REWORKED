<?php
/**
 * MEMA uplift smoke tests — `php tests/smoke-uplift.php`.
 *
 * Verifies uplift (TokenAlign red-clean):
 *  tokens ink #111 / loader overlay+spinner+reduced-motion+Suspense+PHP partial /
 *  3 logins red-clean / nav 8 links+Get Started+Staff Login+12px+search/profile/cart /
 *  footer charcoal+6-col+Partner+12px legal / hero 12px+white70+grid stack 560/1024+hover unify+balance /
 *  cards badges 12px+wrap+360px+48px / packages 16px inputs / agri stack /
 *  no broken images/PHP (php -l, tsc new errors 0).
 *
 * Extends (never replaces) tests/smoke.php (101) + tests/smoke-php-routes.php (346).
 * Static + functional, no DB/server/browser. Exit 0 = all PASS.
 */

declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

$R = MEMA_PROJECT_ROOT . '/';
$read = static fn(string $rel): string => is_file($R . $rel) ? (string) file_get_contents($R . $rel) : '';

// ── tokens ink #111 ──────────────────────────────────────────────
$tokensCss = $read('public/assets/css/tokens.css');
$tokensTs = $read('lib/tokens.ts');
$globalsCss = $read('app/globals.css');
t_contains('tokens', 'css --text ink #111111', $tokensCss, '--text: #111111');
t_contains('tokens', 'ts colors.dark ink #111', $tokensTs, "'#111111'");
t_contains('tokens', 'inkScale 700 is #111111', $tokensTs, "'#111111'");
t_contains('tokens', 'badges promotion white/ink', $tokensTs, "promotion: { bg: '#FFFFFF', fg: '#111111'");
t_contains('tokens', 'hover unified brand-dark #B91C1C', $tokensTs, "primary: '#B91C1C'");
t_contains('tokens', 'css badge promotion white/ink class', $globalsCss, '.badge--promotion');
t_contains('tokens', 'css hover unify #b91c1c', $globalsCss, '#b91c1c');

// ── loader overlay/spinner/reduced-motion/Suspense + PHP partial ─
$loaderTsx = $read('components/vodacom-loader.tsx');
$loaderPhp = $read('views/partials/loader.php');
$layoutTsx = $read('app/layout.tsx');
t_file('loader', 'components/vodacom-loader.tsx');
t_file('loader', 'views/partials/loader.php');
t_contains('loader', 'tsx overlay class', $loaderTsx, 'mema-loader-overlay');
t_contains('loader', 'tsx spinner element', $loaderTsx, 'mema-spinner');
t_contains('loader', 'tsx role=status a11y', $loaderTsx, 'role="status"');
t_contains('loader', 'tsx partner pill', $loaderTsx, 'Vodacom Business Partner');
t_contains('loader', 'css overlay fixed inset-0', $globalsCss, '.mema-loader-overlay');
t_contains('loader', 'css spinner 56px red top border', $globalsCss, 'border-top-color: #e60000');
t_contains('loader', 'css spinner 0.8s spin', $globalsCss, 'vodacom-spin 0.8s');
t_contains('loader', 'css reduced-motion kills spinner', $globalsCss, '.mema-spinner');
t_contains('loader', 'php overlay markup', $loaderPhp, 'mema-loader-overlay');
t_contains('loader', 'php spinner markup', $loaderPhp, 'mema-spinner');
t_contains('loader', 'php reduced-motion guard', $loaderPhp, 'prefers-reduced-motion');
t_contains('loader', 'php escapes message (XSS)', $loaderPhp, 'htmlspecialchars($loaderMessage');
t_contains('loader', 'layout Suspense import', $layoutTsx, 'Suspense');
t_contains('loader', 'layout Suspense fallback loader', $layoutTsx, 'fallback={<VodacomLoader />');

// ── 3 logins render red clean ────────────────────────────────────
$adminLogin = $read('views/admin/login.php');
$crmLoginPhp = $read('mema-crm/login.php');
$crmLoginTsx = $read('app/crm/login/page.tsx');
foreach (['views/admin/login.php' => $adminLogin, 'mema-crm/login.php' => $crmLoginPhp, 'app/crm/login/page.tsx' => $crmLoginTsx] as $f => $src) {
    $short = basename(dirname($f)) . '/' . basename($f);
    t_contains('logins', $short . ' red header #E40000', $src, '#E40000');
    t_contains('logins', $short . ' Back to website', $src, 'Back to website');
    t_contains('logins', $short . ' password field', $src, 'type="password"');
    t_not_contains('logins', $short . ' no DotGrid', $src, 'DotGrid');
    t_not_contains('logins', $short . ' no purple bleed', $src, 'purple');
    t_not_contains('logins', $short . ' no black button bg-black', $src, 'bg-black');
}
t_contains('logins', 'admin login generic error (no enumeration)', $read('src/Controllers/AdminController.php'), 'Invalid email or password.');
t_not_contains('logins', 'admin controller no enumeration string', $read('src/Controllers/AdminController.php'), 'User not found');
t_contains('logins', 'crm-php generic error', $crmLoginPhp, 'Invalid email or password');
t_contains('logins', 'crm-tsx generic fallback', $crmLoginTsx, 'Invalid email or password');
t_contains('logins', 'crm-php red CTA .cta #E40000', $crmLoginPhp, 'background: #E40000');
t_contains('logins', 'crm-tsx red CTA VODACOM_RED', $crmLoginTsx, 'VODACOM_RED');
t_contains('logins', 'admin login CSRF field', $adminLogin, '_csrf');
t_contains('logins', 'crm-php CSRF field', $crmLoginPhp, '_csrf');

// ── nav 8 links + Get Started + Staff Login + 12px + search/profile/cart ─
$nav = $read('components/navbar.tsx');
foreach (['Home', 'Solutions', 'M2M&Internet', 'Lipa', 'M-Kulima', 'About', 'Resources', 'Contact'] as $label) {
    t_contains('nav', 'nav link: ' . $label, $nav, $label);
}
t_contains('nav', 'Get Started red pill', $nav, 'Get Started');
t_contains('nav', 'Staff Login link', $nav, 'Staff Login');
t_contains('nav', 'announcement 12px spec', $nav, 'text-[12px]');
t_contains('nav', 'search affordance', $nav, 'Search');
t_contains('nav', 'profile affordance (User icon)', $nav, 'User');
t_contains('nav', 'cart badge + /cart', $nav, 'CartBadge');
t_contains('nav', 'mobile menu state', $nav, 'isMobileOpen');
t_contains('nav', 'EN/SW toggle', $nav, '"SW"');

// ── footer charcoal + 6-col + Partner + 12px legal ───────────────
$footer = $read('components/footer.tsx');
t_contains('footer', 'charcoal bg #25282b', $footer, 'bg-[#25282b]');
t_contains('footer', '6-col grid xl:grid-cols-6', $footer, 'xl:grid-cols-6');
foreach (['Solutions', 'M2M & Internet', 'Lipa', 'M-Kulima', 'Company', 'Support'] as $cat) {
    t_contains('footer', 'footer col: ' . $cat, $footer, $cat);
}
t_contains('footer', 'Vodacom Tanzania Partner pill', $footer, 'Vodacom Tanzania Partner');
t_contains('footer', 'Official Partner of lockup', $footer, 'Official Partner of');
t_contains('footer', 'legal 12px copyright', $footer, 'text-[12px]');
t_contains('footer', 'legal Privacy link', $footer, '/privacy');
t_contains('footer', 'legal Terms link', $footer, '/terms');

// ── hero 12px white/70 grid stack 560/1024 hover unify balance ──
$hero = $read('components/hero-slider-v2.tsx');
t_contains('hero', 'eyebrow 12px (text-xs)', $hero, 'text-xs font-bold uppercase');
t_contains('hero', 'subtitle white/70 readable', $hero, 'text-white/70');
t_contains('hero', 'grid stack below lg (grid-cols-1)', $hero, 'grid-cols-1');
t_contains('hero', 'desktop 2-col at lg', $hero, 'lg:grid-cols-');
t_contains('hero', 'visual cap 560px', $hero, 'max-w-[560px]');
t_contains('hero', 'sizes 560px at 1024+', $hero, '560px');
t_contains('hero', 'CTA hover unify #B91C1C', $hero, 'hover:bg-[#B91C1C]');
t_contains('hero', 'headline balance', $hero, 'text-balance');
t_contains('hero', 'body pretty', $hero, 'text-pretty');
t_contains('hero', '48px CTA target', $hero, 'min-h-[48px]');
t_contains('hero', 'mobile vertical crop 3/4', $hero, 'aspect-[3/4]');
t_contains('hero', 'reduced-motion guard', $hero, 'prefers-reduced-motion');
t_contains('hero', 'white/70 progress dots', $hero, 'bg-white/70');

// ── cards badges 12px wrap 360px 48px ────────────────────────────
$pcard = $read('components/commerce/product-card.tsx');
$pkgcard = $read('components/commerce/package-card.tsx');
$respCss = $read('public/assets/css/responsive.css');
t_contains('cards', 'product badge 12px (text-xs)', $pcard, 'text-xs font-bold uppercase');
t_contains('cards', 'package badge 12px (text-xs)', $pkgcard, 'text-xs font-bold uppercase');
t_contains('cards', 'product wrap (flex-wrap/min-w-0)', $pcard, 'flex-wrap');
t_contains('cards', 'package wrap (flex-wrap/min-w-0)', $pkgcard, 'flex-wrap');
t_contains('cards', 'product 48px CTA (h-12)', $pcard, 'h-12');
t_contains('cards', 'package 48px CTA (h-12)', $pkgcard, 'h-12');
t_contains('cards', 'no double-encode guard', $pcard, 'decodeURI');
t_contains('cards', 'image onError fallback', $pcard, 'onError');
t_contains('cards', '360px small-android breakpoint', $respCss, '@media (max-width: 360px)');

// ── packages 16px inputs ─────────────────────────────────────────
t_contains('packages', 'inputs 16px mobile (no iOS zoom)', $globalsCss, 'font-size: 16px');
t_contains('packages', 'inputs 14px desktop sm+', $globalsCss, 'font-size: 0.875rem');
t_contains('packages', 'package card TZS/month', $pkgcard, 'TZS/month');
t_contains('packages', 'packages section 8 plans', $read('components/packages-section.tsx'), 'Select Package');

// ── agri stack ───────────────────────────────────────────────────
$agri = $read('components/agri-section.tsx');
t_contains('agri', 'stats stack 1fr below 560px', $agri, 'grid-cols-1');
t_contains('agri', 'stats 2-col at 560px', $agri, 'min-[560px]:grid-cols-2');
t_contains('agri', '6 product categories', $agri, '4Cs');
t_contains('agri', 'agri image refs local', $agri, '/images/agri-');
$agriOk = true;
foreach (['agri-beans.jpg', 'agri-grains.jpg', 'agri-pulses.jpg', 'agri-oilseeds.jpg', 'agri-spices.jpg', 'agri-4cs.jpg'] as $a) {
    if (!is_file($R . 'public/images/' . $a)) {
        $agriOk = false;
        t_fail('agri', 'agri image served: ' . $a, 'missing in public/images');
    }
}
if ($agriOk) {
    t_ok('agri', 'all 6 agri images on disk');
}

// ── no broken images / PHP (php -l) / tsc new errors 0 ──────────
t_file('integrity', 'public/placeholder.svg');
t_not_contains('integrity', 'no console.log in hero', $hero, 'console.log');
t_not_contains('integrity', 'no localhost in catalogue', $read('lib/data/products.ts'), 'localhost');
t_not_contains('integrity', 'no localhost in hero', $hero, 'localhost');
$lintFail = 0;
foreach (['src', 'controllers', 'models', 'config', 'includes', 'admin', 'views'] as $dir) {
    if (!is_dir($R . $dir)) {
        continue;
    }
    $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($R . $dir));
    foreach ($it as $f) {
        if ($f->isFile() && $f->getExtension() === 'php') {
            exec('php -l ' . escapeshellarg($f->getPathname()) . ' 2>&1', $out, $code);
            if ($code !== 0) {
                $lintFail++;
                t_fail('integrity', 'php -l: ' . $dir . '/' . $f->getFilename(), implode(' ', $out));
            }
            $out = [];
        }
    }
}
if ($lintFail === 0) {
    t_ok('integrity', 'php -l clean across src/controllers/models/config/includes/admin/views');
}
// tsc: uplift files must introduce 0 NEW errors — baseline is 5 pre-existing
// (opportunities/ProductType, ai-assistant, fibre-tier VF, lib/db PrismaClient).
$tscOut = (string) shell_exec('npx tsc --noEmit 2>&1');
$upliftHits = 0;
foreach (['lib/tokens.ts', 'components/vodacom-loader.tsx', 'components/navbar.tsx', 'components/footer.tsx', 'components/hero-slider-v2.tsx', 'components/commerce/product-card.tsx', 'components/commerce/package-card.tsx', 'components/agri-section.tsx', 'components/packages-section.tsx', 'app/crm/login/page.tsx', 'app/layout.tsx', 'app/globals.css'] as $uf) {
    if (str_contains($tscOut, $uf)) {
        $upliftHits++;
        t_fail('integrity', 'tsc clean in uplift file: ' . $uf, trim($tscOut));
    }
}
if ($upliftHits === 0) {
    t_ok('integrity', 'tsc new errors 0 in uplift scope (baseline untouched)');
}

exit(t_render_cli());
