<?php
/**
 * MEMA Holdings — /m2m/iot — IoT & Machine-to-Machine connectivity.
 * DB-driven: category `m2m` (managed SIMs, master airtime, bulk SMS)
 * + service `m2m-platform` features. Price NULL => Contact us.
 */

$pdo = function_exists('mema_database_connect') ? mema_database_connect() : null;

$fmtPrice = static function ($price, string $currency = 'TSh'): string {
    if ($price === null || $price === '') return 'Contact us';
    $n = (float) $price;
    if ($n <= 0) return 'TSh 0';
    return $currency . ' ' . number_format($n, 0, '.', ',');
};

$packs = [];
$features = [];
$service = null;
if ($pdo instanceof PDO) {
    try {
        $st = $pdo->prepare(
            'SELECT p.*, c.slug AS cat_slug FROM products p
             LEFT JOIN categories c ON c.id = p.category_id
             WHERE c.slug = :c AND p.status = :s ORDER BY p.sort_order ASC'
        );
        $st->execute(['c' => 'm2m', 's' => 'active']);
        $packs = $st->fetchAll() ?: [];
    } catch (Throwable $e) { $packs = []; }
    try {
        $st = $pdo->prepare('SELECT * FROM services WHERE slug = :s LIMIT 1');
        $st->execute(['s' => 'm2m-platform']);
        $service = $st->fetch() ?: null;
        if (is_array($service) && isset($service['id'])) {
            $f = $pdo->prepare('SELECT title, description FROM service_features WHERE service_id = :id ORDER BY sort_order ASC');
            $f->execute(['id' => $service['id']]);
            $features = $f->fetchAll() ?: [];
        }
    } catch (Throwable $e) { $features = []; }
}

$badgeClass = static function (?string $b): string {
    return match (strtoupper((string) $b)) {
        'NEW' => 'badge badge--new',
        'POPULAR' => 'badge badge--popular',
        'FEATURED' => 'badge badge--featured',
        'BUSINESS' => 'badge badge--business',
        'PROMOTION' => 'badge badge--promotion',
        default => 'badge badge--business',
    };
};
?>
<nav class="container" aria-label="Breadcrumb" style="padding-top:18px;font-size:.85rem;color:var(--muted)">
  <a href="<?= e(mema_url('/')) ?>">Home</a> &rsaquo;
  <a href="<?= e(mema_url('/m2m')) ?>">M2M &amp; Internet</a> &rsaquo;
  <span aria-current="page">IoT &amp; M2M</span>
</nav>

<section class="section section--tight">
  <div class="container">
    <p class="eyebrow">Machine-to-Machine &middot; IoT connectivity</p>
    <h1 class="h-display">Connect the <em>machines</em>, not just the office.</h1>
    <p class="lead"><?= e(is_array($service) && !empty($service['description']) ? (string) $service['description'] : 'Managed Machine-to-Machine SIMs with remote management, master airtime distribution and bulk SMS for corporates and resellers — trackers, routers, meters and fleets on one platform.') ?></p>
    <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:20px">
      <a class="btn btn--secondary" href="<?= e(mema_url('/request-service?service=m2m')) ?>"><i data-lucide="cpu"></i>Connect my devices</a>
      <a class="btn btn--outline" href="<?= e(mema_url('/contact')) ?>">Talk to an IoT specialist</a>
    </div>
  </div>
</section>

