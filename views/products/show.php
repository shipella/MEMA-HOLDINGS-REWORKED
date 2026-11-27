<?php
/**
 * MEMA Holdings — Product detail (T8).
 * LEFT gallery (thumbnails + hover zoom) from product_images + gallery JSON + image.
 * RIGHT badge/category/title/desc/benefits/pricing-or-Contact-us/CTA Request Service
 * + secondary related services. DB-only; Contact us when uncertain.
 * Controller passes $product/$gallery/$related; view re-queries by $slug as fallback.
 */
$slug = trim((string)($slug ?? ''));
$product = $product ?? null;
$gallery = is_array($gallery ?? null) ? $gallery : [];
$related = is_array($related ?? null) ? $related : [];

if (!is_array($product) && $slug !== '' && function_exists('mema_database_connect')) {
    try {
        $pdo = mema_database_connect();
        if ($pdo instanceof PDO) {
            $st = $pdo->prepare(
                'SELECT p.*, c.slug AS category_slug, c.name AS category_name FROM products p
                 LEFT JOIN categories c ON c.id = p.category_id
                 WHERE p.slug = :s AND p.status = :st LIMIT 1'
            );
            $st->execute(['s' => $slug, 'st' => 'active']);
            $product = $st->fetch() ?: null;
            if (is_array($product)) {
                $g = [];
                if (!empty($product['gallery'])) {
                    $d = json_decode((string)$product['gallery'], true);
                    if (is_array($d)) { foreach ($d as $x) { if (is_string($x) && $x !== '') $g[] = $x; } }
                }
                $im = $pdo->prepare('SELECT image_path FROM product_images WHERE product_id = :id ORDER BY sort_order ASC LIMIT 8');
                $im->execute(['id' => (int)$product['id']]);
                foreach (($im->fetchAll() ?: []) as $row) { if (!empty($row['image_path'])) $g[] = (string)$row['image_path']; }
                array_unshift($g, (string)($product['image'] ?? '/images/vodacom-logo.png'));
                $gallery = array_values(array_unique(array_filter($g)));
                $rel = $pdo->prepare(
                    'SELECT p.*, c.slug AS category_slug, c.name AS category_name FROM products p
                     LEFT JOIN categories c ON c.id = p.category_id
                     WHERE p.status = :st AND p.id <> :id AND (p.category_id = :c OR :c IS NULL)
                     ORDER BY p.featured DESC, p.sort_order ASC LIMIT 4'
                );
                $rel->execute(['st' => 'active', 'id' => (int)$product['id'], 'c' => $product['category_id'] ?? null]);
                $related = $rel->fetchAll() ?: [];
            }
        }
    } catch (Throwable $e) { /* graceful placeholder below */ }
}
/* Normalize gallery rows that may be ['image_path'=>..] arrays (controller path). */
$norm = [];
foreach ($gallery as $gi) {
    if (is_array($gi) && isset($gi['image_path'])) $norm[] = (string)$gi['image_path'];
    elseif (is_string($gi) && $gi !== '') $norm[] = $gi;
}
if ($norm !== [] || $gallery === []) {
    if ($norm !== []) $gallery = $norm;
    elseif (is_array($product) && !empty($product['image'])) $gallery = [(string)$product['image']];
}

$isFound = is_array($product);
$title = $isFound ? (string)($product['name'] ?? $slug) : ($slug !== '' ? ucwords(str_replace(['-', '_'], ' ', $slug)) : 'Product');
$short = $isFound ? (string)($product['short_desc'] ?? '') : '';
$desc = $isFound ? (string)($product['description'] ?? '') : '';
$price = $isFound ? ($product['price'] ?? null) : null;
$old = $isFound ? ($product['old_price'] ?? null) : null;
$currency = $isFound ? (string)($product['currency'] ?? 'TSh') : 'TSh';
$hasPrice = $price !== null && $price !== '' && (float)$price > 0;
$badge = $isFound ? (string)($product['badge'] ?? '') : '';
$catName = $isFound ? (string)($product['category_name'] ?? '') : '';
$catSlug = $isFound ? (string)($product['category_slug'] ?? '') : '';
$badgeCls = function_exists('mema_badge_class') ? mema_badge_class($badge !== '' ? $badge : null) : '';
$priceStr = function_exists('mema_format_tzs') ? mema_format_tzs($price, $currency !== '' ? $currency : 'TSh') : 'Contact us';

