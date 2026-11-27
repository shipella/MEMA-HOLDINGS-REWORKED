<?php
/**
 * MEMA Holdings — Article detail (T8).
 * Author/date/image/share/related/SEO. Controller passes $post/$related; view re-queries by $slug.
 */
$slug = trim((string)($slug ?? ''));
$post = $post ?? null;
$related = is_array($related ?? null) ? $related : [];

if (!is_array($post) && $slug !== '' && function_exists('mema_database_connect')) {
    try {
        $pdo = mema_database_connect();
        if ($pdo instanceof PDO) {
            $st = $pdo->prepare(
                "SELECT p.*, c.name AS category_name, c.slug AS category_slug FROM blog_posts p
                 LEFT JOIN blog_categories c ON c.id = p.category_id
                 WHERE p.slug = :s AND p.status = 'published' LIMIT 1"
            );
            $st->execute(['s' => $slug]);
            $post = $st->fetch() ?: null;
            if (is_array($post)) {
                $r = $pdo->prepare(
                    "SELECT p.*, c.name AS category_name FROM blog_posts p
                     LEFT JOIN blog_categories c ON c.id = p.category_id
                     WHERE p.status = 'published' AND p.id <> :id
                     AND (p.category_id = :c OR :c IS NULL)
                     ORDER BY p.published_at DESC LIMIT 3"
                );
                $r->execute(['id' => (int)$post['id'], 'c' => $post['category_id'] ?? null]);
                $related = $r->fetchAll() ?: [];
            }
        }
    } catch (Throwable $e) { /* graceful 404 below */ }
}
$isFound = is_array($post);
$title = $isFound ? (string)($post['title'] ?? $slug) : ($slug !== '' ? ucwords(str_replace(['-', '_'], ' ', $slug)) : 'Article');
$author = $isFound ? trim((string)($post['author'] ?? '')) : '';
$dateRaw = $isFound ? (string)($post['published_at'] ?? ($post['created_at'] ?? '')) : '';
$date = '';
if ($dateRaw !== '') { try { $date = (new DateTime($dateRaw))->format('M j, Y'); } catch (Throwable $e) { $date = ''; } }
$img = $isFound && !empty($post['image']) ? (string)$post['image'] : '/images/office 2.jpeg';
$cat = $isFound ? (string)($post['category_name'] ?? '') : '';
$body = $isFound ? (string)($post['body'] ?? '') : '';
$excerpt = $isFound ? (string)($post['excerpt'] ?? '') : '';
$canon = function_exists('mema_url') ? mema_url('/blog/' . $slug) : ('/blog/' . $slug);
$shareText = rawurlencode($title);
?>
<?php if ($isFound): ?>
<script type="application/ld+json">
<?= json_encode(['@context' => 'https://schema.org', '@type' => 'Article', 'headline' => $title, 'author' => ['@type' => 'Organization', 'name' => $author !== '' ? $author : 'MEMA Holdings'], 'datePublished' => $dateRaw, 'image' => [$img], 'mainEntityOfPage' => $canon], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) ?>
</script>
<?php endif; ?>
<nav class="container" aria-label="Breadcrumb" style="padding-top:18px;font-size:.85rem;color:var(--muted)">
  <a href="<?= e(mema_url('/')) ?>">Home</a> &rsaquo;
  <a href="<?= e(mema_url('/blog')) ?>">Resources</a> &rsaquo;
  <span aria-current="page"><?= e(mb_strimwidth($title, 0, 60, '…')) ?></span>
</nav>
<?php if (!$isFound): ?>
<section class="section"><div class="container" style="max-width:720px;text-align:center">
  <p class="eyebrow">Resources</p>
  <h1 class="h-display">Article not found</h1>
  <p class="lead">We could not verify “<?= e($slug) ?>” in Resources. It may be a draft or a renamed guide.</p>
  <p style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><a class="btn btn--primary" href="<?= e(mema_url('/blog')) ?>">All resources</a><a class="btn btn--outline" href="<?= e(mema_url('/contact')) ?>">Contact us</a></p>
