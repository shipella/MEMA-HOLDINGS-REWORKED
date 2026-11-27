<?php
/** MEMA home — T5. Order: HERO → TRUST → CORE(3) → FEATURED services → FWA+Fibre → LIPA → M-KULIMA → WHY → FEATURED GRID → PROMO → BLOG → CTA. */
$lang = function_exists('mema_lang') ? mema_lang() : 'en';
$tr = static fn(string $en, string $sw) => $lang === 'sw' ? $sw : $en;
$heroSlides = $heroSlides ?? [];
$featuredProducts = $featuredProducts ?? [];
$featuredServices = $featuredServices ?? [];
$fibreTiers = $fibreTiers ?? [];
$whyItems = $whyItems ?? [];
$whySection = $whySection ?? null;
$promoSection = $promoSection ?? null;
$promoItems = $promoItems ?? [];
$posts = $posts ?? [];
$showStats = (bool)($showStats ?? false);
// Shop anchors (DB products/category fwa). Controller supplies these;
// re-query here when empty so anchors always render from the DB.
$shopRouters = is_array($shopRouters ?? null) ? $shopRouters : [];
$shopPackages = is_array($shopPackages ?? null) ? $shopPackages : [];
if (($shopRouters === [] || $shopPackages === []) && function_exists('mema_database_connect')) {
  try {
    $pdo = mema_database_connect();
    if ($pdo instanceof PDO) {
      $st = $pdo->query("SELECT p.*, c.name AS category_name, c.slug AS category_slug FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE p.status = 'active' AND c.slug = 'fwa' ORDER BY p.sort_order ASC, p.id ASC LIMIT 20");
      $fwa = $st ? ($st->fetchAll() ?: []) : [];
      if ($shopRouters === []) {
        $want = ['vodacom-gl738-4g', 'zte-k12-4g-plus', 'atel-ld571-5g', 'nokia-fastmile-5g', 'zte-mc888-5g-flagship'];
        $bySlug = [];
        foreach ($fwa as $row) { $bySlug[(string)($row['slug'] ?? '')] = $row; }
        foreach ($want as $s) { if (isset($bySlug[$s])) { $shopRouters[] = $bySlug[$s]; } }
        if (count($shopRouters) < 5) {
          foreach ($fwa as $r) {
            if ((int)($r['sort_order'] ?? 999) >= 100) { continue; }
            $dup = false;
            foreach ($shopRouters as $s2) { if (($s2['slug'] ?? '') === ($r['slug'] ?? '')) { $dup = true; break; } }
            if (!$dup) { $shopRouters[] = $r; }
            if (count($shopRouters) >= 5) { break; }
          }
        }
        $shopRouters = array_slice($shopRouters, 0, 5);
      }
      if ($shopPackages === []) {
        $pkgs = array_values(array_filter($fwa, static fn($r): bool => (int)($r['sort_order'] ?? 0) >= 300));
        usort($pkgs, static fn($a, $b): int => ((float)($a['price'] ?? 0)) <=> ((float)($b['price'] ?? 0)));
        $shopPackages = array_slice($pkgs, 0, 8);
      }
    }
  } catch (Throwable $e) { /* empty states below */ }
}
// Normalize legacy /images/ spaced/uppercase paths → /assets/img lowercase-dash,
// else percent-encode each segment so spaces/uppercase never break URLs.
$imgUrl = static function (string $raw): string {
  $raw = trim($raw) !== '' ? trim($raw) : '/assets/img/office-1.jpeg';
  $map = [
    '/images/office 1.jpeg' => '/assets/img/office-1.jpeg',
    '/images/office 2.jpeg' => '/assets/img/office-2.jpeg',
    '/images/lipa front mema.png' => '/assets/img/lipa-front.png',
    '/images/5G main atel dw 516.png' => '/assets/img/router-atel-dw516.png',
    '/images/vodacom-logo.png' => '/assets/img/vodacom-logo.png',
    '/images/agri-beans.jpg' => '/assets/img/foot-image.png',
    '/images/agri-grains.jpg' => '/assets/img/foot-image.png',
    // Legacy DB product paths (seeds.sql, spaced/uppercase) → lowercase-dash files.
    '/images/GL738.jpeg' => '/assets/img/router-gl738.jpeg',
    '/images/ZTE K12.jpeg' => '/assets/img/router-zte-k12.jpeg',
    '/images/ATEL LD 571.jpeg' => '/assets/img/router-atel-ld571.jpeg',
    '/images/NOKIA 5G FASTMILE.jpeg' => '/assets/img/router-nokia-fastmile.jpeg',
    '/images/ZTE MC888.jpeg' => '/assets/img/router-zte-mc888.jpeg',
    '/images/SME BUNDLES.png' => '/assets/img/sme-bundles.png',
    '/images/master-airtime.png' => '/assets/img/master-airtime.png',
    '/images/bulk-sms.png' => '/assets/img/bulk-sms.png',
    '/images/stock 4G.webp' => '/assets/img/router-4g.png',
  ];
  if (isset($map[$raw])) { $raw = $map[$raw]; }
  // Prefer downloaded web/ variant when present, else /assets/img fallback,
  // else vodacom-logo.png — never emit a 404 or spaced path.
  if (str_starts_with($raw, '/assets/img/') && !str_starts_with($raw, '/assets/img/web/')) {
    $base = basename($raw);
    if (defined('MEMA_ROOT') && is_file(MEMA_ROOT . '/public/assets/img/web/' . $base)) {
      $raw = '/assets/img/web/' . $base;
    } elseif (defined('MEMA_ROOT') && !is_file(MEMA_ROOT . '/public/assets/img/' . $base)) {
      $raw = '/assets/img/vodacom-logo.png';
    }
  }
  $parts = explode('/', $raw);
  foreach ($parts as $i => $seg) {
    if ($seg === '' || str_contains($seg, '?') || str_contains($seg, '#')) { continue; }
    $parts[$i] = rawurlencode($seg);
  }
  $enc = implode('/', $parts);
  return function_exists('mema_url') ? mema_url($enc) : $enc;
};
$fallbackSlides = [
  ['eyebrow' => 'Vodacom Business Partner', 'headline' => 'Connected Businesses', 'description' => 'Vodacom 4G/5G routers, VodaFibre and SME bundles with installation support.', 'primary_label' => 'Explore Solutions', 'primary_url' => '/solutions', 'secondary_label' => 'Talk to Us', 'secondary_url' => '/contact', 'background_image' => '/assets/img/office-1.jpeg'],
  ['eyebrow' => 'Vodacom Business Partner', 'headline' => 'Smarter Payments', 'description' => 'Free Lipa na M-Pesa Till registration with Till number in 24 hours.', 'primary_label' => 'Explore Solutions', 'primary_url' => '/lipa', 'secondary_label' => 'Talk to Us', 'secondary_url' => '/contact', 'background_image' => '/assets/img/lipa-front.png'],
  ['eyebrow' => 'Vodacom Business Partner', 'headline' => 'Better Agriculture', 'description' => 'M-Kulima farm-gate produce, sorted, graded and delivered.', 'primary_label' => 'Explore Solutions', 'primary_url' => '/m-kulima', 'secondary_label' => 'Talk to Us', 'secondary_url' => '/contact', 'background_image' => '/assets/img/office-2.jpeg'],
];
$slides = $heroSlides !== [] ? $heroSlides : $fallbackSlides;
$slideCount = count($slides);
$whyIcons = ['badge-check', 'wifi', 'truck', 'headset', 'wallet', 'sprout'];
?>
<style>
.mema-hero-fade{animation:heroFadeUp .9s cubic-bezier(.22,1,.36,1) both}
.mema-hero-fade.d1{animation-delay:.08s}.mema-hero-fade.d2{animation-delay:.16s}.mema-hero-fade.d3{animation-delay:.24s}
@keyframes heroFadeUp{from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:none}}
.hero__bg img{will-change:transform}
.trust-strip{background:#fff;border-bottom:1px solid var(--border);padding:14px 0;overflow:hidden}
.trust-strip .container{display:flex;gap:28px;align-items:center;justify-content:center;flex-wrap:wrap;font-size:.88rem;color:var(--text-2)}
.trust-strip strong{color:var(--text)}
.core-card__media{aspect-ratio:16/10;overflow:hidden;background:var(--surface)}
.core-card__media img{width:100%;height:100%;object-fit:cover;transition:transform .48s cubic-bezier(.22,1,.36,1)}
.card:hover .core-card__media img{transform:scale(1.07)}
.band-red{background:linear-gradient(135deg,#7A0000 0%,#B91C1C 55%,#E60000 100%);color:#fff;border-radius:var(--radius-xl)}
.band-red .muted,.band-red .lead{color:#FFD9D9}
/* Back-compat alias: old band-dark now maps to FWA red band. */
.band-dark{background:linear-gradient(135deg,#7A0000 0%,#B91C1C 55%,#E60000 100%);color:#fff;border-radius:var(--radius-xl)}
.band-dark .muted,.band-dark .lead{color:#FFD9D9}
.band-lipa{background:var(--primary-red);color:#fff;border-radius:var(--radius-xl)}
.why-ico{width:52px;height:52px;border-radius:14px;background:var(--surface);border:1px solid var(--border);display:inline-flex;align-items:center;justify-content:center}
.why-ico .lucide{width:25px;height:25px;color:var(--primary-dark-2)}
.promo-banner{display:grid;grid-template-columns:1.05fr .95fr;gap:28px;align-items:center;background:var(--white);border:1px solid var(--border);border-radius:var(--radius-xl);overflow:hidden;box-shadow:var(--shadow-md)}
.promo-banner__media{min-height:280px;background:var(--surface) radial-gradient(60% 60% at 50% 20%,rgba(230,0,0,0.10),transparent 70%)}
.promo-banner__media img{width:100%;height:100%;object-fit:cover}
.cta-red{background:var(--primary-red);color:#fff;border-radius:var(--radius-xl);text-align:center;padding:clamp(44px,6vw,72px) 24px}
.lang-toggle{display:inline-flex;gap:6px;align-items:center;font-size:.82rem}
.lang-toggle a{text-decoration:none;padding:6px 12px;border-radius:999px;border:1px solid var(--border)}
.lang-toggle a[aria-current="true"]{background:var(--primary-red);color:#fff;border-color:var(--primary-red)}
.faq-mini,.blog-card__meta{font-size:.84rem;color:var(--muted)}
@media(max-width:900px){.promo-banner{grid-template-columns:1fr}}
@media(max-width:560px){.band-lipa{grid-template-columns:1fr !important}section[aria-labelledby="mema-agri"] .container{grid-template-columns:1fr !important}}
@media(prefers-reduced-motion:reduce){.mema-hero-fade{animation:none}}
</style>

<!-- HERO slider (admin hero_slides; parallax fade-up) -->
<section class="hero" aria-label="<?= e($tr('Featured', 'Maalum')) ?>" data-hero-slider>
  <div class="hero__bg" aria-hidden="true">
    <?php foreach ($slides as $i => $s): ?>
      <img src="<?= e($imgUrl((string)($s['background_image'] ?? '/assets/img/office-1.jpeg'))) ?>" alt="" <?= $i === 0 ? 'class="is-current" fetchpriority="high"' : 'loading="lazy"' ?> onerror="this.onerror=null;this.src='<?= e(mema_url('/assets/img/vodacom-logo.png')) ?>'">
    <?php endforeach; ?>
  </div>
  <div class="hero__overlay" aria-hidden="true"></div>
  <div class="container hero__inner">
    <div class="hero__copy">
      <div class="lang-toggle" style="margin-bottom:14px">
        <a href="<?= e(mema_lang_url('en')) ?>" <?= $lang === 'en' ? 'aria-current="true"' : '' ?>>EN</a>
        <a href="<?= e(mema_lang_url('sw')) ?>" <?= $lang === 'sw' ? 'aria-current="true"' : '' ?>>SW</a>
      </div>
      <div id="mema-hero-copy">
        <?php foreach ($slides as $i => $s): ?>
          <div data-hero-pane="<?= (int) $i ?>" <?= $i === 0 ? '' : 'hidden' ?>>
            <p class="eyebrow mema-hero-fade"><?= e((string)($s['eyebrow'] ?? 'Vodacom Business Partner')) ?></p>
            <h1 class="mema-hero-fade d1"><?= e((string)($s['headline'] ?? 'MEMA Holdings')) ?></h1>
            <?php if (!empty($s['description'])): ?><p class="sub mema-hero-fade d2"><?= e((string)$s['description']) ?></p><?php endif; ?>
            <div class="hero__ctas mema-hero-fade d3">
              <a class="btn btn--secondary" href="<?= e(mema_url((string)($s['primary_url'] ?? '/solutions'))) ?>"><?= e((string)($s['primary_label'] ?? $tr('Explore Solutions', 'Chungua Huduma'))) ?><i data-lucide="arrow-right"></i></a>
              <a class="btn btn--light" href="<?= e(mema_url((string)($s['secondary_url'] ?? '/contact'))) ?>"><?= e((string)($s['secondary_label'] ?? $tr('Talk to Us', 'Wasiliana Nasi'))) ?></a>
            </div>
          </div>
        <?php endforeach; ?>
      </div>
      <?php if ($showStats): ?>
        <div class="hero__stats" aria-label="Verified highlights">
          <?php foreach ((array)($settings['hero_stats'] ?? []) as $st): ?>
            <div><strong><?= e((string)($st['value'] ?? '')) ?></strong><span><?= e((string)($st['label'] ?? '')) ?></span></div>
          <?php endforeach; ?>
        </div>
      <?php endif; ?>
    </div>
    <div aria-hidden="true"></div>
  </div>
  <?php if ($slideCount > 1): ?>
    <div class="hero__dots" role="tablist" aria-label="Slides">
      <?php foreach ($slides as $i => $s): ?>
        <button type="button" role="tab" data-hero-dot="<?= (int) $i ?>" aria-selected="<?= $i === 0 ? 'true' : 'false' ?>" aria-label="Slide <?= (int) $i + 1 ?>"></button>
      <?php endforeach; ?>
    </div>
  <?php endif; ?>
</section>

<!-- TRUST -->
<div class="trust-strip" role="note" aria-label="Partnership">
  <div class="container">
    <span class="partner-pill" style="border-color:var(--border-strong);color:var(--text)"><i data-lucide="badge-check"></i><?= e($tr('Vodacom Tanzania Partner', 'Mshirika wa Vodacom Tanzania')) ?></span>
    <span><?= e($tr('Authorised Vodacom Business connectivity & payments partner.', 'Mshirika aliyeidhinishwa wa Vodacom Business.')) ?></span>
    <strong><a href="<?= e(mema_url('/about')) ?>" style="text-decoration:none"><?= e($tr('Why MEMA →', 'Kwa nini MEMA →')) ?></a></strong>
  </div>
</div>

<!-- 3 CORE cards -->
<section class="section section--tight" aria-labelledby="mema-core">
  <div class="container">
    <p class="eyebrow"><?= e($tr('Shop by vertical', 'Nunua kwa sekta')) ?></p>
    <h2 class="h-display" id="mema-core" style="font-size:clamp(1.8rem,3.4vw,2.6rem)"><?= e($tr('Three cores. One partner.', 'Nyanja tatu. Mshirika mmoja.')) ?></h2>
    <div class="grid grid--3" style="margin-top:22px">
      <article class="card">
        <div class="core-card__media"><img src="<?= e($imgUrl('/assets/img/router-atel-dw516.png')) ?>" alt="M2M and Internet routers" loading="lazy" onerror="this.onerror=null;this.src='<?= e(mema_url('/assets/img/vodacom-logo.png')) ?>'"></div>
        <div class="product-card__body">
          <h3 class="product-card__name">M2M &amp; Internet</h3>
          <p class="product-card__meta"><?= e($tr('FWA routers, SME bundles, managed Machine-to-Machine SIMs.', 'Ruta za FWA, vifurushi SME, SIM za M2M.')) ?></p>
          <div class="product-card__cta"><a class="service-card__link" href="<?= e(mema_url('/m2m')) ?>"><?= e($tr('Explore', 'Chungua')) ?><i data-lucide="arrow-right"></i></a><span class="arrow" aria-hidden="true"><i data-lucide="arrow-right"></i></span></div>
        </div>
      </article>
      <article class="card">
        <div class="core-card__media"><img src="<?= e($imgUrl('/assets/img/lipa-front.png')) ?>" alt="Lipa na M-Pesa Till" loading="lazy" onerror="this.onerror=null;this.src='<?= e(mema_url('/assets/img/vodacom-logo.png')) ?>'"></div>
        <div class="product-card__body">
          <h3 class="product-card__name">Lipa</h3>
          <p class="product-card__meta"><?= e($tr('Free Till registration, number in 24h, QR stand included.', 'Usajili wa Till bure, namba kwa 24h.')) ?></p>
          <div class="product-card__cta"><a class="service-card__link" href="<?= e(mema_url('/lipa')) ?>"><?= e($tr('Explore', 'Chungua')) ?><i data-lucide="arrow-right"></i></a><span class="arrow" aria-hidden="true"><i data-lucide="arrow-right"></i></span></div>
        </div>
      </article>
      <article class="card">
        <div class="core-card__media"><img src="<?= e($imgUrl('/assets/img/foot-image.png')) ?>" alt="M-Kulima farm produce" loading="lazy" onerror="this.onerror=null;this.src='<?= e(mema_url('/assets/img/vodacom-logo.png')) ?>'"></div>
        <div class="product-card__body">
          <h3 class="product-card__name">M-Kulima</h3>
          <p class="product-card__meta"><?= e($tr('Farm-gate produce, sorted and graded. Seasonal pricing.', 'Mazao ya shambani, yamepangwa. Bei za msimu.')) ?></p>
          <div class="product-card__cta"><a class="service-card__link" href="<?= e(mema_url('/m-kulima')) ?>"><?= e($tr('Explore', 'Chungua')) ?><i data-lucide="arrow-right"></i></a><span class="arrow" aria-hidden="true"><i data-lucide="arrow-right"></i></span></div>
        </div>
      </article>
    </div>
  </div>
</section>

<!-- FEATURED services (DB) -->
<section class="section section--surface section--tight" aria-labelledby="mema-featured-svc">
  <div class="container">
    <p class="eyebrow"><?= e($tr('Featured', 'Maalum')) ?></p>
    <h2 class="h-display" id="mema-featured-svc" style="font-size:clamp(1.8rem,3.4vw,2.6rem)"><?= e($tr('Services businesses ask for', 'Huduma zinazoombwa')) ?></h2>
    <?php if ($featuredServices !== []): ?>
      <div class="grid grid--3" style="margin-top:22px">
        <?php foreach ($featuredServices as $svc): ?>
          <article class="card service-card">
            <?php if (!empty($svc['image'])): ?><img src="<?= e(mema_url((string)$svc['image'])) ?>" alt="<?= e((string)$svc['name']) ?>" loading="lazy" style="border-radius:12px;aspect-ratio:16/9;object-fit:cover" onerror="this.remove()"><?php endif; ?>
            <span class="badge badge--business"><?= e($tr('Service', 'Huduma')) ?></span>
            <h3><?= e((string)$svc['name']) ?></h3>
            <?php if (!empty($svc['short_desc'])): ?><p><?= e((string)$svc['short_desc']) ?></p><?php endif; ?>
            <p class="price" style="font-size:1rem"><?= e(mema_price_label($svc)) ?></p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px">
              <a class="btn btn--outline btn--sm" href="<?= e(mema_url('/services/' . (string)$svc['slug'])) ?>"><?= e($tr('Learn More', 'Jifunze zaidi')) ?></a>
              <a class="btn btn--primary btn--sm" href="<?= e(mema_url('/request-service')) ?>"><?= e($tr('Get Started', 'Anza')) ?><i data-lucide="arrow-right"></i></a>
            </div>
          </article>
        <?php endforeach; ?>
      </div>
    <?php else: ?>
      <p class="muted"><?= e($tr('Services are being updated — talk to us on WhatsApp and we will recommend the right fit.', 'Huduma zinaandaliwa — wasiliana nasi WhatsApp tukupendekezee.')) ?> <a href="<?= e(mema_url('/contact')) ?>"><?= e($tr('Contact us', 'Wasiliana nasi')) ?></a></p>
    <?php endif; ?>
  </div>
</section>

<!-- FWA dark + VodaFibre DB tiers -->
<section class="section section--tight" aria-labelledby="mema-fibre">
  <div class="container">
    <div class="band-red" style="padding:clamp(28px,4vw,52px)">
      <p class="eyebrow" style="color:#FFFFFF"><?= e($tr('FWA + VodaFibre', 'FWA + VodaFibre')) ?></p>
      <h2 class="h-display" id="mema-fibre" style="font-size:clamp(1.8rem,3.4vw,2.6rem);color:#fff"><?= e($tr('Home & business internet', 'Intaneti ya nyumbani na biashara')) ?></h2>
      <p class="lead"><?= e($tr('FWA routers work anywhere with Vodacom 4G/5G. VodaFibre tiers include a free router — share your location and we confirm coverage.', 'Ruta za FWA zinafanya kazi kokote na Vodacom 4G/5G. VodaFibre inajumuisha ruta bure.')) ?></p>
      <?php if ($fibreTiers !== []): ?>
        <div class="grid grid--4" style="margin-top:22px">
          <?php foreach ($fibreTiers as $t): ?>
            <article class="card" style="border-color:rgba(255,255,255,.2)">
              <div class="product-card__body">
                <?php if (!empty($t['badge'])): ?><span class="badge <?= e(mema_badge_class((string)$t['badge'])) ?>"><?= e((string)$t['badge']) ?></span><?php endif; ?>
                <h3 class="product-card__name"><?= e((string)$t['name']) ?></h3>
                <?php if (!empty($t['short_desc'])): ?><p class="product-card__meta"><?= e((string)$t['short_desc']) ?></p><?php endif; ?>
                <p class="price"><?= e(mema_format_tzs($t['price'] ?? null, (string)($t['currency'] ?? 'TSh'))) ?></p>
                <a class="btn btn--light btn--sm" href="<?= e(mema_url('/request-service')) ?>"><?= e($tr('Check coverage', 'Angalia coverage')) ?></a>
              </div>
            </article>
          <?php endforeach; ?>
        </div>
      <?php else: ?>
        <p><a class="btn btn--light" href="<?= e(mema_url('/contact')) ?>"><?= e($tr('Contact us for fibre availability', 'Wasiliana nasi kuangalia fibre')) ?></a></p>
      <?php endif; ?>
    </div>
  </div>
</section>

<!-- LIPA red/white Become Merchant -->
<section class="section section--tight" aria-labelledby="mema-lipa">
  <div class="container">
    <div class="band-lipa" style="padding:clamp(28px,4vw,52px);display:grid;grid-template-columns:1.1fr .9fr;gap:26px;align-items:center">
      <div>
        <p class="eyebrow" style="color:#fff"><?= e($tr('Lipa na M-Pesa', 'Lipa na M-Pesa')) ?></p>
        <h2 class="h-display" id="mema-lipa" style="font-size:clamp(1.8rem,3.4vw,2.6rem);color:#fff"><?= e($tr('Become a Merchant', 'Kuwa Mfanyabiashara')) ?></h2>
        <p style="color:#ffe1e1;max-width:52ch"><?= e($tr('Free Till registration. Till number in 24 hours with QR stand included.', 'Usajili wa Till bure. Namba kwa saa 24 na QR stand.')) ?></p>
        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:18px">
          <a class="btn btn--light" href="<?= e(mema_url('/lipa')) ?>"><?= e($tr('Become Merchant', 'Kuwa Mfanyabiashara')) ?><i data-lucide="arrow-right"></i></a>
          <a class="btn btn--outline" style="border-color:#fff;color:#fff" href="<?= e(mema_url('/contact')) ?>"><?= e($tr('Talk to Us', 'Wasiliana Nasi')) ?></a>
        </div>
      </div>
      <div><img src="<?= e($imgUrl('/assets/img/lipa-front.png')) ?>" alt="Lipa Till" loading="lazy" style="border-radius:16px" onerror="this.onerror=null;this.src='<?= e(mema_url('/assets/img/vodacom-logo.png')) ?>'"></div>
    </div>
  </div>
</section>

<!-- M-KULIMA agri -->
<section class="section section--surface section--tight" aria-labelledby="mema-agri">
  <div class="container" style="display:grid;grid-template-columns:.95fr 1.05fr;gap:30px;align-items:center">
    <div><img src="<?= e($imgUrl('/assets/img/foot-image.png')) ?>" alt="M-Kulima grains" loading="lazy" style="border-radius:20px" onerror="this.onerror=null;this.src='<?= e(mema_url('/assets/img/vodacom-logo.png')) ?>'"></div>
    <div>
      <p class="eyebrow">M-Kulima</p>
      <h2 class="h-display" id="mema-agri" style="font-size:clamp(1.8rem,3.4vw,2.6rem)"><?= e($tr('From farm-gate to your gate', 'Kutoka shambani hadi mlangoni')) ?></h2>
      <p class="lead"><?= e($tr('Beans, grains, pulses, oilseeds, spices and 4Cs — sorted, graded and delivered. Seasonal pricing: contact us for today price.', 'Maharage, nafaka, kunde, mafuta, viungo na 4Cs — bei za msimu, uliza bei ya leo.')) ?></p>
      <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:18px">
        <a class="btn btn--primary" href="<?= e(mema_url('/m-kulima')) ?>"><?= e($tr('Explore M-Kulima', 'Chungua M-Kulima')) ?><i data-lucide="arrow-right"></i></a>
        <a class="btn btn--outline" href="<?= e(mema_url('/contact')) ?>"><?= e($tr('Contact us', 'Wasiliana nasi')) ?></a>
      </div>
    </div>
  </div>
</section>

<!-- WHY (4-6 icons, DB) -->
<section class="section section--tight" aria-labelledby="mema-why">
  <div class="container">
    <p class="eyebrow"><?= e($tr('Why MEMA', 'Kwa nini MEMA')) ?></p>
    <h2 class="h-display" id="mema-why" style="font-size:clamp(1.8rem,3.4vw,2.6rem)"><?= e(!empty($whySection['title']) ? (string)$whySection['title'] : $tr('A partner for growth', 'Mshirika wa ukuaji')) ?></h2>
    <?php if (!empty($whySection['subtitle'])): ?><p class="lead"><?= e((string)$whySection['subtitle']) ?></p><?php endif; ?>
    <?php if ($whyItems !== []): ?>
      <div class="grid grid--3" style="margin-top:22px">
        <?php foreach (array_slice($whyItems, 0, 6) as $i => $w): ?>
          <article class="card service-card">
            <span class="why-ico"><i data-lucide="<?= e($whyIcons[$i % count($whyIcons)]) ?>"></i></span>
            <h3><?= e((string)($w['title'] ?? '')) ?></h3>
            <p><?= e((string)($w['text'] ?? '')) ?></p>
          </article>
        <?php endforeach; ?>
      </div>
    <?php else: ?>
      <p class="muted"><?= e($tr('Authorised Vodacom Business partner — free SIM + activation, free Dar delivery, installation support.', 'Mshirika wa Vodacom — SIM bure, usafirishaji bure Dar, msaada wa usakinishaji.')) ?></p>
    <?php endif; ?>
  </div>
</section>

<!-- FEATURED GRID (DB badges) -->
<section class="section section--surface section--tight" aria-labelledby="mema-grid">
  <div class="container">
    <p class="eyebrow"><?= e($tr('Featured products', 'Bidhaa maalum')) ?></p>
    <h2 class="h-display" id="mema-grid" style="font-size:clamp(1.8rem,3.4vw,2.6rem)"><?= e($tr('Picked for business', 'Zilizochaguliwa')) ?></h2>
    <?php if ($featuredProducts !== []): ?>
      <div class="grid grid--4" style="margin-top:22px">
        <?php foreach ($featuredProducts as $i => $pd): ?>
          <article class="card product-card">
            <div class="product-card__media">
              <img src="<?= e($imgUrl(function_exists('mema_product_image') ? mema_product_image($pd) : (string)($pd['image'] ?? '/assets/img/vodacom-logo.png'))) ?>" alt="<?= e((string)$pd['name']) ?>" loading="lazy" onerror="this.onerror=null;this.src='<?= e(mema_url('/assets/img/vodacom-logo.png')) ?>'">
              <?php if (!empty($pd['badge'])): ?><span class="product-card__badges"><span class="badge <?= e(mema_badge_class((string)$pd['badge'])) ?>"><?= e((string)$pd['badge']) ?></span></span><?php endif; ?>
            </div>
            <div class="product-card__body">
              <?php if (!empty($pd['category_name'])): ?><p class="blog-card__meta"><?= e((string)$pd['category_name']) ?></p><?php endif; ?>
              <h3 class="product-card__name"><a href="<?= e(mema_url('/products/' . (string)$pd['slug'])) ?>"><?= e((string)$pd['name']) ?></a></h3>
              <?php if (!empty($pd['short_desc'])): ?><p class="product-card__meta"><?= e((string)$pd['short_desc']) ?></p><?php endif; ?>
              <p class="product-card__price"><span class="price"><?= e(mema_format_tzs($pd['price'] ?? null, (string)($pd['currency'] ?? 'TSh'))) ?></span><?php if (!empty($pd['old_price'])): ?><span class="price--old"><?= e(mema_format_tzs($pd['old_price'], (string)($pd['currency'] ?? 'TSh'))) ?></span><?php endif; ?></p>
              <div class="product-card__cta"><a class="service-card__link cta-reveal" href="<?= e(mema_url('/products/' . (string)$pd['slug'])) ?>"><?= e($tr('Learn More', 'Jifunze zaidi')) ?></a><a class="arrow" href="<?= e(mema_url('/request-service')) ?>" aria-label="Get started"><i data-lucide="arrow-right"></i></a></div>
            </div>
          </article>
        <?php endforeach; ?>
      </div>
    <?php else: ?>
      <p class="muted"><?= e($tr('Catalogue is being updated — ', 'Katalogi inaandaliwa — ')) ?><a href="<?= e(mema_url('/solutions')) ?>"><?= e($tr('browse solutions', 'tazama huduma')) ?></a> <?= e($tr('or', 'au')) ?> <a href="<?= e(mema_url('/contact')) ?>"><?= e($tr('Contact us', 'Wasiliana nasi')) ?></a></p>
    <?php endif; ?>
  </div>
</section>

<!-- SHOP: routers (#products) + unlimited plans (#packages).
     /solutions stays canonical; these anchors are page sections only (no SEO duplicate). -->
<section class="section section--tight" id="products" aria-labelledby="mema-shop-products">
  <div class="container">
    <div style="display:flex;justify-content:space-between;gap:12px;align-items:end;flex-wrap:wrap">
      <div>
        <p class="eyebrow"><?= e($tr('Shop routers', 'Nunua ruta')) ?></p>
        <h2 class="h-display" id="mema-shop-products" style="font-size:clamp(1.8rem,3.4vw,2.6rem)"><?= e($tr('Routers', 'Ruta')) ?></h2>
        <p class="lead" style="margin-bottom:0"><?= e($tr('Vodacom 4G/5G routers with free SIM + activation.', 'Ruta za Vodacom 4G/5G na SIM bure.')) ?></p>
      </div>
      <a class="btn btn--outline btn--sm" href="<?= e(mema_url('/solutions')) ?>"><?= e($tr('View all', 'Tazama zote')) ?><i data-lucide="arrow-right"></i></a>
    </div>
    <?php if ($shopRouters !== []): ?>
      <div class="grid grid--4" style="margin-top:22px">
        <?php foreach ($shopRouters as $pd): ?>
          <article class="card product-card">
            <div class="product-card__media">
              <img src="<?= e($imgUrl(function_exists('mema_product_image') ? mema_product_image($pd) : (string)($pd['image'] ?? '/assets/img/vodacom-logo.png'))) ?>" alt="<?= e((string)$pd['name']) ?>" loading="lazy" onerror="this.onerror=null;this.src='<?= e(mema_url('/assets/img/vodacom-logo.png')) ?>'">
              <?php if (!empty($pd['badge'])): ?><span class="product-card__badges"><span class="badge <?= e(mema_badge_class((string)$pd['badge'])) ?>"><?= e((string)$pd['badge']) ?></span></span><?php endif; ?>
            </div>
            <div class="product-card__body">
              <?php if (!empty($pd['category_name'])): ?><p class="blog-card__meta"><?= e((string)$pd['category_name']) ?></p><?php endif; ?>
              <h3 class="product-card__name"><a href="<?= e(mema_url('/products/' . (string)$pd['slug'])) ?>"><?= e((string)$pd['name']) ?></a></h3>
              <?php if (!empty($pd['short_desc'])): ?><p class="product-card__meta"><?= e((string)$pd['short_desc']) ?></p><?php endif; ?>
              <p class="product-card__price"><span class="price" style="font-weight:700"><?= e(mema_format_tzs($pd['price'] ?? null, (string)($pd['currency'] ?? 'TSh'))) ?></span><?php if (!empty($pd['old_price'])): ?><span class="price--old" style="text-decoration:line-through"><?= e(mema_format_tzs($pd['old_price'], (string)($pd['currency'] ?? 'TSh'))) ?></span><?php endif; ?></p>
              <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px">
                <a class="btn btn--primary btn--sm" data-track="buy-now" data-slug="<?= e((string)$pd['slug']) ?>" href="<?= e(mema_url('/request-service?package=' . rawurlencode((string)$pd['slug']))) ?>"><?= e($tr('Buy now', 'Nunua')) ?></a>
                <a class="btn btn--outline btn--sm" data-track="add-to-cart" data-slug="<?= e((string)$pd['slug']) ?>" href="<?= e(mema_url('/products/' . (string)$pd['slug'])) ?>"><?= e($tr('Add to cart', 'Weka kikapuni')) ?></a>
              </div>
            </div>
          </article>
        <?php endforeach; ?>
      </div>
    <?php else: ?>
      <p class="muted"><a href="<?= e(mema_url('/solutions')) ?>"><?= e($tr('Browse routers in solutions', 'Tazama ruta')) ?></a></p>
    <?php endif; ?>
  </div>
</section>

<section class="section section--surface section--tight" id="packages" aria-labelledby="mema-shop-packages">
  <div class="container">
    <div style="display:flex;justify-content:space-between;gap:12px;align-items:end;flex-wrap:wrap">
      <div>
        <p class="eyebrow"><?= e($tr('Unlimited plans', 'Vifurushi')) ?></p>
        <h2 class="h-display" id="mema-shop-packages" style="font-size:clamp(1.8rem,3.4vw,2.6rem)"><?= e($tr('Packages', 'Vifurushi')) ?></h2>
        <p class="lead" style="margin-bottom:0"><?= e($tr('Pre-paid monthly unlimited data, 50k–600k.', 'Vifurushi vya mwezi, unlimited.')) ?></p>
      </div>
      <a class="btn btn--outline btn--sm" href="<?= e(mema_url('/solutions')) ?>"><?= e($tr('View all', 'Tazama zote')) ?><i data-lucide="arrow-right"></i></a>
    </div>
    <?php if ($shopPackages !== []): ?>
      <div class="grid grid--4" style="margin-top:22px">
        <?php foreach ($shopPackages as $pk): ?>
          <?php $isPop = strtoupper((string)($pk['badge'] ?? '')) === 'POPULAR'; ?>
          <article class="card product-card"<?= $isPop ? ' style="border:2px solid var(--primary-red)"' : '' ?>>
            <div class="product-card__body">
              <?php if (!empty($pk['badge'])): ?><span class="badge <?= e(mema_badge_class((string)$pk['badge'])) ?>"><?= e((string)$pk['badge']) ?></span><?php endif; ?>
              <h3 class="product-card__name"><a href="<?= e(mema_url('/products/' . (string)$pk['slug'])) ?>"><?= e((string)$pk['name']) ?></a></h3>
              <?php if (!empty($pk['short_desc'])): ?><p class="product-card__meta"><?= e((string)$pk['short_desc']) ?></p><?php endif; ?>
              <p class="product-card__price"><span class="price" style="font-weight:700"><?= e(mema_format_tzs($pk['price'] ?? null, (string)($pk['currency'] ?? 'TSh'))) ?></span></p>
              <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px">
                <a class="btn <?= $isPop ? 'btn--primary' : 'btn--outline' ?> btn--sm" data-track="select-package" data-slug="<?= e((string)$pk['slug']) ?>" href="<?= e(mema_url('/request-service?package=' . rawurlencode((string)$pk['slug']))) ?>"><?= e($tr('Select', 'Chagua')) ?></a>
              </div>
            </div>
          </article>
        <?php endforeach; ?>
      </div>
    <?php else: ?>
      <p class="muted"><a href="<?= e(mema_url('/solutions')) ?>"><?= e($tr('Browse packages in solutions', 'Tazama vifurushi')) ?></a></p>
    <?php endif; ?>
  </div>
</section>

<!-- PROMO banner (image-right CTA-left) -->
<?php if ($promoSection): ?>
<section class="section section--tight" aria-labelledby="mema-promo">
  <div class="container">
    <div class="promo-banner">
      <div style="padding:clamp(24px,3.5vw,44px)">
        <p class="eyebrow"><?= e($tr('Current offers', 'Ofa za sasa')) ?></p>
        <h2 class="h-display" id="mema-promo" style="font-size:clamp(1.7rem,3vw,2.4rem)"><?= e((string)($promoSection['title'] ?? 'Current offers')) ?></h2>
        <?php if (!empty($promoSection['subtitle'])): ?><p class="lead"><?= e((string)$promoSection['subtitle']) ?></p><?php endif; ?>
        <?php if ($promoItems !== []): ?>
          <ul style="padding-left:18px;margin:14px 0">
            <?php foreach ($promoItems as $pr): ?><li><strong><?= e((string)($pr['code'] ?? '')) ?></strong> — <?= e((string)($pr['text'] ?? '')) ?></li><?php endforeach; ?>
          </ul>
        <?php elseif (!empty($promoSection['body'])): ?><p><?= e((string)$promoSection['body']) ?></p><?php endif; ?>
        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:16px">
          <a class="btn btn--secondary" href="<?= e(mema_url('/solutions')) ?>"><?= e($tr('Shop offers', 'Nunua ofa')) ?><i data-lucide="arrow-right"></i></a>
          <a class="btn btn--outline" href="<?= e(mema_url('/contact')) ?>"><?= e($tr('Ask us', 'Tuulize')) ?></a>
        </div>
      </div>
      <div class="promo-banner__media"><img src="<?= e(mema_url('/assets/img/vodacom-logo.png')) ?>" alt="MEMA offers" loading="lazy"></div>
    </div>
  </div>
</section>
<?php endif; ?>

<!-- BLOG 3 cards -->
<section class="section section--tight" aria-labelledby="mema-blog">
  <div class="container">
    <p class="eyebrow"><?= e($tr('Resources', 'Rasilimali')) ?></p>
    <h2 class="h-display" id="mema-blog" style="font-size:clamp(1.8rem,3.4vw,2.6rem)"><?= e($tr('Learn & grow', 'Jifunze & kuza')) ?></h2>
    <?php if ($posts !== []): ?>
      <div class="grid grid--3" style="margin-top:22px">
        <?php foreach ($posts as $post): ?>
          <article class="card product-card">
            <div class="product-card__media"><img src="<?= e($imgUrl((string)($post['image'] ?? '/assets/img/office-2.jpeg'))) ?>" alt="<?= e((string)$post['title']) ?>" loading="lazy" onerror="this.onerror=null;this.src='<?= e(mema_url('/assets/img/vodacom-logo.png')) ?>'"></div>
            <div class="product-card__body">
              <?php if (!empty($post['category_name'])): ?><p class="blog-card__meta"><?= e((string)$post['category_name']) ?></p><?php endif; ?>
              <h3 class="product-card__name"><a href="<?= e(mema_url('/blog/' . (string)$post['slug'])) ?>"><?= e((string)$post['title']) ?></a></h3>
              <?php if (!empty($post['excerpt'])): ?><p class="product-card__meta"><?= e((string)$post['excerpt']) ?></p><?php endif; ?>
              <div class="product-card__cta"><a class="service-card__link" href="<?= e(mema_url('/blog/' . (string)$post['slug'])) ?>"><?= e($tr('Read more', 'Soma zaidi')) ?><i data-lucide="arrow-right"></i></a></div>
            </div>
          </article>
        <?php endforeach; ?>
      </div>
    <?php else: ?>
      <p class="muted"><?= e($tr('Guides are on the way — ', 'Miongozo inakuja — ')) ?><a href="<?= e(mema_url('/blog')) ?>"><?= e($tr('visit resources', 'tembelea rasilimali')) ?></a></p>
    <?php endif; ?>
  </div>
</section>

<!-- CTA red -->
<section class="section section--tight" aria-labelledby="mema-cta">
  <div class="container">
    <div class="cta-red">
      <p class="eyebrow" style="color:#fff;justify-content:center"><?= e($tr('Talk to sales', 'Ongea na mauzo')) ?></p>
      <h2 class="h-display" id="mema-cta" style="color:#fff"><?= e($tr("Let's build what's next", 'Tujenge hatua inayofuata')) ?></h2>
      <p style="color:#ffe1e1;max-width:56ch;margin:0 auto 22px"><?= e($tr('Tell us your location and need — free coverage check and recommendation within 1 business day.', 'Tuambie eneo na hitaji — ukaguzi bure na pendekezo.')) ?></p>
      <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
        <a class="btn btn--light btn--lg" href="<?= e(mema_url('/request-service')) ?>"><?= e($tr("Let's build", 'Tuanze')) ?><i data-lucide="arrow-right"></i></a>
        <a class="btn btn--outline btn--lg" style="border-color:#fff;color:#fff" href="<?= e(mema_url('/contact')) ?>"><?= e($tr('Talk to Us', 'Wasiliana Nasi')) ?></a>
      </div>
    </div>
  </div>
</section>

<script>
(function(){
  var root=document.querySelector('[data-hero-slider]');if(!root)return;
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var panes=Array.prototype.slice.call(root.querySelectorAll('[data-hero-pane]'));
  var dots=Array.prototype.slice.call(root.querySelectorAll('[data-hero-dot]'));
  var bgs=Array.prototype.slice.call(root.querySelectorAll('.hero__bg img'));
  var copy=document.getElementById('mema-hero-copy');var i=0,timer=null;
  function go(n){i=(n+panes.length)%panes.length;
    panes.forEach(function(p,k){p.hidden=k!==i;});
    dots.forEach(function(d,k){d.setAttribute('aria-selected',k===i?'true':'false');});
    bgs.forEach(function(b,k){b.classList.toggle('is-current',k===i);});
    if(copy&&!reduce){copy.style.opacity='0';copy.style.transform='translateY(10px)';
      requestAnimationFrame(function(){requestAnimationFrame(function(){copy.style.transition='opacity .5s ease,transform .5s cubic-bezier(.22,1,.36,1)';copy.style.opacity='1';copy.style.transform='none';});});}
  }
  dots.forEach(function(d,k){d.addEventListener('click',function(){go(k);restart();});});
  function restart(){if(timer)clearInterval(timer);if(reduce||panes.length<2)return;timer=setInterval(function(){go(i+1);},6000);}
  restart();
  if(!reduce){var inner=root.querySelector('.hero__inner');
    root.addEventListener('mousemove',function(ev){var r=root.getBoundingClientRect();var x=(ev.clientX-r.left)/r.width-.5;var y=(ev.clientY-r.top)/r.height-.5;
      bgs.forEach(function(b){b.style.transform='translate('+(x*-14)+'px,'+(y*-10)+'px) scale(1.03)';});});
    root.addEventListener('mouseleave',function(){bgs.forEach(function(b){b.style.transform='';});});
    var onScroll=function(){var r=root.getBoundingClientRect();var p=Math.min(1,Math.max(0,-r.top/r.height));if(inner)inner.style.transform='translateY('+(p*40)+'px)';};
    window.addEventListener('scroll',onScroll,{passive:true});
  }
})();
</script>
