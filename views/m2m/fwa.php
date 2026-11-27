<?php
/**
 * MEMA Holdings — /m2m/fwa — Fixed Wireless Access (routers + packages).
 * DB-driven: category `fwa`. Routers (sort < 200) + monthly plans (sort >= 300).
 * CTAs: Check Availability + Request Internet. Price NULL => Contact us.
 */

$pdo = function_exists('mema_database_connect') ? mema_database_connect() : null;

$fmtPrice = static function ($price, string $currency = 'TSh'): string {
    if ($price === null || $price === '') return 'Contact us';
    $n = (float) $price;
    if ($n <= 0) return 'TSh 0';
    return $currency . ' ' . number_format($n, 0, '.', ',');
};

$rows = [];
if ($pdo instanceof PDO) {
    try {
        $st = $pdo->prepare(
            'SELECT p.*, c.slug AS cat_slug, c.name AS cat_name FROM products p
             LEFT JOIN categories c ON c.id = p.category_id
             WHERE c.slug = :c AND p.status = :s ORDER BY p.sort_order ASC'
        );
        $st->execute(['c' => 'fwa', 's' => 'active']);
        $rows = $st->fetchAll() ?: [];
    } catch (Throwable $e) { $rows = []; }
}

$routers = array_values(array_filter($rows, static fn($r) => (int) ($r['sort_order'] ?? 0) < 200));
$plans = array_values(array_filter($rows, static fn($r) => (int) ($r['sort_order'] ?? 0) >= 200));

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

$card = static function (array $p) use ($fmtPrice, $badgeClass): void {
    $img = (string) ($p['image'] ?? '/images/LOGO.png');
    $price = $p['price'] ?? null;
    $old = $p['old_price'] ?? null;
    $hasPrice = $price !== null && $price !== '' && (float) $price > 0;
    ?>
    <article class="card product-card">
      <div class="product-card__media">
        <img src="<?= e(mema_url($img)) ?>" alt="<?= e((string) ($p['name'] ?? 'FWA product')) ?>" loading="lazy" onerror="this.onerror=null;this.src='<?= e(mema_url('/images/LOGO.png')) ?>'">
        <?php if (!empty($p['badge'])): ?><div class="product-card__badges"><span class="<?= e($badgeClass((string) $p['badge'])) ?>"><?= e((string) $p['badge']) ?></span></div><?php endif; ?>
      </div>
      <div class="product-card__body">
        <span class="badge badge--business">Business solution</span>
        <h3 class="product-card__name"><a href="<?= e(mema_url('/m2m/' . (string) ($p['slug'] ?? ''))) ?>"><?= e((string) ($p['name'] ?? '')) ?></a></h3>
        <?php if (!empty($p['short_desc'])): ?><p class="product-card__meta"><?= e((string) $p['short_desc']) ?></p><?php endif; ?>
        <div class="product-card__price">
          <?php if ($hasPrice): ?>
            <span class="price"><?= e($fmtPrice($price, (string) ($p['currency'] ?? 'TSh'))) ?></span>
            <?php if ($old !== null && (float) $old > (float) $price): ?><span class="price--old"><?= e($fmtPrice($old, (string) ($p['currency'] ?? 'TSh'))) ?></span><?php endif; ?>
          <?php else: ?>
            <span class="price">Contact us</span>
          <?php endif; ?>
        </div>
        <a class="product-card__cta" href="<?= e(mema_url('/m2m/' . (string) ($p['slug'] ?? ''))) ?>">View detail<span class="arrow"><i data-lucide="arrow-right"></i></span></a>
      </div>
    </article>
    <?php
};
?>
<nav class="container" aria-label="Breadcrumb" style="padding-top:18px;font-size:.85rem;color:var(--muted)">
  <a href="<?= e(mema_url('/')) ?>">Home</a> &rsaquo;
  <a href="<?= e(mema_url('/m2m')) ?>">M2M &amp; Internet</a> &rsaquo;
  <span aria-current="page">FWA</span>
</nav>

<section class="section section--tight">
  <div class="container">
    <p class="eyebrow">Fixed Wireless Access &middot; 4G / 5G</p>
    <h1 class="h-display">FWA routers + unlimited plans, <em>plug and play</em>.</h1>
    <p class="lead">Vodacom 4G/5G routers with free SIM + activation and free delivery in Dar es Salaam. Pick hardware once, then choose a monthly plan below. Not sure about signal? Check availability first — it is free.</p>
    <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:20px">
      <a class="btn btn--secondary" href="#fwa-availability"><i data-lucide="map-pin"></i>Check availability</a>
      <a class="btn btn--primary" href="<?= e(mema_url('/request-service')) ?>"><i data-lucide="wifi"></i>Request Internet</a>
      <a class="btn btn--ghost" href="https://wa.me/255763444442" target="_blank" rel="noopener"><i data-lucide="message-circle"></i>WhatsApp us</a>
    </div>
  </div>