</div></section>
<?php else: ?>
<article class="section section--tight" aria-labelledby="art-title">
  <div class="container" style="max-width:820px">
    <p style="display:flex;gap:10px;align-items:center;margin:0;font-size:.86rem;color:var(--muted)">
      <?php if ($cat !== ''): ?><a class="badge badge--business" style="text-decoration:none" href="<?= e(mema_url('/blog?cat=' . rawurlencode((string)($post['category_slug'] ?? '')))) ?>"><?= e($cat) ?></a><?php endif; ?>
      <?php if ($date !== ''): ?><span><?= e($date) ?></span><?php endif; ?>
      <?php if ($author !== ''): ?><span>· By <?= e($author) ?></span><?php endif; ?>
    </p>
    <h1 class="h-display" id="art-title" style="margin-top:12px"><?= e($title) ?></h1>
    <?php if ($excerpt !== ''): ?><p class="lead"><?= e($excerpt) ?></p><?php endif; ?>
    <div style="border-radius:18px;overflow:hidden;margin:22px 0;background:#111">
      <img src="<?= e(mema_url($img)) ?>" alt="<?= e($title) ?>" fetchpriority="high" decoding="async" style="width:100%;aspect-ratio:16/9;object-fit:cover" onerror="this.onerror=null;this.src='<?= e(mema_url('/images/vodacom-logo.png')) ?>'">
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:22px" aria-label="Share this article">
      <span class="muted" style="font-size:.85rem;align-self:center">Share:</span>
      <a class="btn btn--outline btn--sm" href="https://wa.me/?text=<?= $shareText ?>%20<?= rawurlencode($canon) ?>" target="_blank" rel="noopener"><i data-lucide="message-circle"></i>WhatsApp</a>
      <a class="btn btn--outline btn--sm" href="https://www.facebook.com/sharer/sharer.php?u=<?= rawurlencode($canon) ?>" target="_blank" rel="noopener"><i data-lucide="facebook"></i>Facebook</a>
      <a class="btn btn--outline btn--sm" href="https://x.com/intent/tweet?text=<?= $shareText ?>&amp;url=<?= rawurlencode($canon) ?>" target="_blank" rel="noopener"><i data-lucide="twitter"></i>X</a>
      <button class="btn btn--outline btn--sm" type="button" id="art-copy" data-url="<?= e($canon) ?>"><i data-lucide="link"></i>Copy link</button>
    </div>
    <?php if (trim($body) !== ''): ?>
      <div style="line-height:1.85;color:var(--text-2);font-size:1.02rem"><?= $body /* admin HTML — stored trusted; escaped at write-time */ ?></div>
    <?php else: ?>
      <p style="color:var(--text-2);line-height:1.8"><?= e($excerpt !== '' ? $excerpt : 'Full guide body is being published — Contact us and we will walk you through it today.') ?></p>
    <?php endif; ?>
    <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:28px">
      <a class="btn btn--secondary" href="<?= e(mema_url('/request-service')) ?>">Request Service<i data-lucide="arrow-right"></i></a>
      <a class="btn btn--outline" href="<?= e(mema_url('/contact')) ?>">Contact us</a>
    </div>
  </div>
</article>
<?php if ($related !== []): ?>
<section class="section--surface" style="padding:clamp(28px,4vw,52px) 0" aria-label="Related articles">
  <div class="container">
    <h2 style="margin:0 0 16px">Related guides</h2>
    <div class="grid grid--3">
      <?php foreach ($related as $rel): ?>
        <article class="card product-card">
          <div class="product-card__media"><img src="<?= e(mema_url((string)($rel['image'] ?? '/images/office 2.jpeg'))) ?>" alt="<?= e((string)$rel['title']) ?>" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='<?= e(mema_url('/images/vodacom-logo.png')) ?>'"></div>
          <div class="product-card__body">
            <?php if (!empty($rel['category_name'])): ?><p class="blog-card__meta" style="font-size:.82rem;color:var(--muted);margin:0 0 6px"><?= e((string)$rel['category_name']) ?></p><?php endif; ?>
            <h3 class="product-card__name"><a href="<?= e(mema_url('/blog/' . (string)$rel['slug'])) ?>"><?= e((string)$rel['title']) ?></a></h3>
            <div class="product-card__cta"><a class="service-card__link" href="<?= e(mema_url('/blog/' . (string)$rel['slug'])) ?>">Read More<i data-lucide="arrow-right"></i></a></div>
          </div>
        </article>
      <?php endforeach; ?>
    </div>
  </div>
</section>
<?php endif; ?>
<script>
(function(){var b=document.getElementById('art-copy');if(!b)return;b.addEventListener('click',function(){var u=b.getAttribute('data-url');if(navigator.clipboard&&u){navigator.clipboard.writeText(u).then(function(){b.innerHTML='Copied ✓'}).catch(function(){b.innerHTML='Copy failed'})}else{b.innerHTML='Copy failed'}})})();
</script>
<?php endif; ?>
