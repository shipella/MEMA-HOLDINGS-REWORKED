<?php
/**
 * MEMA Holdings — M2M (Machine-to-Machine) business connectivity overview.
 * T6: Machine-to-Machine ONLY — never "month-to-month".
 * DB-driven (products + services + faqs). Price NULL => "Contact us".
 * SEO slugs: /m2m, /m2m/fwa, /m2m/vodafibre, /m2m/sme, /m2m/iot, /m2m/{slug}.
 */

$pdo = function_exists('mema_database_connect') ? mema_database_connect() : null;

$fmtPrice = static function ($price, string $currency = 'TSh'): string {
    if ($price === null || $price === '') return 'Contact us';
    $n = (float) $price;
    if ($n <= 0) return 'TSh 0';
    return e($currency) . ' ' . number_format($n, 0, '.', ',');
};

$fetchByCategory = static function (?PDO $pdo, string $catSlug, int $limit = 50): array {
    if (!$pdo instanceof PDO) return [];
    try {
        $st = $pdo->prepare(
            'SELECT p.*, c.slug AS cat_slug, c.name AS cat_name
             FROM products p LEFT JOIN categories c ON c.id = p.category_id
             WHERE c.slug = :c AND p.status = :s
             ORDER BY p.featured DESC, p.sort_order ASC LIMIT ' . (int) $limit
        );
        $st->execute(['c' => $catSlug, 's' => 'active']);
        return $st->fetchAll() ?: [];
    } catch (Throwable $e) { return []; }
};

$fetchFeatured = static function (?PDO $pdo, int $limit = 8): array {
    if (!$pdo instanceof PDO) return [];
    try {
        $st = $pdo->prepare(
            "SELECT p.*, c.slug AS cat_slug, c.name AS cat_name
             FROM products p LEFT JOIN categories c ON c.id = p.category_id
             WHERE p.status = 'active' AND c.slug IN ('fwa','fibre','sme','m2m')
             ORDER BY p.featured DESC, p.sort_order ASC LIMIT " . (int) $limit
        );
        $st->execute();
        return $st->fetchAll() ?: [];
    } catch (Throwable $e) { return []; }
};

$fetchFaqs = static function (?PDO $pdo): array {
    if (!$pdo instanceof PDO) return [];
    try {
        $st = $pdo->query("SELECT question, answer FROM faqs WHERE is_active = 1 AND category IN ('M2M','Internet','FWA','VodaFibre') ORDER BY sort_order ASC LIMIT 6");
        return $st->fetchAll() ?: [];
    } catch (Throwable $e) { return []; }
};

$counts = [];
foreach (['fwa' => 'fwa', 'fibre' => 'fibre', 'sme' => 'sme', 'm2m' => 'm2m'] as $key => $slug) {
    $counts[$key] = count($fetchByCategory($pdo, $slug, 100));
}
$featured = $fetchFeatured($pdo, 8);
$faqs = $fetchFaqs($pdo);

