<?php
/**
 * MEMA Holdings — Resources / Blog index (T8).
 * Categories + featured + cards (image/category/date/title/excerpt/Read More) + search + pagination.
 * Controller passes $posts/$categories/$featured/$q/$cat/$page/$pages/$total; view re-queries as fallback.
 */
$q = trim((string)($q ?? ''));
$cat = trim((string)($cat ?? ''));
$page = max(1, (int)($page ?? 1));
$posts = is_array($posts ?? null) ? $posts : [];
$categories = is_array($categories ?? null) ? $categories : [];
$featured = is_array($featured ?? null) ? $featured : [];
$pages = max(1, (int)($pages ?? 1));
$total = (int)($total ?? count($posts));

if (($posts === [] || $categories === []) && function_exists('mema_database_connect')) {
    try {
        $pdo = mema_database_connect();
        if ($pdo instanceof PDO) {
            if ($categories === []) {
                $c = $pdo->query('SELECT * FROM blog_categories ORDER BY name ASC');
                $categories = $c ? ($c->fetchAll() ?: []) : [];
            }
            if ($featured === [] && $q === '' && $cat === '' && $page === 1) {
                $f = $pdo->query("SELECT p.*, c.name AS category_name, c.slug AS category_slug FROM blog_posts p LEFT JOIN blog_categories c ON c.id = p.category_id WHERE p.status = 'published' AND p.featured = 1 ORDER BY p.published_at DESC LIMIT 1");
                $featured = $f ? ($f->fetchAll() ?: []) : [];
            }
            if ($posts === []) {
                $perPage = 9; $offset = ($page - 1) * $perPage;
                $where = ["p.status = 'published'"]; $params = [];
                if ($cat !== '') { $where[] = 'c.slug = :cat'; $params['cat'] = $cat; }
                if ($q !== '') { $where[] = '(p.title LIKE :q OR p.excerpt LIKE :q OR p.body LIKE :q)'; $params['q'] = '%' . $q . '%'; }
                $st = $pdo->prepare(
                    'SELECT p.*, c.name AS category_name, c.slug AS category_slug FROM blog_posts p
                     LEFT JOIN blog_categories c ON c.id = p.category_id WHERE ' . implode(' AND ', $where) .
                    ' ORDER BY p.featured DESC, p.published_at DESC LIMIT ' . $perPage . ' OFFSET ' . $offset
                );
                $st->execute($params);
                $posts = $st->fetchAll() ?: [];
                $cs = $pdo->prepare('SELECT COUNT(*) AS n FROM blog_posts p LEFT JOIN blog_categories c ON c.id = p.category_id WHERE ' . implode(' AND ', $where));
                $cs->execute($params);
                $total = (int)(($cs->fetch() ?: [])['n'] ?? count($posts));
                $pages = max(1, (int)ceil($total / $perPage));
            }
        }
    } catch (Throwable $e) { /* graceful empty state below */ }
}
$feat = $featured[0] ?? null;
$qs = static function (array $over = []) use ($q, $cat): string {
    $p = [];
    if (trim($q) !== '' || isset($over['q'])) $p['q'] = $over['q'] ?? $q;
    if (trim($cat) !== '' || isset($over['cat'])) {
        $c = $over['cat'] ?? $cat;
        if ($c !== '') $p['cat'] = $c;
    }
    if (isset($over['page'])) $p['page'] = (int)$over['page'];
    $s = http_build_query(array_filter($p, static fn($v) => $v !== '' && $v !== null));
    return $s !== '' ? ('?' . $s) : '';
};
$fmtDate = static function ($d): string {
    if ($d === null || $d === '') return '';
    try { return (new DateTime((string)$d))->format('M j, Y'); } catch (Throwable $e) { return ''; }
};
?>
<section class="section" aria-labelledby="blog-title">
  <div class="container">
    <p class="eyebrow">Resources</p>
    <h1 class="h-display" id="blog-title">Learn &amp; grow</h1>
    <p class="lead">Guides for FWA, VodaFibre, SME, M2M, Lipa Till and M-Kulima — priced from the database, Contact us where seasonal.</p>
    <form action="<?= e(mema_url('/blog')) ?>" method="get" role="search" style="display:flex;gap:10px;margin-top:18px;max-width:520px">
      <label class="sr-only" for="blog-q">Search resources</label>
      <input id="blog-q" name="q" type="search" placeholder="Search guides…" value="<?= e($q) ?>" autocomplete="off" style="flex:1;padding:12px 14px;border:1px solid var(--border);border-radius:12px;font:inherit">
      <?php if ($cat !== ''): ?><input type="hidden" name="cat" value="<?= e($cat) ?>"><?php endif; ?>
      <button class="btn btn--secondary" type="submit"><i data-lucide="search"></i>Search</button>
    </form>
    <?php if ($categories !== []): ?>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px" aria-label="Categories">
        <a class="btn btn--sm <?= $cat === '' ? 'btn--primary' : 'btn--outline' ?>" href="<?= e(mema_url('/blog' . $qs(['cat' => '', 'page' => 1]))) ?>">All</a>
        <?php foreach ($categories as $c): ?>
          <a class="btn btn--sm <?= $cat === (string)$c['slug'] ? 'btn--primary' : 'btn--outline' ?>" href="<?= e(mema_url('/blog' . $qs(['cat' => (string)$c['slug'], 'page' => 1]))) ?>"><?= e((string)$c['name']) ?></a>
        <?php endforeach; ?>
      </div>
    <?php endif; ?>
    <?php if ($q !== ''): ?><p class="muted" style="margin-top:12px"><?= (int)$total ?> result<?= $total === 1 ? '' : 's' ?> for “<?= e($q) ?>” — <a href="<?= e(mema_url('/blog')) ?>">clear</a></p><?php endif; ?>
  </div>
