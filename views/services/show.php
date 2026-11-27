<?php
/**
 * MEMA Holdings — Service detail (T8).
 * LEFT service image | RIGHT badge/category/title/desc/benefits (service_features)/
 * pricing-or-Contact-us/CTA Request Service + secondary related services.
 * Controller passes $service/$features/$related; view re-queries by $slug as fallback.
 */
$slug = trim((string)($slug ?? ''));
$service = $service ?? null;
$features = is_array($features ?? null) ? $features : [];
$related = is_array($related ?? null) ? $related : [];

if (!is_array($service) && $slug !== '' && function_exists('mema_database_connect')) {
    try {
        $pdo = mema_database_connect();
        if ($pdo instanceof PDO) {
            $st = $pdo->prepare('SELECT * FROM services WHERE slug = :s AND status = :st LIMIT 1');
            $st->execute(['s' => $slug, 'st' => 'active']);
            $service = $st->fetch() ?: null;
            if (is_array($service) && isset($service['id'])) {
                $f = $pdo->prepare('SELECT title, description, icon FROM service_features WHERE service_id = :id ORDER BY sort_order ASC LIMIT 12');
                $f->execute(['id' => (int)$service['id']]);
                $features = $f->fetchAll() ?: [];
                $r = $pdo->prepare("SELECT * FROM services WHERE status = 'active' AND id <> :id ORDER BY featured DESC, sort_order ASC LIMIT 3");
                $r->execute(['id' => (int)$service['id']]);
                $related = $r->fetchAll() ?: [];
            }
        }
    } catch (Throwable $e) { /* graceful placeholder below */ }
}
if (is_array($service) && $features === [] && isset($service['features']) && is_array($service['features'])) $features = $service['features'];

$isFound = is_array($service);
$title = $isFound ? (string)($service['name'] ?? $slug) : ($slug !== '' ? ucwords(str_replace(['-', '_'], ' ', $slug)) : 'Service');
$short = $isFound ? (string)($service['short_desc'] ?? '') : '';
$desc = $isFound ? (string)($service['description'] ?? '') : '';
$price = $isFound ? ($service['price'] ?? null) : null;
$hasPrice = $price !== null && $price !== '' && (float)$price > 0;
$priceStr = function_exists('mema_price_label') && $isFound ? mema_price_label($service) : 'Contact us';
$img = $isFound && !empty($service['image']) ? (string)$service['image'] : '/images/vodacom-logo.png';
$icon = $isFound ? (string)($service['icon'] ?? 'badge-check') : 'badge-check';