$badgeClass = static function (?string $b): string {
    $b = strtoupper((string) $b);
    return match ($b) {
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
  <a href="<?= e(mema_url('/solutions')) ?>">Solutions</a> &rsaquo;
  <span aria-current="page">M2M &amp; Internet</span>
</nav>

<section class="section section--tight">
  <div class="container">
    <p class="eyebrow">Machine-to-Machine &middot; Business connectivity</p>
    <h1 class="h-display">M2M is <em>Machine-to-Machine</em> — not month-to-month.</h1>
    <p class="lead">Managed SIMs, routers, fibre and SME bundles that keep your people, shops and machines online across Tanzania. As a Vodacom Business Partner, MEMA supplies the hardware, the plan and the support — one bill, one team.</p>
    <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:20px">
      <a class="btn btn--secondary" href="<?= e(mema_url('/request-service')) ?>"><i data-lucide="wifi"></i>Check availability</a>
      <a class="btn btn--outline" href="<?= e(mema_url('/contact')) ?>"><i data-lucide="phone"></i>Talk to sales</a>
      <a class="btn btn--ghost" href="https://wa.me/255763444442" target="_blank" rel="noopener"><i data-lucide="message-circle"></i>WhatsApp us</a>
    </div>
    <p class="muted" style="margin-top:14px;font-size:.88rem">Coverage checks are free. Share your location and we confirm FWA, VodaFibre or SME options for your premises.</p>
  </div>
</section>

<section class="section--surface" style="padding:clamp(28px,4vw,52px) 0">
  <div class="container">
    <h2 style="margin:0 0 6px">Shop by business need</h2>
    <p class="muted" style="margin:0 0 20px">Four SEO landing pages under <code>/m2m/*</code>. Every price below is read from the catalogue — uncertain prices show <strong>Contact us</strong>.</p>
    <div class="grid grid--4">
      <article class="card product-card">
        <div class="product-card__media"><img src="<?= e(mema_url('/images/GL738.jpeg')) ?>" alt="FWA routers" loading="lazy" onerror="this.onerror=null;this.src='<?= e(mema_url('/images/LOGO.png')) ?>'"></div>
        <div class="product-card__body">
          <span class="<?= e($badgeClass('BUSINESS')) ?>">Business solution</span>
          <h3 class="product-card__name"><a href="<?= e(mema_url('/m2m/fwa')) ?>">FWA — Fixed Wireless Access</a></h3>
          <p class="product-card__meta"><?= (int) ($counts['fwa'] ?? 0) ?> routers &amp; plans in catalogue &middot; 4G/5G, plug-and-play</p>
          <a class="btn btn--outline btn--sm" href="<?= e(mema_url('/m2m/fwa')) ?>">Routers + packages<i data-lucide="arrow-right"></i></a>
        </div>
      </article>
      <article class="card product-card">
        <div class="product-card__media"><img src="<?= e(mema_url('/images/vodacom-logo.png')) ?>" alt="VodaFibre tiers" loading="lazy" onerror="this.onerror=null;this.src='<?= e(mema_url('/images/LOGO.png')) ?>'"></div>
        <div class="product-card__body">
          <span class="<?= e($badgeClass('POPULAR')) ?>">Popular</span>
          <h3 class="product-card__name"><a href="<?= e(mema_url('/m2m/vodafibre')) ?>">VodaFibre — home &amp; office fibre</a></h3>
          <p class="product-card__meta"><?= (int) ($counts['fibre'] ?? 0) ?> tiers &middot; VF30–VF200, free router</p>
          <a class="btn btn--outline btn--sm" href="<?= e(mema_url('/m2m/vodafibre')) ?>">Check fibre coverage<i data-lucide="arrow-right"></i></a>
        </div>
      </article>
      <article class="card product-card">
        <div class="product-card__media"><img src="<?= e(mema_url('/images/SME BUNDLES.png')) ?>" alt="SME bundles" loading="lazy" onerror="this.onerror=null;this.src='<?= e(mema_url('/images/LOGO.png')) ?>'"></div>
        <div class="product-card__body">
          <span class="<?= e($badgeClass('FEATURED')) ?>">For growing teams</span>
          <h3 class="product-card__name"><a href="<?= e(mema_url('/m2m/sme')) ?>">SME Broadband bundles</a></h3>
          <p class="product-card__meta"><?= (int) ($counts['sme'] ?? 0) ?> bundles &middot; 20–100 Mbps unlimited</p>
          <a class="btn btn--outline btn--sm" href="<?= e(mema_url('/m2m/sme')) ?>">Compare SME bundles<i data-lucide="arrow-right"></i></a>
        </div>
      </article>
      <article class="card product-card">
        <div class="product-card__media"><img src="<?= e(mema_url('/images/stock 4G.webp')) ?>" alt="IoT and M2M SIMs" loading="lazy" onerror="this.onerror=null;this.src='<?= e(mema_url('/images/LOGO.png')) ?>'"></div>
        <div class="product-card__body">
          <span class="<?= e($badgeClass('NEW')) ?>">IoT ready</span>
          <h3 class="product-card__name"><a href="<?= e(mema_url('/m2m/iot')) ?>">IoT &amp; M2M SIMs</a></h3>
          <p class="product-card__meta"><?= (int) ($counts['m2m'] ?? 0) ?> packs &middot; managed SIMs, airtime, bulk SMS</p>
          <a class="btn btn--outline btn--sm" href="<?= e(mema_url('/m2m/iot')) ?>">Connect your machines<i data-lucide="arrow-right"></i></a>
        </div>
      </article>
    </div>
  </div>
</section>

<section class="section section--tight">
  <div class="container">
    <h2 style="margin:0 0 6px">Featured business connectivity</h2>
    <p class="muted" style="margin:0 0 20px">Live catalogue. Tap any card for the detail view (<code>/m2m/{slug}</code>) with gallery, benefits and pricing.</p>
    <?php if (empty($featured)): ?>
      <div class="card" style="padding:22px;border:1px solid var(--border);border-radius:14px">
        <p style="margin:0 0 10px"><strong>Catalogue is updating.</strong> Prices are confirmed on request — no guesses.</p>
        <a class="btn btn--secondary" href="<?= e(mema_url('/contact')) ?>">Contact us for today&apos;s price</a>
      </div>
    <?php else: ?>
    <div class="grid grid--4">
      <?php foreach ($featured as $p): ?>
        <?php
          $img = (string) ($p['image'] ?? '/images/LOGO.png');
          $price = $p['price'] ?? null;
          $old = $p['old_price'] ?? null;
          $hasPrice = $price !== null && $price !== '' && (float) $price > 0;
        ?>
        <article class="card product-card">
          <div class="product-card__media">
            <img src="<?= e(mema_url($img)) ?>" alt="<?= e((string) ($p['name'] ?? 'Product')) ?>" loading="lazy" onerror="this.onerror=null;this.src='<?= e(mema_url('/images/LOGO.png')) ?>'">
            <?php if (!empty($p['badge'])): ?><div class="product-card__badges"><span class="<?= e($badgeClass((string) $p['badge'])) ?>"><?= e((string) $p['badge']) ?></span></div><?php endif; ?>
          </div>
          <div class="product-card__body">
            <p class="product-card__meta"><?= e((string) ($p['cat_name'] ?? 'Business')) ?></p>
            <h3 class="product-card__name"><a href="<?= e(mema_url('/m2m/' . (string) ($p['slug'] ?? ''))) ?>"><?= e((string) ($p['name'] ?? '')) ?></a></h3>
            <?php if (!empty($p['short_desc'])): ?><p class="product-card__meta"><?= e((string) $p['short_desc']) ?></p><?php endif; ?>
            <div class="product-card__price">
              <?php if ($hasPrice): ?>
                <span class="price"><?= $fmtPrice($price, (string) ($p['currency'] ?? 'TSh')) ?></span>
                <?php if ($old !== null && (float) $old > (float) $price): ?><span class="price--old"><?= $fmtPrice($old, (string) ($p['currency'] ?? 'TSh')) ?></span><?php endif; ?>
              <?php else: ?>
                <span class="price">Contact us</span>
              <?php endif; ?>
            </div>
            <a class="product-card__cta" href="<?= e(mema_url('/m2m/' . (string) ($p['slug'] ?? ''))) ?>">View detail<span class="arrow"><i data-lucide="arrow-right"></i></span></a>
          </div>
        </article>
      <?php endforeach; ?>
    </div>
    <?php endif; ?>
  </div>
</section>

<?php if (!empty($faqs)): ?>
<section class="section--surface" style="padding:clamp(28px,4vw,52px) 0">
  <div class="container">
    <h2 style="margin:0 0 14px">Business internet — quick answers</h2>
    <div class="grid grid--2">
      <?php foreach ($faqs as $f): ?>
        <details class="card" style="padding:16px 18px;border:1px solid var(--border);border-radius:12px;background:#fff">
          <summary style="font-weight:700;cursor:pointer"><?= e((string) ($f['question'] ?? '')) ?></summary>
          <p class="muted" style="margin:10px 0 0"><?= e((string) ($f['answer'] ?? '')) ?></p>
        </details>
      <?php endforeach; ?>
    </div>
    <p style="margin-top:16px"><a href="<?= e(mema_url('/faq')) ?>">All FAQs &rsaquo;</a></p>
  </div>
</section>
<?php endif; ?>
