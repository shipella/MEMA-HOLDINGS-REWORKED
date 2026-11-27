<?php
/**
 * MEMA Holdings — Global search (T8).
 * Searches products/services/blog/FAQs dynamically (LIKE, prepared statements).
 * Controller passes $q/$products/$services/$posts/$faqs; view re-queries as fallback.
 * Includes header overlay + mobile modal hooks (ids consumed by base layout JS).
 */
$q = trim((string)($q ?? ''));
$products = is_array($products ?? null) ? $products : [];
$services = is_array($services ?? null) ? $services : [];
$posts = is_array($posts ?? null) ? $posts : [];
$faqs = is_array($faqs ?? null) ? $faqs : [];

if ($q !== '' && ($products === [] && $services === [] && $posts === [] && $faqs === []) && function_exists('mema_database_connect')) {
    try {
        $pdo = mema_database_connect();
        if ($pdo instanceof PDO) {
            $like = '%' . $q . '%';
            $st = $pdo->prepare("SELECT p.*, c.name AS category_name FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE p.status='active' AND (p.name LIKE :q OR p.short_desc LIKE :q) ORDER BY p.featured DESC LIMIT 8");
            $st->execute(['q' => $like]); $products = $st->fetchAll() ?: [];
            $st = $pdo->prepare("SELECT * FROM services WHERE status='active' AND (name LIKE :q OR short_desc LIKE :q) ORDER BY featured DESC LIMIT 8");
            $st->execute(['q' => $like]); $services = $st->fetchAll() ?: [];
            $st = $pdo->prepare("SELECT p.*, c.name AS category_name FROM blog_posts p LEFT JOIN blog_categories c ON c.id = p.category_id WHERE p.status='published' AND (p.title LIKE :q OR p.excerpt LIKE :q) ORDER BY p.published_at DESC LIMIT 8");
            $st->execute(['q' => $like]); $posts = $st->fetchAll() ?: [];
            $st = $pdo->prepare("SELECT * FROM faqs WHERE is_active=1 AND (question LIKE :q OR answer LIKE :q) ORDER BY sort_order ASC LIMIT 8");
            $st->execute(['q' => $like]); $faqs = $st->fetchAll() ?: [];
        }
    } catch (Throwable $e) { /* empty state below */ }
}
$total = count($products) + count($services) + count($posts) + count($faqs);
$hl = static function (string $t) use ($q): string {
    $t = e($t);
    if ($q === '') return $t;
    $qq = preg_quote($q, '/');
    return (string)preg_replace('/(' . $qq . ')/i', '<mark>$1</mark>', $t);
};
?>
<section class="section" aria-labelledby="search-title">
  <div class="container" style="max-width:860px">
    <p class="eyebrow">Search</p>
    <h1 class="h-display" id="search-title"><?= $q !== '' ? ('Results for “' . e($q) . '”') : 'Search MEMA' ?></h1>
    <p class="lead">Products, services, resources and FAQs — live from the database.</p>
    <form action="<?= e(mema_url('/search')) ?>" method="get" role="search" style="display:flex;gap:10px;margin-top:18px">
      <label class="sr-only" for="gs-q">Search MEMA</label>
      <input id="gs-q" name="q" type="search" placeholder="Routers, fibre, Lipa, M-Kulima…" value="<?= e($q) ?>" autocomplete="off" style="flex:1;padding:12px 14px;border:1px solid var(--border);border-radius:12px;font:inherit">
      <button class="btn btn--secondary" type="submit"><i data-lucide="search"></i>Search</button>
    </form>
    <?php if ($q !== ''): ?>
      <p class="muted" style="margin-top:12px"><?= (int)$total ?> result<?= $total === 1 ? '' : 's' ?> — <a href="<?= e(mema_url('/search')) ?>">clear</a></p>
    <?php endif; ?>
  </div>