/* Benefits: derive honest bullets from category + short specs (never invent specs). */
$benefits = [];
if ($catSlug === 'fibre') $benefits = ['Unlimited data, 30-day validity', 'Free router + installation support', 'Pay via M-Pesa on confirmation'];
elseif ($catSlug === 'sme') $benefits = ['Unlimited data for the whole team', 'Free SIM + activation', 'Step-up path as headcount grows'];
elseif ($catSlug === 'm2m' || $catSlug === 'fwa') $benefits = ['Vodacom 4G/5G plug-and-play', 'Free SIM + activation', 'Business support before and after purchase'];
elseif ($catSlug === 'agri') $benefits = ['Sorted and graded at farm-gate', 'Seasonal pricing — Contact us for today price', 'Delivery arranged across Tanzania'];
else $benefits = ['Free SIM + activation where applicable', 'Free delivery in Dar es Salaam', 'Business support before and after purchase'];
if ($short !== '') array_unshift($benefits, $short);
$benefits = array_values(array_unique(array_filter(array_map('trim', $benefits))));
$benefits = array_slice($benefits, 0, 5);
?>
<style>
.pd-detail{display:grid;grid-template-columns:1.05fr .95fr;gap:28px;align-items:start}
.pd-gallery{position:sticky;top:96px}
.pd-main{border:1px solid var(--border);border-radius:18px;overflow:hidden;background:#fff;aspect-ratio:4/3;display:flex;align-items:center;justify-content:center;cursor:zoom-in}
.pd-main img{width:100%;height:100%;object-fit:cover;transition:transform .45s cubic-bezier(.22,1,.36,1)}
.pd-thumbs{display:flex;gap:10px;margin-top:12px;flex-wrap:wrap}
.pd-thumbs button{border:2px solid transparent;border-radius:12px;overflow:hidden;padding:0;background:#fff;cursor:pointer;width:76px;height:58px;transition:border-color .2s ease,transform .2s ease}
.pd-thumbs button:hover{transform:translateY(-2px)}
.pd-thumbs button[aria-pressed="true"]{border-color:var(--primary-red)}
.pd-thumbs img{width:100%;height:100%;object-fit:cover;display:block}
.pd-cta-row{display:flex;flex-wrap:wrap;gap:12px;margin-top:14px}
@media(max-width:900px){.pd-detail{grid-template-columns:1fr}.pd-gallery{position:static}}
@media(prefers-reduced-motion:reduce){.pd-main img{transition:none}}
</style>
<nav class="container" aria-label="Breadcrumb" style="padding-top:18px;font-size:.85rem;color:var(--muted)">
  <a href="<?= e(mema_url('/')) ?>">Home</a> &rsaquo;
  <a href="<?= e(mema_url('/solutions')) ?>">Solutions</a> &rsaquo;
  <span aria-current="page"><?= e($title) ?></span>
</nav>
<section class="section section--tight" aria-labelledby="pd-title">
  <div class="container pd-detail">
    <div class="pd-gallery" aria-label="Product gallery">
      <?php if ($gallery !== []): ?>
        <div class="pd-main" id="pd-zoom"><img id="pd-main-img" src="<?= e(mema_url($gallery[0])) ?>" alt="<?= e($title) ?>" fetchpriority="high" decoding="async" onerror="this.onerror=null;this.src='<?= e(mema_url('/images/vodacom-logo.png')) ?>'"></div>
        <?php if (count($gallery) > 1): ?>
        <div class="pd-thumbs" role="group" aria-label="Thumbnails">
          <?php foreach ($gallery as $i => $g): ?>
            <button type="button" data-src="<?= e(mema_url($g)) ?>" aria-pressed="<?= $i === 0 ? 'true' : 'false' ?>" aria-label="View image <?= (int)$i + 1 ?>">
              <img src="<?= e(mema_url($g)) ?>" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='<?= e(mema_url('/images/vodacom-logo.png')) ?>'">
            </button>
          <?php endforeach; ?>
        </div>
        <?php endif; ?>
      <?php else: ?>
        <div class="pd-main"><img src="<?= e(mema_url('/images/vodacom-logo.png')) ?>" alt="MEMA Holdings" loading="lazy" decoding="async"></div>
      <?php endif; ?>
    </div>
    <div>
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin:0">
        <?php if ($badge !== ''): ?><span class="badge <?= e($badgeCls) ?>"><?= e($badge) ?></span><?php endif; ?>
        <?php if ($catName !== ''): ?><a class="badge badge--business" style="text-decoration:none" href="<?= e(mema_url('/solutions#cat-' . $catSlug)) ?>"><?= e($catName) ?></a><?php endif; ?>
      </p>
      <h1 class="h-display" id="pd-title" style="margin-top:12px"><?= e($title) ?></h1>
      <?php if ($short !== ''): ?><p class="lead"><?= e($short) ?></p><?php endif; ?>
      <?php if ($desc !== ''): ?><p style="color:var(--text-2);line-height:1.75"><?= e($desc) ?></p><?php endif; ?>
      <?php if (!$isFound): ?>
        <div class="card" style="padding:18px;border-radius:14px;background:var(--surface)">
          <p style="margin:0 0 8px"><strong>We could not verify this item in the catalogue</strong> (<code><?= e($slug) ?></code>).</p>
          <p class="muted" style="margin:0">We never guess prices or specs. Contact us and we confirm availability honestly.</p>
        </div>
      <?php endif; ?>
      <h2 style="font-size:1rem;margin:20px 0 10px">Benefits</h2>
      <ul style="margin:0;padding-left:20px;line-height:1.9">
        <?php foreach ($benefits as $b): ?><li><?= e($b) ?></li><?php endforeach; ?>
      </ul>
      <div style="display:flex;align-items:baseline;gap:10px;margin:20px 0 6px">
        <?php if ($hasPrice): ?>
          <span class="price" style="font-size:1.7rem"><?= e($priceStr) ?></span>
          <?php if ($old !== null && $old !== '' && (float)$old > (float)$price): ?><span class="price--old"><?= e(mema_format_tzs($old, $currency)) ?></span><?php endif; ?>
        <?php else: ?>
          <span class="price" style="font-size:1.7rem">Contact us</span>
          <span class="muted" style="font-size:.85rem">price confirmed before you pay</span>
        <?php endif; ?>
      </div>
      <div class="pd-cta-row">
        <a class="btn btn--secondary" href="<?= e(mema_url('/request-service?package=' . rawurlencode($slug))) ?>"><i data-lucide="shopping-bag"></i>Request Service</a>
        <a class="btn btn--outline" href="<?= e(mema_url('/contact')) ?>"><i data-lucide="phone"></i>Contact us</a>
        <a class="btn btn--ghost" href="https://wa.me/255763444442" target="_blank" rel="noopener"><i data-lucide="message-circle"></i>WhatsApp</a>
      </div>
      <p class="muted" style="font-size:.85rem;margin-top:12px">Pay via M-Pesa on confirmation. Coverage check is free — share your location.</p>
    </div>
  </div>
</section>
<?php if ($related !== []): ?>
<section class="section--surface" style="padding:clamp(28px,4vw,52px) 0" aria-label="Related products">
  <div class="container">
    <h2 style="margin:0 0 16px">Related products</h2>
    <div class="grid grid--4">
      <?php foreach ($related as $p): ?>
        <?php $rp = $p['price'] ?? null; $rHas = $rp !== null && $rp !== '' && (float)$rp > 0; ?>
        <article class="card product-card">
          <div class="product-card__media"><img src="<?= e(mema_url(function_exists('mema_product_image') ? mema_product_image($p) : (string)($p['image'] ?? '/images/vodacom-logo.png'))) ?>" alt="<?= e((string)($p['name'] ?? '')) ?>" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='<?= e(mema_url('/images/vodacom-logo.png')) ?>'"></div>
          <div class="product-card__body">
            <?php if (!empty($p['badge'])): ?><span class="badge <?= e(function_exists('mema_badge_class') ? mema_badge_class((string)$p['badge']) : '') ?>"><?= e((string)$p['badge']) ?></span><?php endif; ?>
            <h3 class="product-card__name"><a href="<?= e(mema_url('/products/' . (string)($p['slug'] ?? ''))) ?>"><?= e((string)($p['name'] ?? '')) ?></a></h3>
            <div class="product-card__price"><?php if ($rHas): ?><span class="price"><?= e(mema_format_tzs($rp, (string)($p['currency'] ?? 'TSh'))) ?></span><?php else: ?><span class="price">Contact us</span><?php endif; ?></div>
            <a class="product-card__cta" href="<?= e(mema_url('/products/' . (string)($p['slug'] ?? ''))) ?>">View detail<span class="arrow"><i data-lucide="arrow-right"></i></span></a>
          </div>
        </article>
      <?php endforeach; ?>
    </div>
  </div>
</section>
<?php endif; ?>
<script>
(function(){
  var main=document.getElementById('pd-main-img'),zoom=document.getElementById('pd-zoom');
  if(!main)return;
  document.querySelectorAll('.pd-thumbs button').forEach(function(b){
    b.addEventListener('click',function(){
      main.src=b.getAttribute('data-src');
      document.querySelectorAll('.pd-thumbs button').forEach(function(x){x.setAttribute('aria-pressed','false')});
      b.setAttribute('aria-pressed','true');
    });
  });
  if(zoom&&window.matchMedia&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    zoom.addEventListener('mousemove',function(ev){
      var r=zoom.getBoundingClientRect();
      var x=((ev.clientX-r.left)/r.width)*100,y=((ev.clientY-r.top)/r.height)*100;
      main.style.transformOrigin=x+'% '+y+'%';main.style.transform='scale(1.6)';
    });
    zoom.addEventListener('mouseleave',function(){main.style.transform='';main.style.transformOrigin='center'});
  }
})();
</script>
