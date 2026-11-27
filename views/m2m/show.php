<?php
/**
 * MEMA Holdings — /m2m/{slug} — Business solution detail.
 * T6 detail layout: LEFT gallery (thumbnails + zoom) | RIGHT badge BUSINESS
 * SOLUTION, title, desc, benefits, pricing / Contact us, primary CTA +
 * secondary + related. DB-only; Contact us when uncertain.
 * Category slugs (fwa / vodafibre / sme / iot) dispatch to landing views.
 * SEO: slug preserved in H1 + breadcrumb + canonical handled by layout.
 */

$slug = trim((string) ($slug ?? ''));
$slugLower = strtolower($slug);

$dispatch = [
    'fwa' => __DIR__ . '/fwa.php',
    'vodafibre' => __DIR__ . '/vodafibre.php',
    'fibre' => __DIR__ . '/vodafibre.php',
    'voda-fibre' => __DIR__ . '/vodafibre.php',
    'sme' => __DIR__ . '/sme.php',
    'iot' => __DIR__ . '/iot.php',
    'm2m' => __DIR__ . '/index.php',
];
if (isset($dispatch[$slugLower]) && is_file($dispatch[$slugLower])) {
    require $dispatch[$slugLower];
    return;
}

$pdo = function_exists('mema_database_connect') ? mema_database_connect() : null;

$fmtPrice = static function ($price, string $currency = 'TSh'): string {
    if ($price === null || $price === '') return 'Contact us';
    $n = (float) $price;
    if ($n <= 0) return 'TSh 0';
    return $currency . ' ' . number_format($n, 0, '.', ',');
};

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

$product = null;
$service = null;
$gallery = [];
$features = [];
$related = [];

if ($pdo instanceof PDO && $slug !== '') {
    try {
        $st = $pdo->prepare(
            'SELECT p.*, c.slug AS cat_slug, c.name AS cat_name FROM products p
             LEFT JOIN categories c ON c.id = p.category_id
             WHERE p.slug = :s AND p.status = :st LIMIT 1'
        );
        $st->execute(['s' => $slug, 'st' => 'active']);
        $product = $st->fetch() ?: null;
    } catch (Throwable $e) { $product = null; }
    if (!$product) {
        try {
            $st = $pdo->prepare('SELECT * FROM services WHERE slug = :s LIMIT 1');
            $st->execute(['s' => $slug]);
            $service = $st->fetch() ?: null;
            if (is_array($service) && isset($service['id'])) {
                $f = $pdo->prepare('SELECT title, description FROM service_features WHERE service_id = :id ORDER BY sort_order ASC');
                $f->execute(['id' => $service['id']]);
                $features = $f->fetchAll() ?: [];
            }
        } catch (Throwable $e) { $service = null; }
    }
    if (is_array($product)) {
        try {
            if (!empty($product['gallery'])) {
                $g = json_decode((string) $product['gallery'], true);
                if (is_array($g)) $gallery = array_values(array_filter(array_map('strval', $g)));
            }
        } catch (Throwable $e) { $gallery = []; }
        try {
            $im = $pdo->prepare('SELECT image_path, alt FROM product_images WHERE product_id = :id ORDER BY sort_order ASC LIMIT 8');
            $im->execute(['id' => $product['id']]);
            foreach (($im->fetchAll() ?: []) as $row) {
                if (!empty($row['image_path'])) $gallery[] = (string) $row['image_path'];
            }
        } catch (Throwable $e) { /* gallery stays as-is */ }
        $main = (string) ($product['image'] ?? '/images/LOGO.png');
        array_unshift($gallery, $main);
        $gallery = array_values(array_unique($gallery));
        try {
            $cat = (string) ($product['cat_slug'] ?? '');
            $rel = $pdo->prepare(
                'SELECT p.*, c.slug AS cat_slug FROM products p
                 LEFT JOIN categories c ON c.id = p.category_id
                 WHERE c.slug = :c AND p.slug <> :s AND p.status = :st
                 ORDER BY p.featured DESC, p.sort_order ASC LIMIT 4'
            );
            $rel->execute(['c' => $cat !== '' ? $cat : 'fwa', 's' => $slug, 'st' => 'active']);
            $related = $rel->fetchAll() ?: [];
        } catch (Throwable $e) { $related = []; }
    }
}