</section>

<section id="fwa-availability" class="section--surface" style="padding:clamp(28px,4vw,52px) 0">
  <div class="container grid grid--2" style="align-items:stretch">
    <div class="card" style="padding:24px;border:1px solid var(--border);border-radius:16px;background:#fff">
      <h2 style="margin:0 0 8px">Check availability</h2>
      <p class="muted" style="margin:0 0 16px">Tell us where the router will live. We confirm 4G/5G coverage and recommend a router + plan — no payment now.</p>
      <form action="<?= e(mema_url('/request-service')) ?>" method="get" style="display:grid;gap:12px">
        <div>
          <label for="fwa-location" style="font-weight:700;font-size:.9rem">Premises location</label>
          <input id="fwa-location" name="location" type="text" required placeholder="e.g. Mikocheni, Dar es Salaam" autocomplete="street-address" style="width:100%;padding:12px 14px;border:1px solid var(--border-strong);border-radius:10px;margin-top:6px">
        </div>
        <div>
          <label for="fwa-use" style="font-weight:700;font-size:.9rem">How will you use it?</label>
          <select id="fwa-use" name="package" style="width:100%;padding:12px 14px;border:1px solid var(--border-strong);border-radius:10px;margin-top:6px">
            <option value="">Home (browsing + streaming)</option>
            <option value="office">Small office (5–20 staff)</option>
            <option value="shop">Shop / branch (POS + CCTV)</option>
          </select>
        </div>
        <input type="hidden" name="service" value="fwa">
        <button class="btn btn--secondary" type="submit"><i data-lucide="search-check"></i>Check my area</button>
      </form>
    </div>
    <div class="card" style="padding:24px;border-radius:16px;background:#FFFFFF;color:#111111;border:1px solid #F3B8B8;box-shadow:var(--shadow-md)">
      <p class="eyebrow" style="color:var(--primary-dark-2)">What you get</p>
      <ul style="margin:0;padding-left:20px;line-height:1.9;color:#2B2B2B">
        <li>Free SIM + activation with every router</li>
        <li>Free delivery in Dar es Salaam</li>
        <li>Installation support on premium &amp; flagship kits</li>
        <li>Unlimited monthly plans from catalogue — pay via M-Pesa</li>
      </ul>
      <p style="margin:16px 0 0;color:#777777;font-size:.9rem">Uncertain which router fits? <a href="<?= e(mema_url('/contact')) ?>" style="color:#E60000;font-weight:700">Contact us</a> — we advise before you pay.</p>
    </div>
  </div>
</section>

<section class="section section--tight">
  <div class="container">
    <h2 style="margin:0 0 6px">Routers</h2>
    <p class="muted" style="margin:0 0 20px">One-time hardware. Prices from catalogue; <strong>Contact us</strong> where the catalogue has no verified price.</p>
    <?php if (empty($routers)): ?>
      <div class="card" style="padding:22px;border:1px solid var(--border);border-radius:14px"><p style="margin:0 0 10px"><strong>Router catalogue is updating.</strong></p><a class="btn btn--secondary" href="<?= e(mema_url('/contact')) ?>">Contact us for today&apos;s stock</a></div>
    <?php else: ?>
      <div class="grid grid--4"><?php foreach ($routers as $p) { $card($p); } ?></div>
    <?php endif; ?>
  </div>
</section>

<section class="section--surface" style="padding:clamp(28px,4vw,52px) 0">
  <div class="container">
    <h2 style="margin:0 0 6px">Monthly FWA packages</h2>
    <p class="muted" style="margin:0 0 20px">Pre-paid monthly, unlimited unless the plan states a volume bonus. Pair any plan with any router above.</p>
    <?php if (empty($plans)): ?>
      <div class="card" style="padding:22px;border:1px solid var(--border);border-radius:14px;background:#fff"><p style="margin:0 0 10px"><strong>Plan list is updating.</strong></p><a class="btn btn--secondary" href="<?= e(mema_url('/contact')) ?>">Contact us for plans</a></div>
    <?php else: ?>
      <div class="grid grid--4"><?php foreach ($plans as $p) { $card($p); } ?></div>
    <?php endif; ?>
    <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:22px">
      <a class="btn btn--primary" href="<?= e(mema_url('/request-service')) ?>">Request Internet<i data-lucide="arrow-right"></i></a>
      <a class="btn btn--outline" href="<?= e(mema_url('/m2m/vodafibre')) ?>">Compare with VodaFibre</a>
    </div>
  </div>
</section>
