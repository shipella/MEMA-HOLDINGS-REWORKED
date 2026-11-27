<?php
/**
 * MEMA Holdings — /m2m/vodafibre — VodaFibre tiers (ISP-inspired).
 * DB-driven: category `fibre` ordered by price ASC (speed ladder).
 * Coverage checker + per-tier availability CTA + honest T&Cs.
 */

$pdo = function_exists('mema_database_connect') ? mema_database_connect() : null;

$fmtPrice = static function ($price, string $currency = 'TSh'): string {
    if ($price === null || $price === '') return 'Contact us';
    $n = (float) $price;
    if ($n <= 0) return 'TSh 0';
    return $currency . ' ' . number_format($n, 0, '.', ',');
};

$tiers = [];
if ($pdo instanceof PDO) {
    try {
        $st = $pdo->prepare(
            'SELECT p.*, c.slug AS cat_slug, c.name AS cat_name FROM products p
             LEFT JOIN categories c ON c.id = p.category_id
             WHERE c.slug = :c AND p.status = :s ORDER BY p.price ASC, p.sort_order ASC'
        );
        $st->execute(['c' => 'fibre', 's' => 'active']);
        $tiers = $st->fetchAll() ?: [];
    } catch (Throwable $e) { $tiers = []; }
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

/** Extract "NN Mbps" from name/desc for the speed column (DB text, regex only). */
$speedOf = static function (array $t): string {
    $hay = (string) ($t['name'] ?? '') . ' ' . (string) ($t['description'] ?? '') . ' ' . (string) ($t['short_desc'] ?? '');
    if (preg_match('/(\d{2,4})\s*mbps/i', $hay, $m)) return $m[1] . ' Mbps';
    return '—';
};
?>
<nav class="container" aria-label="Breadcrumb" style="padding-top:18px;font-size:.85rem;color:var(--muted)">
  <a href="<?= e(mema_url('/')) ?>">Home</a> &rsaquo;
  <a href="<?= e(mema_url('/m2m')) ?>">M2M &amp; Internet</a> &rsaquo;
  <span aria-current="page">VodaFibre</span>
</nav>

<section class="section section--tight">
  <div class="container">
    <p class="eyebrow">VodaFibre &middot; Home &amp; office fibre</p>
    <h1 class="h-display">Fibre that includes the <em>router + installation</em>.</h1>
    <p class="lead">VF30 to VF200 — unlimited fibre with a free router on every tier. Fibre needs fibre at your premises, so check coverage first. If your street is not lit yet, FWA is the honest fallback.</p>
    <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:20px">
      <a class="btn btn--secondary" href="#fibre-check"><i data-lucide="map-pin"></i>Check fibre coverage</a>
      <a class="btn btn--outline" href="<?= e(mema_url('/m2m/fwa')) ?>">Compare FWA instead</a>
    </div>
  </div>
</section>

<section id="fibre-check" class="section--surface" style="padding:clamp(28px,4vw,52px) 0">
  <div class="container">
    <div class="card" style="padding:24px;border:1px solid var(--border);border-radius:16px;background:#fff">
      <h2 style="margin:0 0 8px">Coverage checker</h2>
      <p class="muted" style="margin:0 0 16px">Coverage is confirmed by our team — this form just queues your check. No payment, no commitment.</p>
      <form action="<?= e(mema_url('/request-service')) ?>" method="get" style="display:grid;gap:12px;grid-template-columns:1fr 1fr auto;align-items:end">
        <div>
          <label for="vf-area" style="font-weight:700;font-size:.9rem">Street / area</label>
          <input id="vf-area" name="location" type="text" required placeholder="e.g. Masaki, Dar es Salaam" style="width:100%;padding:12px 14px;border:1px solid var(--border-strong);border-radius:10px;margin-top:6px">
        </div>
        <div>
          <label for="vf-tier" style="font-weight:700;font-size:.9rem">Tier you want</label>
          <select id="vf-tier" name="package" style="width:100%;padding:12px 14px;border:1px solid var(--border-strong);border-radius:10px;margin-top:6px">
            <option value="">Advise me (recommended)</option>
            <?php foreach ($tiers as $t): ?>
              <option value="<?= e((string) ($t['slug'] ?? '')) ?>"><?= e((string) ($t['name'] ?? '')) ?></option>
            <?php endforeach; ?>
          </select>
        </div>
        <input type="hidden" name="service" value="vodafibre">
        <button class="btn btn--secondary" type="submit"><i data-lucide="search-check"></i>Check</button>
      </form>
    </div>
  </div>
</section>

<section class="section section--tight">
  <div class="container">
    <h2 style="margin:0 0 6px">Fibre tiers — speed, price, features</h2>
    <p class="muted" style="margin:0 0 20px">Live catalogue sorted by price. <strong>Contact us</strong> means the catalogue has no verified price — we confirm before you pay.</p>
    <?php if (empty($tiers)): ?>
      <div class="card" style="padding:22px;border:1px solid var(--border);border-radius:14px"><p style="margin:0 0 10px"><strong>Tier list is updating.</strong></p><a class="btn btn--secondary" href="<?= e(mema_url('/contact')) ?>">Contact us for tiers</a></div>
    <?php else: ?>
      <div style="overflow-x:auto;border:1px solid var(--border);border-radius:16px">
        <table style="width:100%;border-collapse:collapse;min-width:720px;background:#fff">
          <thead>
            <tr style="text-align:left;background:var(--surface)">
              <th style="padding:14px 16px">Tier</th>
              <th style="padding:14px 16px">Speed</th>
              <th style="padding:14px 16px">Price / 30 days</th>
              <th style="padding:14px 16px">Includes</th>
              <th style="padding:14px 16px"><span class="sr-only">Action</span></th>
            </tr>
          </thead>
          <tbody>
            <?php foreach ($tiers as $t): ?>
              <?php
                $price = $t['price'] ?? null;
                $hasPrice = $price !== null && $price !== '' && (float) $price > 0;
              ?>
              <tr style="border-top:1px solid var(--border)">
                <td style="padding:14px 16px">
                  <strong><a href="<?= e(mema_url('/m2m/' . (string) ($t['slug'] ?? ''))) ?>"><?= e((string) ($t['name'] ?? '')) ?></a></strong>
                  <?php if (!empty($t['badge'])): ?><br><span class="<?= e($badgeClass((string) $t['badge'])) ?>" style="margin-top:6px;display:inline-block"><?= e((string) $t['badge']) ?></span><?php endif; ?>
                  <?php if (!empty($t['short_desc'])): ?><br><span class="muted" style="font-size:.85rem"><?= e((string) $t['short_desc']) ?></span><?php endif; ?>
                </td>
                <td style="padding:14px 16px;white-space:nowrap"><strong><?= e($speedOf($t)) ?></strong></td>
                <td style="padding:14px 16px;white-space:nowrap">
                  <?php if ($hasPrice): ?><span class="price"><?= e($fmtPrice($price, (string) ($t['currency'] ?? 'TSh'))) ?></span>
                  <?php else: ?><span class="price">Contact us</span><?php endif; ?>
                </td>
                <td style="padding:14px 16px;font-size:.9rem;color:var(--text-2)">Unlimited &middot; Free router &middot; Installation</td>
                <td style="padding:14px 16px;white-space:nowrap">
                  <a class="btn btn--outline btn--sm" href="<?= e(mema_url('/request-service?service=vodafibre&package=' . rawurlencode((string) ($t['slug'] ?? '')))) ?>">Check availability</a>
                </td>
              </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
      </div>
      <div class="grid grid--4" style="margin-top:22px">
        <?php foreach ($tiers as $p): ?>
          <?php $img = (string) ($p['image'] ?? '/images/vodacom-logo.png'); $price = $p['price'] ?? null; $hasPrice = $price !== null && $price !== '' && (float) $price > 0; ?>
          <article class="card product-card">
            <div class="product-card__media"><img src="<?= e(mema_url($img)) ?>" alt="<?= e((string) ($p['name'] ?? 'VodaFibre tier')) ?>" loading="lazy" onerror="this.onerror=null;this.src='<?= e(mema_url('/images/LOGO.png')) ?>'"></div>
            <div class="product-card__body">
              <span class="badge badge--business">Business solution</span>
              <h3 class="product-card__name"><a href="<?= e(mema_url('/m2m/' . (string) ($p['slug'] ?? ''))) ?>"><?= e((string) ($p['name'] ?? '')) ?></a></h3>
              <div class="product-card__price"><?php if ($hasPrice): ?><span class="price"><?= e($fmtPrice($price, (string) ($p['currency'] ?? 'TSh'))) ?></span><?php else: ?><span class="price">Contact us</span><?php endif; ?></div>
              <a class="product-card__cta" href="<?= e(mema_url('/m2m/' . (string) ($p['slug'] ?? ''))) ?>">View detail<span class="arrow"><i data-lucide="arrow-right"></i></span></a>
            </div>
          </article>
        <?php endforeach; ?>
      </div>
    <?php endif; ?>
  </div>
</section>

<section class="section--surface" style="padding:clamp(28px,4vw,52px) 0">
  <div class="container grid grid--2">
    <div>
      <h2 style="margin:0 0 8px">Fair terms, in plain words</h2>
      <ul class="muted" style="line-height:1.9;padding-left:20px;margin:0">
        <li>Prices are per 30 days, unlimited data, M-Pesa payable on confirmation.</li>
        <li>Free router + installation support on every tier while coverage lasts.</li>
        <li>Speeds are line maximums — actual throughput depends on premises wiring and network load.</li>
        <li>If fibre is unavailable at your address we say so, and recommend FWA instead.</li>
      </ul>
    </div>
    <div class="card" style="padding:24px;border-radius:16px;background:#FFFFFF;color:#111111;border:1px solid #F3B8B8;box-shadow:var(--shadow-md)">
      <h3 style="margin:0 0 8px;color:#111111">Not sure fibre reaches you?</h3>
      <p style="color:#777777;margin:0 0 16px">Send your pin or street name — we verify with Vodacom and reply with the fastest honest option.</p>
      <div style="display:flex;flex-wrap:wrap;gap:10px">
        <a class="btn btn--primary" href="<?= e(mema_url('/request-service?service=vodafibre')) ?>">Request a check</a>
        <a class="btn btn--outline" href="<?= e(mema_url('/contact')) ?>">Contact us</a>
      </div>
    </div>
  </div>
</section>