<section class="section--surface" style="padding:clamp(28px,4vw,52px) 0">
  <div class="container">
    <h2 style="margin:0 0 6px">How it works</h2>
    <div class="grid grid--3" style="margin-top:16px">
      <div class="card" style="padding:20px;border:1px solid var(--border);border-radius:14px;background:#fff"><i data-lucide="sim-card"></i><h3 style="margin:10px 0 6px">1. Managed SIMs</h3><p class="muted" style="margin:0">IoT SIMs that work in 4G routers &amp; trackers, onboarded to a portal you control.</p></div>
      <div class="card" style="padding:20px;border:1px solid var(--border);border-radius:14px;background:#fff"><i data-lucide="settings-2"></i><h3 style="margin:10px 0 6px">2. Remote management</h3><p class="muted" style="margin:0">Activate, suspend and monitor lines without touching the device.</p></div>
      <div class="card" style="padding:20px;border:1px solid var(--border);border-radius:14px;background:#fff"><i data-lucide="message-square-text"></i><h3 style="margin:10px 0 6px">3. Airtime &amp; SMS at scale</h3><p class="muted" style="margin:0">Master airtime + bulk SMS packs (90 days validity) for fleets and campaigns.</p></div>
    </div>
    <?php if (!empty($features)): ?>
      <ul style="margin:18px 0 0;padding:0;list-style:none;display:grid;gap:10px">
        <?php foreach ($features as $f): ?>
          <li style="display:flex;gap:10px;align-items:flex-start"><i data-lucide="check-circle-2" style="color:var(--success);flex:none;margin-top:2px"></i><span><strong><?= e((string) ($f['title'] ?? '')) ?></strong><?php if (!empty($f['description'])): ?> — <span class="muted"><?= e((string) $f['description']) ?></span><?php endif; ?></span></li>
        <?php endforeach; ?>
      </ul>
    <?php endif; ?>
  </div>
</section>

<section class="section section--tight">
  <div class="container">
    <h2 style="margin:0 0 6px">IoT packs &amp; SIMs</h2>
    <p class="muted" style="margin:0 0 20px">Live catalogue. Volumes and validity are fixed in the catalogue — anything unverified shows <strong>Contact us</strong>.</p>
    <?php if (empty($packs)): ?>
      <div class="card" style="padding:22px;border:1px solid var(--border);border-radius:14px"><p style="margin:0 0 10px"><strong>IoT catalogue is updating.</strong></p><a class="btn btn--secondary" href="<?= e(mema_url('/contact')) ?>">Contact us for IoT pricing</a></div>
    <?php else: ?>
      <div class="grid grid--3">
        <?php foreach ($packs as $p): ?>
          <?php $img = (string) ($p['image'] ?? '/images/stock 4G.webp'); $price = $p['price'] ?? null; $hasPrice = $price !== null && $price !== '' && (float) $price > 0; ?>
          <article class="card product-card">
            <div class="product-card__media">
              <img src="<?= e(mema_url($img)) ?>" alt="<?= e((string) ($p['name'] ?? 'M2M pack')) ?>" loading="lazy" onerror="this.onerror=null;this.src='<?= e(mema_url('/images/LOGO.png')) ?>'">
              <?php if (!empty($p['badge'])): ?><div class="product-card__badges"><span class="<?= e($badgeClass((string) $p['badge'])) ?>"><?= e((string) $p['badge']) ?></span></div><?php endif; ?>
            </div>
            <div class="product-card__body">
              <span class="badge badge--business">Business solution</span>
              <h3 class="product-card__name"><a href="<?= e(mema_url('/m2m/' . (string) ($p['slug'] ?? ''))) ?>"><?= e((string) ($p['name'] ?? '')) ?></a></h3>
              <?php if (!empty($p['short_desc'])): ?><p class="product-card__meta"><?= e((string) $p['short_desc']) ?></p><?php endif; ?>
              <div class="product-card__price"><?php if ($hasPrice): ?><span class="price"><?= e($fmtPrice($price, (string) ($p['currency'] ?? 'TSh'))) ?></span><?php else: ?><span class="price">Contact us</span><?php endif; ?></div>
              <a class="product-card__cta" href="<?= e(mema_url('/m2m/' . (string) ($p['slug'] ?? ''))) ?>">View detail<span class="arrow"><i data-lucide="arrow-right"></i></span></a>
            </div>
          </article>
        <?php endforeach; ?>
      </div>
    <?php endif; ?>
    <div class="card" style="margin-top:22px;padding:22px;border-radius:16px;background:#FFFFFF;color:#111111;border:1px solid #F3B8B8;box-shadow:var(--shadow-md);display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between">
      <div><h3 style="margin:0 0 6px;color:#111111">Deploying 10+ devices?</h3><p style="margin:0;color:#777777">Volume SIM provisioning + portal training is a custom quote.</p></div>
      <a class="btn btn--primary" href="<?= e(mema_url('/request-service?service=m2m')) ?>">Request fleet quote<i data-lucide="arrow-right"></i></a>
    </div>
  </div>
</section>
