<?php
/**
 * MEMA Holdings — Base layout (T3 DesignSystem).
 * Full document: SEO head slots + glass navbar + footer + defer scripts.
 *
 * Slots (via mema_view $data):
 *   $title, $subtitle, $metaDescription, $canonical,
 *   $ogTitle, $ogDescription, $ogImage, $ogType, $robots,
 *   $active (current path), $content (captured view HTML),
 *   $pageCss (extra css href), $pageJs (extra js src)
 */
declare(strict_types=1);

$config = $GLOBALS['memaConfig'] ?? [];
$baseUrl = defined('MEMA_BASE_URL') ? MEMA_BASE_URL : ($config['BASE_URL'] ?? '');
$active = $active ?? '/';
$content = $content ?? '';

$title = $title ?? ($config['APP_NAME'] ?? 'MEMA Holdings');
$subtitle = $subtitle ?? ($config['TAGLINE'] ?? 'Vodacom Business Partner — Internet, M2M, Lipa & M-Kulima');
$fullTitle = $title . ' — ' . $subtitle;
$metaDescription = $metaDescription ?? 'MEMA Holdings — Vodacom Business Partner: FWA & SME internet, M2M, Lipa Till, M-Kulima, VodaFibre across Tanzania.';
$canonicalPath = $canonical ?? $active;
$canonicalUrl = rtrim((string) $baseUrl, '/') . $canonicalPath;
$ogTitle = $ogTitle ?? $fullTitle;
$ogDescription = $ogDescription ?? $metaDescription;
$ogImage = $ogImage ?? (rtrim((string) $baseUrl, '/') . '/assets/img/mema-logo.png');
$ogType = $ogType ?? 'website';
$robots = $robots ?? 'index, follow';

$contactEmail = $config['CONTACT_EMAIL'] ?? 'info@mema.co.tz';
$contactPhone = $config['CONTACT_PHONE'] ?? '+255655210316';
$contactPhoneAlt = $config['CONTACT_PHONE_ALT'] ?? '+255759210314';
$whatsapp = $config['SHOP_WHATSAPP'] ?? '255763444442';

$isActive = static function (string $href) use ($active): string {
    $a = rtrim((string) $active, '/');
    $a = $a === '' ? '/' : $a;
    $h = rtrim($href, '/');
    $h = $h === '' ? '/' : $h;
    if ($a === $h) return ' class="active" aria-current="page"';
    if ($h !== '/' && str_starts_with($a, $h . '/')) return ' class="active-parent" aria-current="true"';
    return '';
};
?><?php /* T13 a11y: html lang follows the EN/SW toggle (default en). */ ?>
<?php $memaHtmlLang = (function_exists('mema_lang') ? mema_lang() : 'en') === 'sw' ? 'sw' : 'en'; ?>
<!DOCTYPE html>
<html lang="<?= e($memaHtmlLang) ?>">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title><?= e($fullTitle) ?></title>
<meta name="description" content="<?= e($metaDescription) ?>">
<meta name="robots" content="<?= e($robots) ?>">
<link rel="canonical" href="<?= e($canonicalUrl) ?>">
<meta name="theme-color" content="#E60000">

<!-- Open Graph -->
<meta property="og:type" content="<?= e($ogType) ?>">
<meta property="og:site_name" content="MEMA Holdings">
<meta property="og:title" content="<?= e($ogTitle) ?>">
<meta property="og:description" content="<?= e($ogDescription) ?>">
<meta property="og:url" content="<?= e($canonicalUrl) ?>">
<meta property="og:image" content="<?= e($ogImage) ?>">

<!-- Twitter -->
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="<?= e($ogTitle) ?>">
<meta name="twitter:description" content="<?= e($ogDescription) ?>">
<meta name="twitter:image" content="<?= e($ogImage) ?>">

<link rel="icon" type="image/png" href="<?= e(mema_url('/assets/img/mema-logo.png')) ?>">
<link rel="apple-touch-icon" href="<?= e(mema_url('/assets/img/mema-logo.png')) ?>">

<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="<?= e(mema_asset('css/tokens.css')) ?>">
<link rel="stylesheet" href="<?= e(mema_asset('css/components.css')) ?>">
<link rel="stylesheet" href="<?= e(mema_asset('css/animations.css')) ?>">
<link rel="stylesheet" href="<?= e(mema_asset('css/responsive.css')) ?>">
<?php if (!empty($pageCss)): ?>
<link rel="stylesheet" href="<?= e((string) $pageCss) ?>">
<?php endif; ?>
</head>
<body>
<a class="skip-link" href="#mema-main">Skip to content</a>