</section>
<?php if ($q !== ''): ?>
<div class="section section--tight" style="padding-top:0"><div class="container" style="max-width:960px;display:flex;flex-direction:column;gap:26px">
  <?php if ($products !== []): ?>
    <section aria-label="Products"><h2 style="font-size:1.15rem;margin:0 0 12px">Products (<?= count($products) ?>)</h2>
      <div class="grid grid--2">
        <?php foreach ($products as $p): ?>
          <article class="card product-card" style="flex-direction:row;display:flex;gap:14px;padding:14px">
            <img src="<?= e(mema_url((string)($p['image'] ?? '/images/vodacom-logo.png'))) ?>" alt="<?= e((string)($p['name'] ?? 'MEMA product')) ?>" loading="lazy" decoding="async" style="width:96px;height:76px;object-fit:cover;border-radius:10px;flex:none" onerror="this.onerror=null;this.src='<?= e(mema_url('/images/vodacom-logo.png')) ?>'">
            <div><h3 style="margin:0 0 4px;font-size:1rem"><a href="<?= e(mema_url('/products/' . (string)$p['slug'])) ?>"><?= $hl((string)$p['name']) ?></a></h3>
            <p class="muted" style="margin:0;font-size:.86rem"><?= $hl(mb_strimwidth((string)($p['short_desc'] ?? ''), 0, 110, '…')) ?></p></div>
          </article>
        <?php endforeach; ?>
      </div>
    </section>
  <?php endif; ?>
  <?php if ($services !== []): ?>
    <section aria-label="Services"><h2 style="font-size:1.15rem;margin:0 0 12px">Services (<?= count($services) ?>)</h2>
      <div class="grid grid--2">
        <?php foreach ($services as $s): ?>
          <article class="card service-card"><h3 style="margin:0 0 6px"><a href="<?= e(mema_url('/services/' . (string)$s['slug'])) ?>"><?= $hl((string)$s['name']) ?></a></h3>
          <p class="muted" style="margin:0 0 10px"><?= $hl(mb_strimwidth((string)($s['short_desc'] ?? ''), 0, 120, '…')) ?></p>
          <a class="btn btn--outline btn--sm" href="<?= e(mema_url('/services/' . (string)$s['slug'])) ?>">Learn More</a></article>
        <?php endforeach; ?>
      </div>
    </section>
  <?php endif; ?>
  <?php if ($posts !== []): ?>
    <section aria-label="Resources"><h2 style="font-size:1.15rem;margin:0 0 12px">Resources (<?= count($posts) ?>)</h2>
      <ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px">
        <?php foreach ($posts as $a): ?>
          <li class="card" style="padding:14px 16px"><a href="<?= e(mema_url('/blog/' . (string)$a['slug'])) ?>" style="font-weight:700;text-decoration:none"><?= $hl((string)$a['title']) ?></a>
          <p class="muted" style="margin:6px 0 0;font-size:.88rem"><?= e((string)($a['category_name'] ?? '')) ?> — <?= $hl(mb_strimwidth((string)($a['excerpt'] ?? ''), 0, 130, '…')) ?></p></li>
        <?php endforeach; ?>
      </ul>
    </section>
  <?php endif; ?>
  <?php if ($faqs !== []): ?>
    <section aria-label="FAQs"><h2 style="font-size:1.15rem;margin:0 0 12px">FAQs (<?= count($faqs) ?>)</h2>
      <div style="display:flex;flex-direction:column;gap:10px">
        <?php foreach ($faqs as $f): ?>
          <details class="card" style="padding:14px 16px"><summary style="font-weight:700;cursor:pointer"><?= $hl((string)$f['question']) ?></summary>
          <p class="muted" style="margin:8px 0 0"><?= $hl((string)$f['answer']) ?> <a href="<?= e(mema_url('/faq')) ?>">More FAQs →</a></p></details>
        <?php endforeach; ?>
      </div>
    </section>
  <?php endif; ?>
  <?php if ($total === 0): ?>
    <div class="card" style="padding:28px;text-align:center">
      <p style="margin:0 0 10px"><strong>Nothing matched “<?= e($q) ?>”.</strong></p>
      <p class="muted" style="margin:0 0 16px">Try “fibre”, “router”, “Lipa” or “M-Kulima” — or talk to us on WhatsApp and we will help.</p>
      <p style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:0">
        <a class="btn btn--primary btn--sm" href="<?= e(mema_url('/solutions')) ?>">Browse solutions</a>
        <a class="btn btn--outline btn--sm" href="<?= e(mema_url('/contact')) ?>">Contact us</a>
      </p>
    </div>
  <?php endif; ?>
</div></div>
<?php else: ?>
<div class="section section--tight" style="padding-top:0"><div class="container" style="max-width:860px">
  <div class="grid grid--3">
    <a class="card service-card" style="text-decoration:none" href="<?= e(mema_url('/solutions')) ?>"><span class="why-ico"><i data-lucide="wifi"></i></span><h3>FWA &amp; Fibre</h3><p class="muted">Routers, SME bundles, VodaFibre tiers.</p></a>
    <a class="card service-card" style="text-decoration:none" href="<?= e(mema_url('/lipa')) ?>"><span class="why-ico"><i data-lucide="wallet"></i></span><h3>Lipa Till</h3><p class="muted">Free registration, number in 24h.</p></a>
    <a class="card service-card" style="text-decoration:none" href="<?= e(mema_url('/m-kulima')) ?>"><span class="why-ico"><i data-lucide="sprout"></i></span><h3>M-Kulima</h3><p class="muted">Farm-gate produce, seasonal pricing.</p></a>
  </div>
</div></div>
<?php endif; ?>
