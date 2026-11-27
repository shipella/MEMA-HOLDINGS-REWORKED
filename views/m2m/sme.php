<?php
/**
 * MEMA Holdings — /m2m/sme — SME Broadband bundles.
 * DB-driven: category `sme`. Unlimited bundles for growing businesses.
 */

$pdo = function_exists('mema_database_connect') ? mema_database_connect() : null;

$fmtPrice = static function ($price, string $currency = 'TSh'): string {
    if ($price === null || $price === '') return 'Contact us';
    $n = (float) $price;
    if ($n <= 0) return 'TSh 0';
    return $currency . ' ' . number_format($n, 0, '.', ',');
};

$bundles = [];
if ($pdo instanceof PDO) {
    try {
        $st = $pdo->prepare(
            'SELECT p.*, c.slug AS cat_slug, c.name AS cat_name FROM products p
             LEFT JOIN categories c ON c.id = p.category_id
             WHERE c.slug = :c AND p.status = :s ORDER BY p.price ASC, p.sort_order ASC'
        );
        $st->execute(['c' => 'sme', 's' => 'active']);
        $bundles = $st->fetchAll() ?: [];
    } catch (Throwable $e) { $bundles = []; }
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
  <span aria-current="page">SME Broadband</span>
</nav>

<section class="section section--tight">
  <div class="container">
    <p class="eyebrow">SME Broadband &middot; 20–100 Mbps unlimited</p>
    <h1 class="h-display">Internet that grows <em>with the team</em>.</h1>
    <p class="lead">Unlimited SME bundles for shops, offices and branches — predictable monthly pricing, one bill, business support. Start small, step up when the queue at the till gets longer.</p>
    <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:20px">
      <a class="btn btn--secondary" href="<?= e(mema_url('/request-service?service=sme')) ?>"><i data-lucide="rocket"></i>Request SME bundle</a>
      <a class="btn btn--outline" href="<?= e(mema_url('/contact')) ?>">Get advised</a>
    </div>
  </div>
</section>

<section class="section--surface" style="padding:clamp(28px,4vw,52px) 0">
  <div class="container">
    <h2 style="margin:0 0 6px">SME bundles</h2>
    <p class="muted" style="margin:0 0 20px">Live catalogue. Every bundle is unlimited; <strong>Contact us</strong> appears only where the catalogue has no verified price.</p>
    <?php if (empty($bundles)): ?>
      <div class="card" style="padding:22px;border:1px solid var(--border);border-radius:14px;background:#fff"><p style="margin:0 0 10px"><strong>Bundle list is updating.</strong></p><a class="btn btn--secondary" href="<?= e(mema_url('/contact')) ?>">Contact us for bundles</a></div>
    <?php else: ?>
      <div class="grid grid--4">
        <?php foreach ($bundles as $p): ?>
          <?php $img = (string) ($p['image'] ?? '/images/SME BUNDLES.png'); $price = $p['price'] ?? null; $hasPrice = $price !== null && $price !== '' && (float) $price > 0; ?>
          <article class="card product-card">
            <div class="product-card__media">
              <img src="<?= e(mema_url($img)) ?>" alt="<?= e((string) ($p['name'] ?? 'SME bundle')) ?>" loading="lazy" onerror="this.onerror=null;this.src='<?= e(mema_url('/images/LOGO.png')) ?>'">
              <?php if (!empty($p['badge'])): ?><div class="product-card__badges"><span class="<?= e($badgeClass((string) $p['badge'])) ?>"><?= e((string) $p['badge']) ?></span></div><?php endif; ?>
            </div>
            <div class="product-card__body">
              <span class="badge badge--business">Business solution</span>
              <h3 class="product-card__name"><a href="<?= e(mema_url('/m2m/' . (string) ($p['slug'] ?? ''))) ?>"><?= e((string) ($p['name'] ?? '')) ?></a></h3>
              <?php if (!empty($p['short_desc'])): ?><p class="product-card__meta"><?= e((string) $p['short_desc']) ?></p><?php endif; ?>
              <div class="product-card__price"><?php if ($hasPrice): ?><span class="price"><?= e($fmtPrice($price, (string) ($p['currency'] ?? 'TSh'))) ?></span><?php else: ?><span class="price">Contact us</span><?php endif; ?></div>
              <div class="product-card__cta" style="display:flex;gap:8px;align-items:center">
                <a href="<?= e(mema_url('/m2m/' . (string) ($p['slug'] ?? ''))) ?>" style="display:inline-flex;align-items:center;gap:8px">View detail<span class="arrow"><i data-lucide="arrow-right"></i></span></a>
              </div>
              <a class="btn btn--outline btn--sm" style="margin-top:10px" href="<?= e(mema_url('/request-service?service=sme&package=' . rawurlencode((string) ($p['slug'] ?? '')))) ?>">Choose this bundle</a>
            </div>
          </article>
        <?php endforeach; ?>
      </div>
    <?php endif; ?>
  </div>
</section>

<section class="section section--tight">
  <div class="container grid grid--2">
    <div>
      <h2 style="margin:0 0 8px">Why SMEs pick MEMA</h2>
      <ul style="line-height:1.9;padding-left:20px;margin:0">
        <li>One partner for router, plan and support — no chasing two helpdesks</li>
        <li>Free SIM + activation; free Dar delivery on hardware</li>
        <li>Step-up path: 20 &rarr; 30 &rarr; 100 Mbps as headcount grows</li>
        <li>M-Pesa billing with a proper receipt for your books</li>
      </ul>
    </div>
    <div class="card" style="padding:24px;border-radius:16px;background:#FFFFFF;color:#111111;border:1px solid #F3B8B8;box-shadow:var(--shadow-md)">
      <h3 style="margin:0 0 8px;color:#111111">Need more than 100 Mbps or multiple branches?</h3>
      <p style="color:#777777;margin:0 0 16px">That is a custom quote — site survey, fibre check and a single SLA. Tell us the locations.</p>
      <a class="btn btn--primary" href="<?= e(mema_url('/request-service?service=sme')) ?>">Request a custom quote</a>
    </div>
  </div>
</section>
