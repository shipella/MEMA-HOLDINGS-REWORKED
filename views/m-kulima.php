<?php
/**
 * MEMA Holdings — M-Kulima agri trade (T7).
 * DB-driven: service `m-kulima-trade` + features, products in
 * category `agri` (6 seed rows). Static copy mirrors seeds.sql —
 * farm-gate, sorted/graded, seasonal Contact-us pricing.
 * No invented functionality, pricing or stats. All output via e().
 */

$agriService = null;
$agriFeatures = [];
$agriProducts = [];
$dbDown = false;

try {
    $cfg = $GLOBALS['memaConfig'] ?? [];
    $pdo = function_exists('mema_pdo') ? mema_pdo($cfg) : null;
    if ($pdo instanceof PDO) {
        if (class_exists(\Mema\Models\Service::class)) {
            $svc = new \Mema\Models\Service($pdo);
            $found = $svc->findBySlug('m-kulima-trade');
            if (is_array($found)) {
                $agriService = $found;
                $agriFeatures = is_array($found['features'] ?? null) ? $found['features'] : [];
            }
        }
        if (class_exists(\Mema\Models\Product::class)) {
            $prod = new \Mema\Models\Product($pdo);
            $rows = $prod->list(['category' => 'agri'], 12);
            if (is_array($rows) && $rows !== []) {
                $agriProducts = $rows;
            }
        }
    } else {
        $dbDown = true;
    }
} catch (Throwable $e) {
    error_log('[MEMA][M-Kulima] catalogue read failed: ' . $e->getMessage());
    $dbDown = true;
}

// Static fallback catalogue (mirrors seeds.sql names + imagery).
$fallbackProducts = [
    ['name' => 'M-Kulima Beans 100 kg Bag', 'short_desc' => 'Sorted and graded beans, Dar delivery available. Contact us for today price.', 'image' => '/images/agri-beans.jpg'],
    ['name' => 'M-Kulima Maize / Rice 100 kg Bag', 'short_desc' => 'Farm-gate sourced, moisture tested. Contact us for today price.', 'image' => '/images/agri-grains.jpg'],
    ['name' => 'M-Kulima Pulses 100 kg', 'short_desc' => 'Export grade dengu / choroko. Contact us for today price.', 'image' => '/images/agri-pulses.jpg'],
    ['name' => 'M-Kulima Sunflower / Sesame 100 kg', 'short_desc' => 'High oil content, M-Kulima verified. Contact us for today price.', 'image' => '/images/agri-oilseeds.jpg'],
    ['name' => 'M-Kulima Spices 50 kg', 'short_desc' => 'Pilipili / karafuu, dried and packed. Contact us for today price.', 'image' => '/images/agri-spices.jpg'],
    ['name' => 'M-Kulima 4Cs Coffee / Cashew 60 kg', 'short_desc' => 'Coffee / cashew / cotton / cocoa, co-op direct. Contact us for today price.', 'image' => '/images/agri-4cs.jpg'],
];
$showProducts = $agriProducts !== [] ? $agriProducts : $fallbackProducts;