$benefits = [];
foreach ($features as $f) {
    $t = trim((string)($f['title'] ?? ''));
    if ($t === '') continue;
    $d = trim((string)($f['description'] ?? ''));
    $benefits[] = $d !== '' ? ($t . ' — ' . $d) : $t;
}
if ($benefits === []) {
    $benefits = match ($slug) {
        'lipa-onboarding' => ['Free Till registration', 'Till number in 24 hours', 'Counter QR stand included'],
        'm-kulima-trade', 'm-kulima' => ['Farm-gate sourcing, sorted & graded', 'Seasonal pricing — Contact us for today price', 'Delivery arranged across Tanzania'],
        default => ['Authorised Vodacom Business Partner delivery', 'Free coverage check before you pay', 'Support before and after purchase'],
    };
}
?>
<style>
.sv-detail{display:grid;grid-template-columns:1.05fr .95fr;gap:28px;align-items:start}
.sv-gallery{position:sticky;top:96px}
.sv-main{border:1px solid var(--border);border-radius:18px;overflow:hidden;background:#fff;aspect-ratio:4/3;display:flex;align-items:center;justify-content:center}
.sv-main img{width:100%;height:100%;object-fit:cover;transition:transform .45s cubic-bezier(.22,1,.36,1)}
.sv-main:hover img{transform:scale(1.06)}
.sv-feat{display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-bottom:1px dashed var(--border)}
.sv-feat:last-child{border-bottom:0}
.sv-feat .why-ico{width:42px;height:42px;flex:none}
.sv-feat .why-ico .lucide{width:20px;height:20px}
@media(max-width:900px){.sv-detail{grid-template-columns:1fr}.sv-gallery{position:static}}
@media(prefers-reduced-motion:reduce){.sv-main img{transition:none}}
</style>
<nav class="container" aria-label="Breadcrumb" style="padding-top:18px;font-size:.85rem;color:var(--muted)">
  <a href="<?= e(mema_url('/')) ?>">Home</a> &rsaquo;
  <a href="<?= e(mema_url('/solutions')) ?>">Solutions</a> &rsaquo;
  <span aria-current="page"><?= e($title) ?></span>
</nav>
<section class="section section--tight" aria-labelledby="sv-title">
  <div class="container sv-detail">
    <div class="sv-gallery" aria-label="Service image">
      <div class="sv-main"><img src="<?= e(mema_url($img)) ?>" alt="<?= e($title) ?>" fetchpriority="high" decoding="async" onerror="this.onerror=null;this.src='<?= e(mema_url('/images/vodacom-logo.png')) ?>'"></div>
      <p class="muted" style="font-size:.85rem;margin-top:10px">Authorised Vodacom Business Partner — real photos where available, otherwise brand mark. No stock fakery.</p>
    </div>
    <div>
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin:0;align-items:center">
        <span class="badge badge--business"><i data-lucide="<?= e(preg_replace('/[^a-z0-9\-]/i', '', $icon) ?: 'badge-check') ?>" style="width:13px;height:13px"></i> Service</span>
        <span class="muted" style="font-size:.85rem">MEMA Holdings · Vodacom Business Partner</span>
      </p>
      <h1 class="h-display" id="sv-title" style="margin-top:12px"><?= e($title) ?></h1>
      <?php if ($short !== ''): ?><p class="lead"><?= e($short) ?></p><?php endif; ?>
      <?php if ($desc !== ''): ?><p style="color:var(--text-2);line-height:1.75"><?= e($desc) ?></p><?php endif; ?>
      <?php if (!$isFound): ?>
        <div class="card" style="padding:18px;border-radius:14px;background:var(--surface)">
          <p style="margin:0 0 8px"><strong>We could not verify this service in the catalogue</strong> (<code><?= e($slug) ?></code>).</p>
          <p class="muted" style="margin:0">We never guess. Contact us and we confirm scope and pricing honestly.</p>
        </div>
      <?php endif; ?>
      <h2 style="font-size:1rem;margin:20px 0 6px">What you get</h2>
      <div>
        <?php foreach ($benefits as $i => $b): ?>
          <div class="sv-feat">
            <span class="why-ico"><i data-lucide="<?= e(!empty($features[$i]['icon']) ? preg_replace('/[^a-z0-9\-]/i', '', (string)$features[$i]['icon']) : 'check') ?>"></i></span>
            <p style="margin:0;line-height:1.7"><?= e($b) ?></p>
          </div>
        <?php endforeach; ?>
      </div>
      <div style="display:flex;align-items:baseline;gap:10px;margin:20px 0 6px">
        <?php if ($hasPrice): ?>
          <span class="price" style="font-size:1.7rem"><?= e($priceStr) ?></span>
        <?php else: ?>
          <span class="price" style="font-size:1.7rem">Contact us</span>
          <span class="muted" style="font-size:.85rem">scope &amp; price confirmed before you pay</span>
        <?php endif; ?>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:14px">
        <a class="btn btn--secondary" href="<?= e(mema_url('/request-service?service=' . rawurlencode($slug))) ?>"><i data-lucide="arrow-right"></i>Request Service</a>
        <a class="btn btn--outline" href="<?= e(mema_url('/contact')) ?>"><i data-lucide="phone"></i>Contact us</a>
        <a class="btn btn--ghost" href="https://wa.me/255763444442" target="_blank" rel="noopener"><i data-lucide="message-circle"></i>WhatsApp</a>
      </div>
      <p class="muted" style="font-size:.85rem;margin-top:12px">We reply within 1 business day and queue a callback where needed.</p>
    </div>
  </div>
</section>
<?php if ($related !== []): ?>
<section class="section--surface" style="padding:clamp(28px,4vw,52px) 0" aria-label="Related services">
  <div class="container">
    <h2 style="margin:0 0 6px">Related services</h2>
    <p class="muted" style="margin:0 0 18px">Secondary picks — same partner, same support.</p>
    <div class="grid grid--3">
      <?php foreach ($related as $svc): ?>
        <article class="card service-card">
          <?php if (!empty($svc['image'])): ?><img src="<?= e(mema_url((string)$svc['image'])) ?>" alt="<?= e((string)$svc['name']) ?>" loading="lazy" decoding="async" style="border-radius:12px;aspect-ratio:16/9;object-fit:cover" onerror="this.remove()"><?php endif; ?>
          <span class="badge badge--business">Service</span>
          <h3><?= e((string)$svc['name']) ?></h3>
          <?php if (!empty($svc['short_desc'])): ?><p><?= e((string)$svc['short_desc']) ?></p><?php endif; ?>
          <p class="price" style="font-size:1rem"><?= e(function_exists('mema_price_label') ? mema_price_label($svc) : 'Contact us') ?></p>
          <div style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn btn--outline btn--sm" href="<?= e(mema_url('/services/' . (string)$svc['slug'])) ?>">Learn More</a><a class="btn btn--primary btn--sm" href="<?= e(mema_url('/request-service?service=' . rawurlencode((string)$svc['slug']))) ?>">Request Service</a></div>
        </article>
      <?php endforeach; ?>
    </div>
  </div>
</section>
<?php endif; ?>