$isFound = is_array($product) || is_array($service);
$item = is_array($product) ? $product : (is_array($service) ? $service : []);
$title = (string) ($item['name'] ?? ($slug !== '' ? ucwords(str_replace(['-', '_'], ' ', $slug)) : 'Business solution'));
$short = (string) ($item['short_desc'] ?? '');
$desc = (string) ($item['description'] ?? '');
$price = $item['price'] ?? null;
$old = $item['old_price'] ?? null;
$currency = (string) ($item['currency'] ?? 'TSh');
$hasPrice = $price !== null && $price !== '' && (float) $price > 0;
$badge = (string) ($item['badge'] ?? 'BUSINESS');
$catName = (string) ($item['cat_name'] ?? 'Business solution');
$catSlug = (string) ($item['cat_slug'] ?? '');

/* Benefits: DB features win; else derive honest bullets per category. */
$benefits = [];
foreach ($features as $f) { $benefits[] = (string) ($f['title'] ?? '') . (!empty($f['description']) ? ' — ' . (string) $f['description'] : ''); }
if (empty($benefits)) {
    $benefits = match ($catSlug) {
        'fibre' => ['Unlimited data, 30-day validity', 'Free router + installation support', 'Pay via M-Pesa on confirmation'],
        'sme' => ['Unlimited data for the whole team', 'Free SIM + activation', 'Step-up path as headcount grows'],
        'm2m' => ['Remote SIM management via portal', '90 days validity on airtime/SMS packs', 'Works in 4G routers & trackers'],
        default => ['Free SIM + activation', 'Free delivery in Dar es Salaam', 'Business support before and after purchase'],
    };
}
?>
<style>
.m2m-detail{display:grid;grid-template-columns:1.05fr .95fr;gap:28px;align-items:start}
.m2m-gallery{position:sticky;top:96px}
.m2m-main{border:1px solid var(--border);border-radius:18px;overflow:hidden;background:#fff;aspect-ratio:4/3;display:flex;align-items:center;justify-content:center}
.m2m-main img{width:100%;height:100%;object-fit:cover;transition:transform .45s ease}
.m2m-main:hover img{transform:scale(1.08)}
.m2m-thumbs{display:flex;gap:10px;margin-top:12px;flex-wrap:wrap}
.m2m-thumbs button{border:2px solid transparent;border-radius:12px;overflow:hidden;padding:0;background:#fff;cursor:pointer;width:76px;height:58px}
.m2m-thumbs button[aria-pressed="true"]{border-color:var(--primary-red)}
.m2m-thumbs img{width:100%;height:100%;object-fit:cover;display:block}
@media(max-width:900px){.m2m-detail{grid-template-columns:1fr}.m2m-gallery{position:static}}
</style>

<nav class="container" aria-label="Breadcrumb" style="padding-top:18px;font-size:.85rem;color:var(--muted)">
  <a href="<?= e(mema_url('/')) ?>">Home</a> &rsaquo;
  <a href="<?= e(mema_url('/m2m')) ?>">M2M &amp; Internet</a> &rsaquo;
  <span aria-current="page"><?= e($title) ?></span>
</nav>

<section class="section section--tight">
  <div class="container m2m-detail">
    <div class="m2m-gallery" aria-label="Product gallery">
      <?php if ($isFound && !empty($gallery)): ?>
        <div class="m2m-main"><img id="m2m-main-img" src="<?= e(mema_url($gallery[0])) ?>" alt="<?= e($title) ?>" fetchpriority="high" onerror="this.onerror=null;this.src='<?= e(mema_url('/images/LOGO.png')) ?>'"></div>
        <?php if (count($gallery) > 1): ?>
          <div class="m2m-thumbs" role="group" aria-label="Thumbnails">
            <?php foreach ($gallery as $i => $g): ?>
              <button type="button" data-src="<?= e(mema_url($g)) ?>" aria-pressed="<?= $i === 0 ? 'true' : 'false' ?>" aria-label="View image <?= (int) $i + 1 ?>">
                <img src="<?= e(mema_url($g)) ?>" alt="" loading="lazy" onerror="this.onerror=null;this.src='<?= e(mema_url('/images/LOGO.png')) ?>'">
              </button>
            <?php endforeach; ?>
          </div>
          <script>
          (function(){var m=document.getElementById('m2m-main-img');if(!m)return;document.querySelectorAll('.m2m-thumbs button').forEach(function(b){b.addEventListener('click',function(){m.src=b.getAttribute('data-src');document.querySelectorAll('.m2m-thumbs button').forEach(function(x){x.setAttribute('aria-pressed','false')});b.setAttribute('aria-pressed','true')})})})();
          </script>
        <?php endif; ?>
      <?php else: ?>
        <div class="m2m-main"><img src="<?= e(mema_url('/images/LOGO.png')) ?>" alt="MEMA Holdings"></div>
      <?php endif; ?>
    </div>

    <div>
      <span class="<?= e($badgeClass($badge)) ?>">Business solution</span>
      <span class="badge badge--business" style="margin-left:8px"><?= e($catName !== '' ? $catName : 'M2M & Internet') ?></span>
      <h1 class="h-display" style="margin-top:12px"><?= e($title) ?></h1>
      <?php if ($short !== ''): ?><p class="lead"><?= e($short) ?></p><?php endif; ?>
      <?php if ($desc !== ''): ?><p style="color:var(--text-2);line-height:1.75"><?= e($desc) ?></p><?php endif; ?>

      <?php if (!$isFound): ?>
        <div class="card" style="padding:18px;border:1px solid var(--border);border-radius:14px;background:var(--surface)">
          <p style="margin:0 0 8px"><strong>We could not verify this item in the catalogue</strong> (<code><?= e($slug) ?></code>).</p>
          <p class="muted" style="margin:0">We never guess prices or specs. Contact us and we confirm availability honestly.</p>
        </div>
      <?php endif; ?>

      <h2 style="font-size:1rem;margin:20px 0 10px">Benefits</h2>
      <ul style="margin:0;padding-left:20px;line-height:1.9">
        <?php foreach ($benefits as $b): ?><?php if (trim($b) === '') continue; ?><li><?= e($b) ?></li><?php endforeach; ?>
      </ul>

      <div style="display:flex;align-items:baseline;gap:10px;margin:20px 0 6px">
        <?php if ($hasPrice): ?>
          <span class="price" style="font-size:1.7rem"><?= e($fmtPrice($price, $currency)) ?></span>
          <?php if ($old !== null && (float) $old > (float) $price): ?><span class="price--old"><?= e($fmtPrice($old, $currency)) ?></span><?php endif; ?>
          <span class="muted" style="font-size:.85rem">/ 30 days where plan-based</span>
        <?php else: ?>
          <span class="price" style="font-size:1.7rem">Contact us</span>
          <span class="muted" style="font-size:.85rem">price confirmed before you pay</span>
        <?php endif; ?>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:14px">
        <a class="btn btn--secondary" href="<?= e(mema_url('/request-service?package=' . rawurlencode($slug))) ?>"><i data-lucide="wifi"></i>Request this solution</a>
        <a class="btn btn--outline" href="<?= e(mema_url('/contact')) ?>"><i data-lucide="phone"></i>Contact us</a>
        <a class="btn btn--ghost" href="https://wa.me/255763444442" target="_blank" rel="noopener"><i data-lucide="message-circle"></i>WhatsApp</a>
      </div>
      <p class="muted" style="font-size:.85rem;margin-top:12px">Pay via M-Pesa on confirmation. Coverage check is free — share your location.</p>
    </div>
  </div>
</section>

<?php if (!empty($related)): ?>
<section class="section--surface" style="padding:clamp(28px,4vw,52px) 0">
  <div class="container">
    <h2 style="margin:0 0 16px">Related business solutions</h2>
    <div class="grid grid--4">
      <?php foreach ($related as $p): ?>
        <?php $rp = $p['price'] ?? null; $rHas = $rp !== null && $rp !== '' && (float) $rp > 0; ?>
        <article class="card product-card">
          <div class="product-card__media"><img src="<?= e(mema_url((string) ($p['image'] ?? '/images/LOGO.png'))) ?>" alt="<?= e((string) ($p['name'] ?? '')) ?>" loading="lazy" onerror="this.onerror=null;this.src='<?= e(mema_url('/images/LOGO.png')) ?>'"></div>
          <div class="product-card__body">
            <span class="badge badge--business">Business solution</span>
            <h3 class="product-card__name"><a href="<?= e(mema_url('/m2m/' . (string) ($p['slug'] ?? ''))) ?>"><?= e((string) ($p['name'] ?? '')) ?></a></h3>
            <div class="product-card__price"><?php if ($rHas): ?><span class="price"><?= e($fmtPrice($rp, (string) ($p['currency'] ?? 'TSh'))) ?></span><?php else: ?><span class="price">Contact us</span><?php endif; ?></div>
            <a class="product-card__cta" href="<?= e(mema_url('/m2m/' . (string) ($p['slug'] ?? ''))) ?>">View detail<span class="arrow"><i data-lucide="arrow-right"></i></span></a>
          </div>
        </article>
      <?php endforeach; ?>
    </div>
  </div>
</section>
<?php endif; ?>
