<?php
/**
 * MEMA solutions catalog (T8).
 * Sidebar filters: Category / Type (Product-Service) / Price / Availability (badge)
 * + Sort + search + grid density 4/3/2 with smooth transitions + pagination + lazy/WebP-safe images.
 * All DB, no invented prices. Works from controller data; re-queries when empty.
 */
$lang = function_exists('mema_lang') ? mema_lang() : 'en';
$tr = static fn(string $en, string $sw) => $lang === 'sw' ? $sw : $en;
$categories = is_array($categories ?? null) ? $categories : [];
$products = is_array($products ?? null) ? $products : [];
$services = is_array($services ?? null) ? $services : [];

if (($products === [] && $services === [] && $categories === []) && function_exists('mema_database_connect')) {
    try {
        $pdo = mema_database_connect();
        if ($pdo instanceof PDO) {
            $c = $pdo->query('SELECT * FROM categories WHERE is_active = 1 ORDER BY sort_order ASC LIMIT 60');
            $categories = $c ? ($c->fetchAll() ?: []) : [];
            $p = $pdo->query("SELECT p.*, c.name AS category_name, c.slug AS category_slug FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE p.status = 'active' ORDER BY p.sort_order ASC LIMIT 200");
            $products = $p ? ($p->fetchAll() ?: []) : [];
            $s = $pdo->query("SELECT * FROM services WHERE status = 'active' ORDER BY sort_order ASC LIMIT 40");
            $services = $s ? ($s->fetchAll() ?: []) : [];
        }
    } catch (Throwable $e) { /* empty state below */ }
}

/* ── Filter state (GET, whitelisted) ── */
$fCat = trim((string)($_GET['cat'] ?? ''));
$fType = strtolower(trim((string)($_GET['type'] ?? 'all')));
if (!in_array($fType, ['all', 'product', 'service'], true)) $fType = 'all';
$fPrice = strtolower(trim((string)($_GET['price'] ?? 'all')));
if (!in_array($fPrice, ['all', 'paid', 'contact'], true)) $fPrice = 'all';
$fAvail = strtoupper(trim((string)($_GET['avail'] ?? 'ALL')));
$allowedAvail = ['ALL', 'NEW', 'POPULAR', 'FEATURED', 'BUSINESS', 'PROMOTION', 'FEATURED_FLAG'];
if (!in_array($fAvail, $allowedAvail, true)) $fAvail = 'ALL';
$fSort = strtolower(trim((string)($_GET['sort'] ?? 'featured')));
if (!in_array($fSort, ['featured', 'name', 'price-asc', 'price-desc', 'newest'], true)) $fSort = 'featured';
$fQ = trim((string)($_GET['q'] ?? ''));
$fPage = max(1, (int)($_GET['page'] ?? 1));
$perPage = 12;

$hasPrice = static function (?array $r): bool {
    $p = $r['price'] ?? null;
    return $p !== null && $p !== '' && (float)$p > 0;
};
$matchQ = static function (?array $r, string $q): bool {
    if ($q === '') return true;
    $hay = strtolower((string)($r['name'] ?? '') . ' ' . (string)($r['short_desc'] ?? '') . ' ' . (string)($r['description'] ?? ''));
    foreach (preg_split('/\s+/', strtolower($q)) ?: [] as $tok) {
        if ($tok !== '' && !str_contains($hay, $tok)) return false;
    }
    return true;
};

/* Category counts (products). */
$catCounts = [];
foreach ($products as $pd) {
    $k = (string)($pd['category_slug'] ?? 'other');
    $catCounts[$k] = ($catCounts[$k] ?? 0) + 1;
}

/* Filter products. */
$fp = array_values(array_filter($products, static function ($pd) use ($fCat, $fPrice, $fAvail, $fQ, $hasPrice, $matchQ): bool {
    if ($fCat !== '' && (string)($pd['category_slug'] ?? '') !== $fCat) return false;
    if ($fPrice === 'paid' && !$hasPrice($pd)) return false;
    if ($fPrice === 'contact' && $hasPrice($pd)) return false;
    if ($fAvail === 'FEATURED_FLAG' && empty($pd['featured'])) return false;
    elseif ($fAvail !== 'ALL' && $fAvail !== 'FEATURED_FLAG' && strtoupper((string)($pd['badge'] ?? '')) !== $fAvail) return false;
    if (!$matchQ($pd, $fQ)) return false;
    return true;
}));
/* Filter services. */
$fs = array_values(array_filter($services, static function ($s) use ($fQ, $fPrice, $hasPrice, $matchQ): bool {
    if ($fPrice === 'paid' && !$hasPrice($s)) return false;
    if ($fPrice === 'contact' && $hasPrice($s)) return false;
    if (!$matchQ($s, $fQ)) return false;
    return true;
}));