</section>
<?php if ($feat && $page === 1 && $q === '' && $cat === ''): ?>
<section class="section section--tight" aria-label="Featured article" style="padding-top:0">
  <div class="container">
    <article class="card" style="display:grid;grid-template-columns:1.05fr .95fr;gap:0;overflow:hidden;padding:0">
      <div style="min-height:280px;background:#111"><img src="<?= e(mema_url((string)($feat['image'] ?? '/images/office 2.jpeg'))) ?>" alt="<?= e((string)$feat['title']) ?>" fetchpriority="high" decoding="async" style="width:100%;height:100%;object-fit:cover" onerror="this.onerror=null;this.src='<?= e(mema_url('/images/vodacom-logo.png')) ?>'"></div>
      <div style="padding:clamp(22px,3vw,36px)">
        <p style="display:flex;gap:10px;align-items:center;margin:0;font-size:.84rem;color:var(--muted)">
          <span class="badge badge--featured">Featured</span>
          <?php if (!empty($feat['category_name'])): ?><span><?= e((string)$feat['category_name']) ?></span><?php endif; ?>
          <?php if (!empty($feat['published_at'])): ?><span>· <?= e($fmtDate($feat['published_at'])) ?></span><?php endif; ?>
        </p>
        <h2 style="font-family:var(--font-display);font-size:clamp(1.4rem,2.6vw,2rem);margin:12px 0 8px"><a href="<?= e(mema_url('/blog/' . (string)$feat['slug'])) ?>" style="text-decoration:none;color:inherit"><?= e((string)$feat['title']) ?></a></h2>
        <?php if (!empty($feat['excerpt'])): ?><p style="color:var(--text-2)"><?= e((string)$feat['excerpt']) ?></p><?php endif; ?>
        <a class="btn btn--secondary btn--sm" href="<?= e(mema_url('/blog/' . (string)$feat['slug'])) ?>">Read More<i data-lucide="arrow-right"></i></a>
      </div>
    </article>
  </div>
</section>
<?php endif; ?>
<section class="section section--tight" aria-label="Articles" style="padding-top:0">
  <div class="container">
    <?php if ($posts !== []): ?>
      <div class="grid grid--3">
        <?php foreach ($posts as $post): ?>
          <article class="card product-card">
            <div class="product-card__media"><img src="<?= e(mema_url((string)($post['image'] ?? '/images/office 2.jpeg'))) ?>" alt="<?= e((string)$post['title']) ?>" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='<?= e(mema_url('/images/vodacom-logo.png')) ?>'"></div>
            <div class="product-card__body">
              <p class="blog-card__meta" style="font-size:.82rem;color:var(--muted);margin:0 0 6px">
                <?php if (!empty($post['category_name'])): ?><?= e((string)$post['category_name']) ?> ·<?php endif; ?>
                <?= e($fmtDate($post['published_at'] ?? '')) ?>
              </p>
              <h3 class="product-card__name"><a href="<?= e(mema_url('/blog/' . (string)$post['slug'])) ?>"><?= e((string)$post['title']) ?></a></h3>
              <?php if (!empty($post['excerpt'])): ?><p class="product-card__meta"><?= e(mb_strimwidth((string)$post['excerpt'], 0, 140, '…')) ?></p><?php endif; ?>
              <div class="product-card__cta"><a class="service-card__link" href="<?= e(mema_url('/blog/' . (string)$post['slug'])) ?>">Read More<i data-lucide="arrow-right"></i></a></div>
            </div>
          </article>
        <?php endforeach; ?>
      </div>
      <?php if ($pages > 1): ?>
        <nav aria-label="Pagination" style="display:flex;gap:8px;justify-content:center;margin-top:26px;flex-wrap:wrap">
          <?php if ($page > 1): ?><a class="btn btn--outline btn--sm" href="<?= e(mema_url('/blog' . $qs(['page' => $page - 1]))) ?>">← Prev</a><?php endif; ?>
          <?php for ($i = 1; $i <= $pages; $i++): ?>
            <?php if ($i === $page): ?><span class="btn btn--primary btn--sm" aria-current="page"><?= (int)$i ?></span>
            <?php else: ?><a class="btn btn--outline btn--sm" href="<?= e(mema_url('/blog' . $qs(['page' => $i]))) ?>"><?= (int)$i ?></a><?php endif; ?>
          <?php endfor; ?>
          <?php if ($page < $pages): ?><a class="btn btn--outline btn--sm" href="<?= e(mema_url('/blog' . $qs(['page' => $page + 1]))) ?>">Next →</a><?php endif; ?>
        </nav>
      <?php endif; ?>
    <?php else: ?>
      <div class="card" style="padding:28px;text-align:center">
        <p style="margin:0 0 10px"><strong>No guides found<?= $q !== '' ? (' for “' . e($q) . '”') : '' ?>.</strong></p>
        <p class="muted" style="margin:0 0 16px">Try a different term, or talk to us and we will point you to the right guide.</p>
        <p style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:0">
          <a class="btn btn--outline btn--sm" href="<?= e(mema_url('/blog')) ?>">All resources</a>
          <a class="btn btn--primary btn--sm" href="<?= e(mema_url('/contact')) ?>">Contact us</a>
        </p>
      </div>
    <?php endif; ?>
  </div>
</section>
