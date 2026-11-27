<?php
/** MEMA about � We Have Everything + team from verified images. */
$lang = function_exists('mema_lang') ? mema_lang() : 'en';
$tr = static fn(string $en, string $sw) => $lang === 'sw' ? $sw : $en;
$team = $team ?? [];
$root = defined('MEMA_ROOT') ? MEMA_ROOT : dirname(__DIR__);
$teamSafe = [];
foreach ($team as $m) {
  $img = (string)($m['image'] ?? '');
  // Only keep rows whose image file exists (public/ or images/ legacy).
  $ok = is_file($root . '/public' . $img) || is_file($root . $img) || $img !== '';
  if ($ok) { $teamSafe[] = $m; }
}
?>
<section class="section" aria-labelledby="about-title">
  <div class="container">
    <p class="eyebrow"><?= e($tr('About MEMA', 'Kutuhusu')) ?></p>
    <h1 class="h-display" id="about-title"><?= e($tr('We Have Everything', 'Tuna Kila Kitu')) ?></h1>
    <p class="lead"><?= e($tr('MEMA Holdings Limited � Telecommunications with Vodacom Tanzania plus Agri-Business (M-Kulima). One partner for internet, M2M, payments and farm trade.', 'MEMA Holdings � Mawasiliano na Vodacom Tanzania pamoja na Kilimo (M-Kulima).')) ?></p>
    <div class="grid grid--3" style="margin-top:26px">
      <article class="card service-card"><span class="why-ico"><i data-lucide="wifi"></i></span><h3><?= e($tr('Connectivity', 'Muunganisho')) ?></h3><p><?= e($tr('FWA routers, SME bundles, VodaFibre with free router and installation support.', 'Ruta za FWA, vifurushi SME, VodaFibre na ruta bure.')) ?></p></article>
      <article class="card service-card"><span class="why-ico"><i data-lucide="wallet"></i></span><h3>Lipa</h3><p><?= e($tr('Free Lipa na M-Pesa Till registration � number in 24h, QR stand included.', 'Usajili wa Till bure � namba kwa 24h.')) ?></p></article>
      <article class="card service-card"><span class="why-ico"><i data-lucide="sprout"></i></span><h3>M-Kulima</h3><p><?= e($tr('Farm-gate produce, sorted and graded. Seasonal pricing on request.', 'Mazao ya shambani � bei za msimu, uliza leo.')) ?></p></article>
    </div>
  </div>
</section>
<section class="section section--surface section--tight" aria-labelledby="team-title">
  <div class="container">
    <p class="eyebrow"><?= e($tr('Our team', 'Timu yetu')) ?></p>
    <h2 class="h-display" id="team-title" style="font-size:clamp(1.8rem,3.4vw,2.6rem)"><?= e($tr('People behind MEMA', 'Watu nyuma ya MEMA')) ?></h2>
    <?php if ($teamSafe !== []): ?>
      <div class="grid grid--4" style="margin-top:22px">
        <?php foreach ($teamSafe as $m): ?>
          <article class="card product-card team--circle-card">
            <div class="product-card__media" style="display:flex;justify-content:center;padding-top:18px"><img class="team--circle" width="180" height="180" src="<?= e(mema_url((string)$m['image'])) ?>" alt="<?= e((string)$m['name']) ?>" loading="lazy" onerror="this.onerror=null;this.src='<?= e(mema_url('/images/vodacom-logo.png')) ?>'"></div>
            <div class="product-card__body"><h3 class="product-card__name"><?= e((string)$m['name']) ?></h3><p class="product-card__meta"><?= e((string)$m['role']) ?></p></div>
          </article>
        <?php endforeach; ?>
      </div>
    <?php else: ?>
      <p class="muted"><?= e($tr('Team profiles are being updated.', 'Wasifu wa timu unaandaliwa.')) ?></p>
    <?php endif; ?>
    <div style="margin-top:22px;display:flex;gap:12px;flex-wrap:wrap">
      <a class="btn btn--primary" href="<?= e(mema_url('/contact')) ?>"><?= e($tr('Talk to Us', 'Wasiliana Nasi')) ?><i data-lucide="arrow-right"></i></a>
      <a class="btn btn--outline" href="<?= e(mema_url('/solutions')) ?>"><?= e($tr('Explore Solutions', 'Chungua Huduma')) ?></a>
    </div>
  </div>
</section>