<div class="topbar">
  <div class="container">
    <span class="partner-pill"><i data-lucide="badge-check"></i>Vodacom Tanzania Partner</span>
    <span class="hide-sm"><?= e($config['PARTNER_LABEL'] ?? 'Vodacom Business Partner') ?></span>
    <span class="spacer">
      <a class="hide-sm" href="mailto:<?= e($contactEmail) ?>"><?= e($contactEmail) ?></a>
      <a href="tel:<?= e(preg_replace('/\s+/', '', (string) $contactPhone)) ?>"><?= e($contactPhone) ?></a>
      <a class="staff-login" href="<?= e(mema_url('/admin/login')) ?>" aria-label="Staff login" rel="nofollow" style="opacity:.55;font-size:12px;text-decoration:none">Staff Login</a>
    </span>
  </div>
</div>

<header class="navbar" id="mema-navbar" role="banner">
  <div class="container navwrap">
    <a class="brand" href="<?= e(mema_url('/')) ?>" aria-label="MEMA Holdings — home">
      <img src="<?= e(mema_url('/assets/img/mema-logo.png')) ?>" alt="MEMA LOGO" width="44" height="44" fetchpriority="high"
           onerror="this.onerror=null;this.src='<?= e(mema_url('/assets/img/vodacom-logo.png')) ?>'">
      <span class="brand-text"><strong>MEMA</strong><small>HOLDINGS</small></span>
    </a>

    <nav class="nav" aria-label="Primary">
      <a href="<?= e(mema_url('/')) ?>"<?= $isActive('/') ?>>Home</a>
      <a href="<?= e(mema_url('/solutions')) ?>"<?= $isActive('/solutions') ?>>Solutions</a>
      <a href="<?= e(mema_url('/m2m')) ?>"<?= $isActive('/m2m') ?>>M2M&amp;Internet</a>
      <a href="<?= e(mema_url('/lipa')) ?>"<?= $isActive('/lipa') ?>>Lipa</a>
      <a href="<?= e(mema_url('/m-kulima')) ?>"<?= $isActive('/m-kulima') ?>>M-Kulima</a>
      <a href="<?= e(mema_url('/about')) ?>"<?= $isActive('/about') ?>>About</a>
      <a href="<?= e(mema_url('/blog')) ?>"<?= $isActive('/blog') ?>>Resources</a>
      <a href="<?= e(mema_url('/contact')) ?>"<?= $isActive('/contact') ?>>Contact</a>
    </nav>

    <div class="nav-actions">
      <form class="search-inline" action="<?= e(mema_url('/search')) ?>" method="get" role="search">
        <label class="sr-only" for="mema-q">Search MEMA</label>
        <input id="mema-q" name="q" type="search" placeholder="Search…" autocomplete="off">
        <i data-lucide="search"></i>
      </form>
      <button class="icon-btn" id="mema-search-open" aria-label="Open search" aria-controls="mema-search-overlay" aria-expanded="false">
        <i data-lucide="search"></i>
      </button>
      <a class="icon-btn icon-btn--account" href="<?= e(mema_url('/request-service')) ?>" aria-label="Your account / requests">
        <i data-lucide="user-round"></i>
      </a>
      <a class="btn btn--primary btn--sm" href="<?= e(mema_url('/request-service')) ?>">Get Started<i data-lucide="arrow-right"></i></a>
      <button class="icon-btn hamburger" id="mema-hamburger" aria-expanded="false" aria-controls="mema-mobile-menu" aria-label="Open menu">
        <i data-lucide="menu"></i>
      </button>
    </div>
  </div>

  <nav class="mobile-menu" id="mema-mobile-menu" aria-label="Mobile" hidden>
    <form class="search-inline" action="<?= e(mema_url('/search')) ?>" method="get" role="search" style="margin-bottom:10px">
      <label class="sr-only" for="mema-q-m">Search MEMA</label>
      <input id="mema-q-m" name="q" type="search" placeholder="Search products, services, guides…" autocomplete="off">
      <i data-lucide="search"></i>
    </form>
    <a class="row" href="<?= e(mema_url('/')) ?>"<?= $isActive('/') ?>>Home<i data-lucide="chevron-right"></i></a>
    <a class="row" href="<?= e(mema_url('/solutions')) ?>"<?= $isActive('/solutions') ?>>Solutions<i data-lucide="chevron-right"></i></a>
    <a class="row" href="<?= e(mema_url('/m2m')) ?>"<?= $isActive('/m2m') ?>>M2M&amp;Internet<i data-lucide="chevron-right"></i></a>
    <a class="row" href="<?= e(mema_url('/lipa')) ?>"<?= $isActive('/lipa') ?>>Lipa<i data-lucide="chevron-right"></i></a>
    <a class="row" href="<?= e(mema_url('/m-kulima')) ?>"<?= $isActive('/m-kulima') ?>>M-Kulima<i data-lucide="chevron-right"></i></a>
    <a class="row" href="<?= e(mema_url('/about')) ?>"<?= $isActive('/about') ?>>About<i data-lucide="chevron-right"></i></a>
    <a class="row" href="<?= e(mema_url('/blog')) ?>"<?= $isActive('/blog') ?>>Resources<i data-lucide="chevron-right"></i></a>
    <a class="row" href="<?= e(mema_url('/contact')) ?>"<?= $isActive('/contact') ?>>Contact<i data-lucide="chevron-right"></i></a>
    <a class="btn btn--primary btn--block" href="<?= e(mema_url('/request-service')) ?>">Get Started<i data-lucide="arrow-right"></i></a>
  </nav>