$contactUrl = mema_url('/contact');
$solutionsUrl = mema_url('/solutions');
$whatsapp = preg_replace('/\D+/', '', (string) ($GLOBALS['memaConfig']['SHOP_WHATSAPP'] ?? '255763444442')) ?: '255763444442';
?>
<style>
  .mkulima-hero { position: relative; overflow: hidden; border-radius: 0 0 var(--radius-xl) var(--radius-xl); background: #14210a; color: #fff; }
  .mkulima-hero__overlay { position: absolute; inset: 0; background: linear-gradient(100deg, rgba(8,12,4,.9) 0%, rgba(8,12,4,.6) 45%, rgba(60,90,10,.35) 80%, rgba(162,197,35,.22) 100%); }
  .mkulima-hero__inner { position: relative; z-index: 2; display: grid; grid-template-columns: 1.02fr .98fr; gap: 40px; align-items: center; padding: clamp(56px, 7vw, 104px) 0; }
  .mkulima-collage { position: relative; min-height: 360px; }
  .mkulima-collage img { position: absolute; object-fit: cover; border-radius: 18px; border: 1px solid rgba(255,255,255,.25); box-shadow: var(--shadow-lg); animation: mk-float 6s ease-in-out infinite; }
  .mkulima-collage img:nth-child(1) { width: 58%; height: 240px; top: 0; left: 0; }
  .mkulima-collage img:nth-child(2) { width: 46%; height: 190px; bottom: 0; right: 0; animation-delay: -2s; }
  .mkulima-collage img:nth-child(3) { width: 34%; height: 150px; bottom: 8%; left: 6%; animation-delay: -4s; }
  .mkulima-leaf { position: absolute; top: -8px; right: 12%; width: 56px; height: 56px; border-radius: 50%; background: #a2c523; color: #14210a; display: inline-flex; align-items: center; justify-content: center; box-shadow: var(--shadow-md); animation: mk-float 4.4s ease-in-out infinite; }
  .mkulima-leaf .lucide { width: 26px; height: 26px; }
  @keyframes mk-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
  @media (max-width: 1020px) { .mkulima-hero__inner { grid-template-columns: 1fr; } .mkulima-collage { min-height: 300px; } }
  @media (prefers-reduced-motion: reduce) { .mkulima-collage img, .mkulima-leaf { animation: none !important; } }
</style>

<section class="mkulima-hero" aria-labelledby="mkulima-title">
  <div class="mkulima-hero__overlay" aria-hidden="true"></div>
  <div class="container mkulima-hero__inner">
    <div>
      <p class="eyebrow" style="color:#d7ec8a">M-Kulima · Agri Trade · Vodacom Business Partner</p>
      <h1 class="h-display" id="mkulima-title" style="color:#fff">Digital Solutions <em style="color:#b8d93a">for Agriculture</em></h1>
      <p class="lead" style="color:#e4e4e4">
        <?php if (is_array($agriService) && !empty($agriService['description'])): ?>
          <?= e((string) $agriService['description']) ?>
        <?php else: ?>
          M-Kulima agri trade: beans, grains, pulses, oilseeds, spices and 4Cs sourced farm-gate, sorted, graded and delivered. Seasonal pricing on request.
        <?php endif; ?>
      </p>
      <p style="display:flex;gap:12px;flex-wrap:wrap;margin:26px 0 18px">
        <a class="btn btn--secondary btn--lg" href="#produce">Explore M-Kulima<i data-lucide="arrow-right"></i></a>
        <a class="btn btn--light btn--lg" href="<?= e($contactUrl) ?>">Contact us</a>
      </p>
      <ul style="list-style:none;margin:0;padding:0;display:flex;gap:10px;flex-wrap:wrap">
        <?php
        $enableBullets = [];
        foreach ($agriFeatures as $f) {
            $t = trim((string) ($f['title'] ?? ''));
            if ($t !== '') { $enableBullets[] = $t; }
        }
        if ($enableBullets === []) { $enableBullets = ['Farm-gate sourced', 'Sorted and graded', 'Co-op direct']; }
        foreach (array_slice($enableBullets, 0, 3) as $b):
        ?>
          <li style="display:inline-flex;align-items:center;gap:7px;font-size:.86rem;color:#f0f0f0;border:1px solid rgba(255,255,255,.25);border-radius:999px;padding:7px 13px;background:rgba(255,255,255,.07)">
            <i data-lucide="sprout" style="width:15px;height:15px;color:#b8d93a"></i><?= e($b) ?>
          </li>
        <?php endforeach; ?>
      </ul>
      <?php if ($dbDown): ?>
        <p style="color:#c9c9c9;font-size:.85rem;margin-top:14px">Live produce list is offline right now — <a href="<?= e($contactUrl) ?>" style="color:#fff">contact us for today price</a>.</p>
      <?php endif; ?>
    </div>
    <div class="mkulima-collage" aria-hidden="true">
      <img src="<?= e(mema_url('/images/agri-beans.jpg')) ?>" alt="" loading="eager" fetchpriority="high" onerror="this.onerror=null;this.src='<?= e(mema_url('/images/agri-grains.jpg')) ?>'">
      <img src="<?= e(mema_url('/images/agri-spices.jpg')) ?>" alt="" loading="lazy" onerror="this.onerror=null;this.src='<?= e(mema_url('/images/agri-pulses.jpg')) ?>'">
      <img src="<?= e(mema_url('/images/agri-4cs.jpg')) ?>" alt="" loading="lazy" onerror="this.onerror=null;this.src='<?= e(mema_url('/images/agri-oilseeds.jpg')) ?>'">
      <span class="mkulima-leaf"><i data-lucide="sprout"></i></span>
    </div>
  </div>
</section>

<section class="section" aria-labelledby="mk-enable">
  <div class="container">
    <p class="eyebrow">Farmer enablement</p>
    <h2 class="h-display" id="mk-enable" style="font-size:var(--text-3xl)">From farm gate to your gate</h2>
    <div class="grid grid--3" style="margin-top:26px">
      <article class="card service-card">
        <span class="service-card__icon"><i data-lucide="tractor"></i></span>
        <h3>Farm-gate sourced</h3>
        <p>Direct from partner farms and co-ops — including coffee, cashew, cotton and cocoa growers.</p>
      </article>
      <article class="card service-card">
        <span class="service-card__icon"><i data-lucide="badge-check"></i></span>
        <h3>Sorted and graded</h3>
        <p>Quality checked before dispatch: graded, weighed and M-Kulima verified.</p>
      </article>
      <article class="card service-card">
        <span class="service-card__icon"><i data-lucide="truck"></i></span>
        <h3>Delivered to Dar</h3>
        <p>Dar delivery available on bulk bags. Seasonal farm-gate prices — contact us for today price.</p>
        <a class="service-card__link" href="<?= e($contactUrl) ?>">Contact us<i data-lucide="arrow-right"></i></a>
      </article>
    </div>
  </div>
</section>

<section class="section section--surface" id="produce" aria-labelledby="mk-produce">
  <div class="container">
    <p class="eyebrow">This season · M-Kulima verified</p>
    <h2 class="h-display" id="mk-produce" style="font-size:var(--text-3xl)">Produce, by the bag</h2>
    <p class="lead">Agri produce is seasonal farm-gate, so prices change. Contact us for today price and delivery to Dar es Salaam.</p>
    <div class="grid grid--3" style="margin-top:26px">
      <?php foreach ($showProducts as $p): ?>
        <?php
        $pName = (string) ($p['name'] ?? 'M-Kulima produce');
        $pDesc = (string) ($p['short_desc'] ?? ($p['description'] ?? 'M-Kulima verified. Contact us for today price.'));
        $pImg = (string) ($p['image'] ?? '/images/agri-grains.jpg');
        $pPrice = $p['price'] ?? null;
        ?>
        <article class="card product-card">
          <div class="product-card__media">
            <img src="<?= e(mema_url($pImg)) ?>" alt="<?= e($pName) ?>" loading="lazy" onerror="this.onerror=null;this.src='<?= e(mema_url('/images/agri-grains.jpg')) ?>'">
          </div>
          <div class="product-card__body">
            <h3 class="product-card__name"><?= e($pName) ?></h3>
            <p class="product-card__meta"><?= e($pDesc) ?></p>
            <div class="product-card__price">
              <?php if ($pPrice !== null && (float) $pPrice !== 0.0): ?>
                <span class="price">TSh <?= e(number_format((float) $pPrice, 0, '.', ',')) ?></span>
              <?php else: ?>
                <span class="price">Contact us</span><span class="product-card__meta">for today price</span>
              <?php endif; ?>
            </div>
            <div class="product-card__cta">
              <a class="service-card__link" href="<?= e($contactUrl) ?>">Contact us<i data-lucide="arrow-right"></i></a>
              <a class="arrow" href="https://wa.me/<?= e($whatsapp) ?>?text=<?= e(rawurlencode('Hello MEMA! Today price for ' . $pName . '?')) ?>" rel="noopener" target="_blank" aria-label="Ask on WhatsApp about <?= e($pName) ?>"><i data-lucide="message-circle"></i></a>
            </div>
          </div>
        </article>
      <?php endforeach; ?>
    </div>
    <p style="display:flex;gap:12px;flex-wrap:wrap;margin-top:26px">
      <a class="btn btn--primary" href="<?= e($contactUrl) ?>">Contact us for today price<i data-lucide="arrow-right"></i></a>
      <a class="btn btn--outline" href="<?= e($solutionsUrl) ?>">All solutions</a>
    </p>
  </div>
</section>