/* Sort. */
$sortFn = match ($fSort) {
    'name' => static fn($a, $b): int => strcasecmp((string)($a['name'] ?? ''), (string)($b['name'] ?? '')),
    'price-asc' => static fn($a, $b): int => ((float)($a['price'] ?? INF)) <=> ((float)($b['price'] ?? INF)),
    'price-desc' => static fn($a, $b): int => ((float)($b['price'] ?? -1)) <=> ((float)($a['price'] ?? -1)),
    'newest' => static fn($a, $b): int => ((int)($b['id'] ?? 0)) <=> ((int)($a['id'] ?? 0)),
    default => static fn($a, $b): int => ((int)!($b['featured'] ?? 0)) <=> ((int)!($a['featured'] ?? 0)) ?: ((int)($a['sort_order'] ?? 0) <=> (int)($b['sort_order'] ?? 0)),
};
usort($fp, $sortFn);
usort($fs, $sortFn);

/* Visibility by type. */
$showProducts = $fType === 'all' || $fType === 'product';
$showServices = $fType === 'all' || $fType === 'service';

/* Pagination (products only; services rail capped). */
$totalP = count($fp);
$pages = max(1, (int)ceil($totalP / $perPage));
$fPage = min($fPage, $pages);
$fpPage = array_slice($fp, ($fPage - 1) * $perPage, $perPage);
$fsShow = array_slice($fs, 0, $fType === 'service' ? 12 : 6);