</header>

<main id="mema-main">
<?= $content ?>
</main>

<div class="search-overlay" id="mema-search-overlay" role="dialog" aria-modal="true" aria-label="Site search" hidden>
  <div class="search-overlay__box">
    <form action="<?= e(mema_url('/search')) ?>" method="get" role="search">
      <label class="sr-only" for="mema-q-overlay">Search MEMA</label>
      <input id="mema-q-overlay" name="q" type="search" placeholder="Routers, fibre, Lipa, M-Kulima, guides…" autocomplete="off">
      <button class="btn btn--secondary" type="submit"><i data-lucide="search"></i>Search</button>
    </form>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px">
      <a class="btn btn--outline btn--sm" href="<?= e(mema_url('/solutions')) ?>">Solutions</a>
      <a class="btn btn--outline btn--sm" href="<?= e(mema_url('/blog')) ?>">Resources</a>
      <a class="btn btn--outline btn--sm" href="<?= e(mema_url('/faq')) ?>">FAQs</a>
    </div>
    <button class="btn btn--ghost btn--sm" id="mema-search-close" type="button" style="margin-top:12px">Close ✕</button>
  </div>
</div>
<script>
(function(){
  var open=document.getElementById('mema-search-open'),ov=document.getElementById('mema-search-overlay'),
      close=document.getElementById('mema-search-close'),input=document.getElementById('mema-q-overlay');
  if(!open||!ov)return;
  function show(){ov.hidden=false;open.setAttribute('aria-expanded','true');if(input)input.focus()}
  function hide(){ov.hidden=true;open.setAttribute('aria-expanded','false');open.focus()}
  open.addEventListener('click',show);
  if(close)close.addEventListener('click',hide);
  ov.addEventListener('click',function(e){if(e.target===ov)hide()});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!ov.hidden)hide();if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();show()}});
})();
</script>
<style>
.search-overlay{position:fixed;inset:0;background:rgba(10,10,10,.55);z-index:90;display:flex;align-items:flex-start;justify-content:center;padding:12vh 16px 16px}
.search-overlay[hidden]{display:none}
.search-overlay__box{background:#fff;border-radius:18px;padding:22px;width:min(620px,100%);box-shadow:0 24px 64px rgba(0,0,0,.28)}
.search-overlay__box form{display:flex;gap:10px}
.search-overlay__box input{flex:1;padding:13px 15px;border:1px solid var(--border);border-radius:12px;font:inherit}
@media(max-width:560px){.search-inline{display:none}}
</style>

<footer class="footer" role="contentinfo">
  <div class="container">
    <div class="footer__top">
      <div class="footer__brand">
        <a class="brand" href="<?= e(mema_url('/')) ?>" aria-label="MEMA Holdings — home" style="color:#111111">
          <img src="<?= e(mema_url('/assets/img/mema-logo.png')) ?>" alt="MEMA LOGO" width="40" height="40"
               onerror="this.onerror=null;this.src='<?= e(mema_url('/assets/img/mema-logo-alt.png')) ?>'">
          <span class="brand-text"><strong>MEMA</strong><small style="color:#777777">HOLDINGS</small></span>
        </a>
        <p>Connecting homes, SMEs, farms and machines across Tanzania — internet, M2M, payments &amp; agri-tech.</p>
        <div class="socials">
          <a href="https://www.instagram.com/mema" aria-label="MEMA on Instagram" rel="noopener" target="_blank"><i data-lucide="instagram"></i></a>
          <a href="https://www.facebook.com/mema" aria-label="MEMA on Facebook" rel="noopener" target="_blank"><i data-lucide="facebook"></i></a>
          <a href="https://x.com/mema" aria-label="MEMA on X" rel="noopener" target="_blank"><i data-lucide="twitter"></i></a>
          <a href="https://www.linkedin.com/company/mema" aria-label="MEMA on LinkedIn" rel="noopener" target="_blank"><i data-lucide="linkedin"></i></a>
          <a href="https://wa.me/<?= e($whatsapp) ?>" aria-label="Chat on WhatsApp" rel="noopener" target="_blank"><i data-lucide="message-circle"></i></a>
        </div>
      </div>

      <div>
        <h4>Solutions</h4>
        <ul>
          <li><a href="<?= e(mema_url('/m2m')) ?>">M2M &amp; Internet</a></li>
          <li><a href="<?= e(mema_url('/lipa')) ?>">Lipa Till</a></li>
          <li><a href="<?= e(mema_url('/m-kulima')) ?>">M-Kulima</a></li>
          <li><a href="<?= e(mema_url('/solutions')) ?>">VodaFibre &amp; FWA</a></li>
          <li><a href="<?= e(mema_url('/solutions')) ?>">All solutions</a></li>
        </ul>
      </div>

      <div>
        <h4>Company</h4>
        <ul>
          <li><a href="<?= e(mema_url('/about')) ?>">About MEMA</a></li>
          <li><a href="<?= e(mema_url('/blog')) ?>">Resources</a></li>
          <li><a href="<?= e(mema_url('/faq')) ?>">FAQ</a></li>
          <li><a href="<?= e(mema_url('/request-service')) ?>">Request a service</a></li>
          <li><a href="<?= e(mema_url('/contact')) ?>">Contact</a></li>
        </ul>
      </div>

      <div>
        <h4>Support</h4>
        <ul>
          <li><a href="<?= e(mema_url('/faq')) ?>">Help centre</a></li>
          <li><a href="<?= e(mema_url('/privacy')) ?>">Privacy</a></li>
          <li><a href="<?= e(mema_url('/terms')) ?>">Terms</a></li>
          <li><a href="<?= e(mema_url('/contact')) ?>">Talk to sales</a></li>
          <li><a href="https://wa.me/<?= e($whatsapp) ?>" rel="noopener" target="_blank">WhatsApp shop</a></li>
        </ul>
      </div>

      <div>
        <h4>Get in touch</h4>
        <div class="footer__contact">
          <a href="mailto:<?= e($contactEmail) ?>"><i data-lucide="mail"></i><?= e($contactEmail) ?></a>
          <a href="tel:<?= e(preg_replace('/\s+/', '', (string) $contactPhone)) ?>"><i data-lucide="phone"></i><?= e($contactPhone) ?></a>
          <a href="tel:<?= e(preg_replace('/\s+/', '', (string) $contactPhoneAlt)) ?>"><i data-lucide="phone-call"></i><?= e($contactPhoneAlt) ?></a>
          <span style="display:inline-flex;gap:9px;align-items:flex-start;color:#777777"><i data-lucide="map-pin" style="width:17px;height:17px;color:#E60000;margin-top:2px"></i>Dar es Salaam, Tanzania</span>
        </div>
      </div>
    </div>

    <div class="footer__bottom">
      <span>© <?= date('Y') ?> MEMA Holdings. All rights reserved.</span>
      <span class="partner"><i data-lucide="badge-check" style="width:15px;height:15px"></i>Vodacom Tanzania Partner</span>
      <span aria-hidden="true" style="opacity:.4">·</span>
      <a class="staff-login" href="<?= e(mema_url('/admin/login')) ?>" aria-label="Staff login" rel="nofollow" style="opacity:.55;font-size:.78rem;text-decoration:none;color:inherit">Staff Login</a>
    </div>
  </div>
</footer>

<div class="toast-stack" id="mema-toasts" aria-live="polite" aria-atomic="false"></div>

<script defer src="https://unpkg.com/lucide@latest/dist/umd/lucide.min.js"></script>
<script defer src="<?= e(mema_asset('js/app.js')) ?>"></script>
<script defer src="<?= e(mema_asset('js/ui.js')) ?>"></script>
<?php if (!empty($pageJs)): ?>
<script defer src="<?= e((string) $pageJs) ?>"></script>
<?php endif; ?>
<?php /* Lead pages pass $pageJs = mema_asset('js/forms.js') from their controller/view. */ ?>
</body>
</html>