$qs = static function (array $over = []) use ($fCat, $fType, $fPrice, $fAvail, $fSort, $fQ): string {
    $p = ['cat' => $fCat, 'type' => $fType, 'price' => $fPrice, 'avail' => $fAvail, 'sort' => $fSort, 'q' => $fQ];
    foreach ($over as $k => $v) $p[$k] = $v;
    $p = array_filter($p, static fn($v) => $v !== '' && $v !== null && $v !== 'all' && $v !== 'ALL' && $v !== 'featured');
    if (isset($over['page'])) $p['page'] = (int)$over['page'];
    $s = http_build_query($p);
    return $s !== '' ? ('?' . $s) : '';
};
$activeFilters = ($fCat !== '' ? 1 : 0) + ($fType !== 'all' ? 1 : 0) + ($fPrice !== 'all' ? 1 : 0) + ($fAvail !== 'ALL' ? 1 : 0) + ($fQ !== '' ? 1 : 0);
// Image resolver: legacy /images/ spaced paths → lowercase-dash /assets/img,
// prefer downloaded web/ variant when present, else vodacom-logo.png fallback.
$imgUrl = static function (string $raw): string {
  $raw = trim($raw) !== '' ? trim($raw) : '/assets/img/vodacom-logo.png';
  $map = [
    '/images/office 1.jpeg' => '/assets/img/office-1.jpeg',
    '/images/office 2.jpeg' => '/assets/img/office-2.jpeg',
    '/images/lipa front mema.png' => '/assets/img/lipa-front.png',
    '/images/5G main atel dw 516.png' => '/assets/img/router-atel-dw516.png',
    '/images/vodacom-logo.png' => '/assets/img/vodacom-logo.png',
    '/images/agri-beans.jpg' => '/assets/img/foot-image.png',
    '/images/agri-grains.jpg' => '/assets/img/foot-image.png',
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
?>
<style>
.sol-layout{display:grid;grid-template-columns:264px 1fr;gap:26px;align-items:start}
.sol-side{position:sticky;top:96px;border:1px solid var(--border);border-radius:16px;background:#fff;padding:20px}
.sol-side h2{font-size:.82rem;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);margin:18px 0 8px}
.sol-side h2:first-child{margin-top:0}
.sol-side label{display:flex;gap:8px;align-items:center;font-size:.9rem;padding:5px 0;cursor:pointer}
.sol-cat{display:flex;justify-content:space-between;gap:8px;width:100%;text-align:left;background:none;border:0;padding:7px 10px;border-radius:10px;font:inherit;font-size:.9rem;cursor:pointer;color:var(--text)}
.sol-cat[aria-current="true"]{background:#111;color:#fff}
.sol-cat .n{font-size:.78rem;opacity:.7}
.sol-grid{transition:opacity .28s ease,transform .28s ease}
.sol-grid.is-switching{opacity:0;transform:translateY(8px)}
.sol-grid[data-density="4"]{grid-template-columns:repeat(4,1fr)}
.sol-grid[data-density="3"]{grid-template-columns:repeat(3,1fr)}
.sol-grid[data-density="2"]{grid-template-columns:repeat(2,1fr)}
.sol-grid .card{transition:transform .28s cubic-bezier(.22,1,.36,1),box-shadow .28s ease}
.sol-grid .card:hover{transform:translateY(-3px)}
.density{display:inline-flex;border:1px solid var(--border);border-radius:999px;padding:3px;gap:2px}
.density button{border:0;background:none;padding:7px 12px;border-radius:999px;font:inherit;font-size:.82rem;cursor:pointer;color:var(--muted)}
.density button[aria-pressed="true"]{background:#111;color:#fff}
@media(max-width:1024px){.sol-grid[data-density="4"]{grid-template-columns:repeat(3,1fr)}}
@media(max-width:900px){.sol-layout{grid-template-columns:1fr}.sol-side{position:static}.sol-grid[data-density="4"],.sol-grid[data-density="3"]{grid-template-columns:repeat(2,1fr)}}
@media(max-width:560px){.sol-grid[data-density="4"],.sol-grid[data-density="3"],.sol-grid[data-density="2"]{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){.sol-grid,.sol-grid .card{transition:none}}
</style>
<section class="section" aria-labelledby="sol-title">
  <div class="container">
    <p class="eyebrow"><?= e($tr('Catalog', 'Katalogi')) ?></p>
    <h1 class="h-display" id="sol-title"><?= e($tr('Solutions', 'Huduma')) ?></h1>
    <p class="lead"><?= e($tr('FWA routers, SME bundles, VodaFibre tiers, M2M, Lipa Till and M-Kulima — priced from the database, Contact us where seasonal.', 'Ruta, SME, VodaFibre, M2M, Lipa na M-Kulima — bei kutoka databasi.')) ?></p>
    <form action="<?= e(mema_url('/solutions')) ?>" method="get" role="search" style="display:flex;gap:10px;margin-top:18px;max-width:560px">
      <label class="sr-only" for="sol-q">Search solutions</label>
      <input id="sol-q" name="q" type="search" placeholder="Search routers, fibre, Lipa…" value="<?= e($fQ) ?>" autocomplete="off" style="flex:1;padding:12px 14px;border:1px solid var(--border);border-radius:12px;font:inherit">
      <?php foreach (['cat' => $fCat, 'type' => $fType, 'price' => $fPrice, 'avail' => $fAvail, 'sort' => $fSort] as $k => $v): ?>
        <?php if ($v !== '' && $v !== 'all' && $v !== 'ALL' && $v !== 'featured'): ?><input type="hidden" name="<?= e($k) ?>" value="<?= e($v) ?>"><?php endif; ?>
      <?php endforeach; ?>
      <button class="btn btn--secondary" type="submit"><i data-lucide="search"></i>Search</button>
    </form>
  </div>
</section>
<div class="section section--tight" style="padding-top:0"><div class="container sol-layout">
  <aside class="sol-side" aria-label="Filters">
    <form action="<?= e(mema_url('/solutions')) ?>" method="get" id="sol-filters">
      <?php if ($fQ !== ''): ?><input type="hidden" name="q" value="<?= e($fQ) ?>"><?php endif; ?>
      <h2>Category</h2>
      <div role="group" aria-label="Category">
        <button class="sol-cat" type="submit" name="cat" value="" aria-current="<?= $fCat === '' ? 'true' : 'false' ?>"><span>All categories</span><span class="n"><?= count($products) ?></span></button>
        <?php foreach ($categories as $c): ?>
          <button class="sol-cat" type="submit" name="cat" value="<?= e((string)$c['slug']) ?>" aria-current="<?= $fCat === (string)$c['slug'] ? 'true' : 'false' ?>"><span><?= e((string)$c['name']) ?></span><span class="n"><?= (int)($catCounts[(string)$c['slug']] ?? 0) ?></span></button>
        <?php endforeach; ?>
      </div>
      <h2>Product / Service type</h2>
      <?php foreach (['all' => 'All', 'product' => 'Products', 'service' => 'Services'] as $v => $l): ?>
        <label><input type="radio" name="type" value="<?= e($v) ?>"<?= $fType === $v ? ' checked' : '' ?>> <?= e($l) ?></label>
      <?php endforeach; ?>
      <h2>Price</h2>
      <?php foreach (['all' => 'Any price', 'paid' => 'Priced', 'contact' => 'Contact us'] as $v => $l): ?>
        <label><input type="radio" name="price" value="<?= e($v) ?>"<?= $fPrice === $v ? ' checked' : '' ?>> <?= e($l) ?></label>
      <?php endforeach; ?>
      <h2>Availability</h2>
      <label for="sol-avail" class="sr-only">Availability</label>
      <select id="sol-avail" name="avail" style="width:100%;padding:10px 12px;border:1px solid var(--border);border-radius:10px;font:inherit">
        <?php foreach (['ALL' => 'Any badge', 'NEW' => 'New', 'POPULAR' => 'Popular', 'FEATURED' => 'Featured', 'BUSINESS' => 'Business', 'PROMOTION' => 'Promotion', 'FEATURED_FLAG' => 'Featured flag'] as $v => $l): ?>
          <option value="<?= e($v) ?>"<?= $fAvail === $v ? ' selected' : '' ?>><?= e($l) ?></option>
        <?php endforeach; ?>
      </select>
      <h2>Sort</h2>
      <label for="sol-sort" class="sr-only">Sort</label>
      <select id="sol-sort" name="sort" style="width:100%;padding:10px 12px;border:1px solid var(--border);border-radius:10px;font:inherit">
        <?php foreach (['featured' => 'Featured', 'name' => 'Name A–Z', 'price-asc' => 'Price low → high', 'price-desc' => 'Price high → low', 'newest' => 'Newest'] as $v => $l): ?>
          <option value="<?= e($v) ?>"<?= $fSort === $v ? ' selected' : '' ?>><?= e($l) ?></option>
        <?php endforeach; ?>
      </select>
      <p style="display:flex;gap:8px;margin:16px 0 0">
        <button class="btn btn--primary btn--sm" type="submit">Apply</button>
        <?php if ($activeFilters > 0): ?><a class="btn btn--outline btn--sm" href="<?= e(mema_url('/solutions')) ?>">Clear (<?= (int)$activeFilters ?>)</a><?php endif; ?>
      </p>
    </form>
  </aside>
  <div>
    <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:16px">
      <p class="muted" style="margin:0" role="status"><?= $showProducts ? (int)$totalP . ' product' . ($totalP === 1 ? '' : 's') : '' ?><?= ($showProducts && $showServices) ? ' · ' : '' ?><?= $showServices ? (int)count($fs) . ' service' . (count($fs) === 1 ? '' : 's') : '' ?></p>
      <div class="density" role="group" aria-label="Grid density">
        <button type="button" data-density="4" aria-pressed="true">4-col</button>
        <button type="button" data-density="3" aria-pressed="false">3-col</button>
        <button type="button" data-density="2" aria-pressed="false">2-col</button>
      </div>
    </div>
    <?php if ($showServices && $fsShow !== [] && $fPage === 1): ?>
      <h2 style="font-size:1.15rem;margin:0 0 12px">Services</h2>
      <div class="grid grid--3" style="margin-bottom:28px">
        <?php foreach ($fsShow as $svc): ?>
          <article class="card service-card">
            <?php if (!empty($svc['image'])): ?><img src="<?= e($imgUrl((string)$svc['image'])) ?>" alt="<?= e((string)$svc['name']) ?>" loading="lazy" decoding="async" style="border-radius:12px;aspect-ratio:16/9;object-fit:cover" onerror="this.onerror=null;this.src='<?= e(mema_url('/assets/img/vodacom-logo.png')) ?>'"><?php endif; ?>
            <h3><?= e((string)$svc['name']) ?></h3>
            <?php if (!empty($svc['short_desc'])): ?><p><?= e((string)$svc['short_desc']) ?></p><?php endif; ?>
            <p class="price" style="font-size:1rem"><?= e(function_exists('mema_price_label') ? mema_price_label($svc) : 'Contact us') ?></p>
            <div style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn btn--outline btn--sm" href="<?= e(mema_url('/services/' . (string)$svc['slug'])) ?>"><?= e($tr('Learn More', 'Jifunze zaidi')) ?></a><a class="btn btn--primary btn--sm" href="<?= e(mema_url('/request-service?service=' . rawurlencode((string)$svc['slug']))) ?>"><?= e($tr('Get Started', 'Anza')) ?></a></div>
          </article>
        <?php endforeach; ?>
      </div>
    <?php endif; ?>
    <?php if ($showProducts): ?>
      <h2 style="font-size:1.15rem;margin:0 0 12px">Products</h2>
      <?php if ($fpPage !== []): ?>
        <div class="grid sol-grid" data-density="4" id="sol-grid">
          <?php foreach ($fpPage as $pd): ?>
            <article class="card product-card">
              <div class="product-card__media">
                <img src="<?= e($imgUrl(function_exists('mema_product_image') ? mema_product_image($pd) : (string)($pd['image'] ?? '/assets/img/vodacom-logo.png'))) ?>" alt="<?= e((string)$pd['name']) ?>" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='<?= e(mema_url('/assets/img/vodacom-logo.png')) ?>'">
                <?php if (!empty($pd['badge'])): ?><span class="product-card__badges"><span class="badge <?= e(function_exists('mema_badge_class') ? mema_badge_class((string)$pd['badge']) : '') ?>"><?= e((string)$pd['badge']) ?></span></span><?php endif; ?>
              </div>
              <div class="product-card__body">
                <h3 class="product-card__name"><a href="<?= e(mema_url('/products/' . (string)$pd['slug'])) ?>"><?= e((string)$pd['name']) ?></a></h3>
                <?php if (!empty($pd['short_desc'])): ?><p class="product-card__meta"><?= e((string)$pd['short_desc']) ?></p><?php endif; ?>
                <p class="product-card__price"><span class="price"><?= e(function_exists('mema_format_tzs') ? mema_format_tzs($pd['price'] ?? null, (string)($pd['currency'] ?? 'TSh')) : 'Contact us') ?></span><?php if (!empty($pd['old_price'])): ?><span class="price--old"><?= e(mema_format_tzs($pd['old_price'], (string)($pd['currency'] ?? 'TSh'))) ?></span><?php endif; ?></p>
                <div class="product-card__cta"><a class="service-card__link cta-reveal" href="<?= e(mema_url('/products/' . (string)$pd['slug'])) ?>"><?= e($tr('Learn More', 'Jifunze zaidi')) ?></a><a class="arrow" href="<?= e(mema_url('/request-service?package=' . rawurlencode((string)$pd['slug']))) ?>" aria-label="Get started"><i data-lucide="arrow-right"></i></a></div>
              </div>
            </article>
          <?php endforeach; ?>
        </div>
        <?php if ($pages > 1): ?>
          <nav aria-label="Pagination" style="display:flex;gap:8px;justify-content:center;margin-top:26px;flex-wrap:wrap">
            <?php if ($fPage > 1): ?><a class="btn btn--outline btn--sm" href="<?= e(mema_url('/solutions' . $qs(['page' => $fPage - 1]))) ?>">← Prev</a><?php endif; ?>
            <?php for ($i = 1; $i <= $pages; $i++): ?>
              <?php if ($i === $fPage): ?><span class="btn btn--primary btn--sm" aria-current="page"><?= (int)$i ?></span>
              <?php else: ?><a class="btn btn--outline btn--sm" href="<?= e(mema_url('/solutions' . $qs(['page' => $i]))) ?>"><?= (int)$i ?></a><?php endif; ?>
            <?php endfor; ?>
            <?php if ($fPage < $pages): ?><a class="btn btn--outline btn--sm" href="<?= e(mema_url('/solutions' . $qs(['page' => $fPage + 1]))) ?>">Next →</a><?php endif; ?>
          </nav>
        <?php endif; ?>
      <?php else: ?>
        <div class="card" style="padding:28px;text-align:center">
          <p style="margin:0 0 10px"><strong>No products match these filters.</strong></p>
          <p class="muted" style="margin:0 0 16px">Try clearing a filter — or <a href="<?= e(mema_url('/contact')) ?>">Contact us</a> and we confirm availability honestly.</p>
          <a class="btn btn--outline btn--sm" href="<?= e(mema_url('/solutions')) ?>">Clear filters</a>
        </div>
      <?php endif; ?>
    <?php endif; ?>
  </div>
</div></div>
<script>
(function(){
  var grid=document.getElementById('sol-grid');
  var btns=Array.prototype.slice.call(document.querySelectorAll('.density button'));
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function apply(d,animate){
    if(!grid)return;
    var doSwap=function(){grid.setAttribute('data-density',d);grid.classList.remove('is-switching')};
    if(animate&&!reduce){grid.classList.add('is-switching');setTimeout(doSwap,180)}else{doSwap()}
    btns.forEach(function(b){b.setAttribute('aria-pressed',b.getAttribute('data-density')===d?'true':'false')});
    try{localStorage.setItem('mema-grid',d)}catch(e){}
  }
  var saved=null;try{saved=localStorage.getItem('mema-grid')}catch(e){}
  if(saved&&['2','3','4'].indexOf(saved)>=0)apply(saved,false);
  btns.forEach(function(b){b.addEventListener('click',function(){apply(b.getAttribute('data-density'),true)})});
  var form=document.getElementById('sol-filters');
  if(form){form.querySelectorAll('input[type=radio],select').forEach(function(el){el.addEventListener('change',function(){form.submit()})})}
})();
</script>
