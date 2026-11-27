<?php
/**
 * MEMA Holdings — Lipa na M-Pesa hub (T7).
 * DB-driven: service `lipa-onboarding` + features, product
 * `lipa-mpesa-till-free-reg`. Static copy mirrors seeds.sql so the
 * page stays truthful when the DB is down (Contact us fallback).
 * All dynamic output via e(). No invented pricing or stats.
 */

$lipaService = null;
$lipaFeatures = [];
$lipaProduct = null;
$dbDown = false;

try {
    $cfg = $GLOBALS['memaConfig'] ?? [];
    $pdo = function_exists('mema_pdo') ? mema_pdo($cfg) : null;
    if ($pdo instanceof PDO) {
        if (class_exists(\Mema\Models\Service::class)) {
            $svc = new \Mema\Models\Service($pdo);
            $found = $svc->findBySlug('lipa-onboarding');
            if (is_array($found)) {
                $lipaService = $found;
                $lipaFeatures = is_array($found['features'] ?? null) ? $found['features'] : [];
            }
        }
        if (class_exists(\Mema\Models\Product::class)) {
            $prod = new \Mema\Models\Product($pdo);
            $row = $prod->findBySlug('lipa-mpesa-till-free-reg');
            if (is_array($row)) {
                $lipaProduct = $row;
            }
        }
    } else {
        $dbDown = true;
    }
} catch (Throwable $e) {
    error_log('[MEMA][Lipa] catalogue read failed: ' . $e->getMessage());
    $dbDown = true;
    $lipaService = null;
    $lipaFeatures = [];
    $lipaProduct = null;
}

// Trust bullets: DB features first, static seed copy as fallback.
$trustBullets = [];
foreach ($lipaFeatures as $f) {
    $t = trim((string) ($f['title'] ?? ''));
    if ($t !== '') {
        $trustBullets[] = $t;
    }
}
if ($trustBullets === []) {
    $trustBullets = ['Till in 24h', 'QR stand included', 'Free registration'];
}
$trustBullets = array_slice($trustBullets, 0, 3);

// Offer line: price 0.00 = verified free registration (never "Contact us" for Lipa).
$offerPriceLabel = 'Free registration';
$offerBadge = null;
if (is_array($lipaProduct)) {
    if (array_key_exists('price', $lipaProduct) && $lipaProduct['price'] !== null) {
        if ((float) $lipaProduct['price'] === 0.0) {
            $offerPriceLabel = 'Free registration';
        } else {
            $offerPriceLabel = 'TSh ' . number_format((float) $lipaProduct['price'], 0, '.', ',');
        }
    }
    $offerBadge = $lipaProduct['badge'] ?? null;
}
$offerName = is_array($lipaProduct) && !empty($lipaProduct['name'])
    ? (string) $lipaProduct['name']
    : 'Lipa na M-Pesa Till Free Registration';
$offerDesc = is_array($lipaProduct) && !empty($lipaProduct['short_desc'])
    ? (string) $lipaProduct['short_desc']
    : 'Free Till registration, number in 24h, QR stand included.';

$contactUrl = mema_url('/contact');
$registerUrl = mema_url('/lipa/register');
$whatsapp = preg_replace('/\D+/', '', (string) ($GLOBALS['memaConfig']['SHOP_WHATSAPP'] ?? '255763444442')) ?: '255763444442';
?>
<style>
  .lipa-hero { position: relative; overflow: hidden; border-radius: 0 0 var(--radius-xl) var(--radius-xl); background: var(--surface-ink); color: #fff; }
  .lipa-hero__inner { position: relative; z-index: 2; display: grid; grid-template-columns: 1.05fr .95fr; gap: 40px; align-items: center; padding: clamp(56px, 7vw, 104px) 0; }
  .lipa-hero__overlay { position: absolute; inset: 0; background: linear-gradient(100deg, rgba(10,10,10,.9) 0%, rgba(10,10,10,.62) 45%, rgba(122,0,0,.3) 78%, rgba(230,0,0,.18) 100%); }
  .lipa-visual { position: relative; min-height: 340px; display: flex; align-items: center; justify-content: center; }
  .till-card { position: relative; width: min(340px, 86%); background: linear-gradient(150deg, #1c1c1c 0%, #3a0505 60%, #7a0000 100%); border: 1px solid rgba(255,255,255,.16); border-radius: 20px; padding: 26px 24px; box-shadow: var(--shadow-red-glow-lg); animation: till-float 5.2s ease-in-out infinite; }
  .till-card__row { display: flex; align-items: center; justify-content: space-between; }
  .till-card__till { font-family: var(--font-mono); letter-spacing: .12em; font-size: 1.05rem; font-weight: 700; }
  .till-card__qr { width: 84px; height: 84px; border-radius: 12px; background: repeating-linear-gradient(45deg, #fff 0 6px, #111 6px 12px); border: 6px solid #fff; }
  .till-pill { display: inline-flex; align-items: center; gap: 6px; font-size: .72rem; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; background: rgba(255,255,255,.14); border: 1px solid rgba(255,255,255,.2); padding: 5px 11px; border-radius: 999px; }
  .pulse-ring { position: absolute; width: 300px; height: 300px; border-radius: 50%; border: 2px solid rgba(230,0,0,.4); animation: ring-ping 2.8s ease-out infinite; pointer-events: none; }
  .coin { position: absolute; display: inline-flex; align-items: center; justify-content: center; width: 52px; height: 52px; border-radius: 50%; background: #fff; color: #7a0000; box-shadow: var(--shadow-md); animation: till-float 4.2s ease-in-out infinite; }
  .coin .lucide { width: 24px; height: 24px; }
  .coin--1 { top: 6%; left: 8%; animation-delay: -.8s; }
  .coin--2 { bottom: 10%; right: 6%; animation-delay: -2.1s; }
  @keyframes till-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-12px); } }
  @keyframes ring-ping { 0% { transform: scale(.72); opacity: .9; } 100% { transform: scale(1.12); opacity: 0; } }
  @media (max-width: 1020px) { .lipa-hero__inner { grid-template-columns: 1fr; } .lipa-visual { min-height: 300px; } }
  @media (prefers-reduced-motion: reduce) { .till-card, .pulse-ring, .coin { animation: none !important; } }
</style>

<section class="lipa-hero" aria-labelledby="lipa-title">
  <div class="lipa-hero__overlay" aria-hidden="true"></div>
  <div class="container lipa-hero__inner">
    <div>
      <p class="eyebrow" style="color:#ffb4b4">Lipa na M-Pesa · Vodacom Business Partner</p>
      <h1 class="h-display" id="lipa-title" style="color:#fff">Grow Your Business <em style="color:#ff4d4d">With Lipa</em></h1>
      <p class="lead" style="color:#d9d9d9">
        <?php if (is_array($lipaService) && !empty($lipaService['description'])): ?>
          <?= e((string) $lipaService['description']) ?>
        <?php else: ?>
          Free Lipa na M-Pesa Till registration for shops, salons and restaurants. Get paid straight to M-Pesa — Till number within 24 hours, QR stand included.
        <?php endif; ?>
      </p>
      <p style="display:flex;gap:12px;flex-wrap:wrap;margin:26px 0 22px">
        <a class="btn btn--secondary btn--lg" href="<?= e($registerUrl) ?>">Become Lipa Merchant<i data-lucide="arrow-right"></i></a>
        <a class="btn btn--light btn--lg" href="<?= e($contactUrl) ?>">Contact us</a>
      </p>
      <ul style="list-style:none;margin:0;padding:0;display:flex;gap:10px;flex-wrap:wrap">
        <?php foreach ($trustBullets as $b): ?>
          <li style="display:inline-flex;align-items:center;gap:7px;font-size:.86rem;color:#e8e8e8;border:1px solid rgba(255,255,255,.2);border-radius:999px;padding:7px 13px;background:rgba(255,255,255,.06)">
            <i data-lucide="badge-check" style="width:15px;height:15px;color:#4ade80"></i><?= e($b) ?>
          </li>
        <?php endforeach; ?>
      </ul>
      <?php if ($dbDown): ?>
        <p class="muted" style="color:#bdbdbd;font-size:.85rem;margin-top:14px">Live Till details are offline right now — <a href="<?= e($contactUrl) ?>" style="color:#fff">contact us</a> and we confirm within 1 business day.</p>
      <?php endif; ?>
    </div>
    <div class="lipa-visual" aria-hidden="true">
      <span class="pulse-ring"></span>
      <div class="till-card">
        <div class="till-card__row" style="margin-bottom:16px">
          <span class="till-pill"><i data-lucide="smartphone" style="width:13px;height:13px"></i>Lipa na M-Pesa</span>
          <?php if (!empty($offerBadge)): ?>
            <span class="badge badge--promotion"><?= e((string) $offerBadge) ?></span>
          <?php endif; ?>
        </div>
        <p style="margin:0 0 4px;font-size:.78rem;letter-spacing:.14em;text-transform:uppercase;color:#ffb4b4">Merchant Till</p>
        <p class="till-card__till">TILL ···· ··24H</p>
        <div class="till-card__row" style="margin-top:18px">
          <div>
            <p style="margin:0;font-weight:800;font-size:1.05rem"><?= e($offerPriceLabel) ?></p>
            <p style="margin:2px 0 0;font-size:.82rem;color:#d9d9d9">QR stand included</p>
          </div>
          <span class="till-card__qr" title="QR stand"></span>
        </div>
      </div>
      <span class="coin coin--1"><i data-lucide="wallet"></i></span>
      <span class="coin coin--2"><i data-lucide="coins"></i></span>
    </div>
  </div>
</section>

<section class="section" aria-labelledby="lipa-pillars">
  <div class="container">
    <p class="eyebrow">What Lipa gives you</p>
    <h2 class="h-display" id="lipa-pillars" style="font-size:var(--text-3xl)">Everything to get paid, in one Till</h2>
    <div class="grid grid--3" style="margin-top:26px">
      <article class="card service-card">
        <span class="service-card__icon"><i data-lucide="store"></i></span>
        <h3>Merchant registration</h3>
        <p>Free Till registration with guided onboarding. Share your business details and we issue your Till number within 24 hours.</p>
        <a class="service-card__link" href="<?= e($registerUrl) ?>">Start registration<i data-lucide="arrow-right"></i></a>
      </article>
      <article class="card service-card">
        <span class="service-card__icon"><i data-lucide="smartphone"></i></span>
        <h3>Digital payments</h3>
        <p>Customers pay straight to your M-Pesa from any phone. No hardware to buy, no monthly fee to start.</p>
        <a class="service-card__link" href="<?= e($contactUrl) ?>">Contact us<i data-lucide="arrow-right"></i></a>
      </article>
      <article class="card service-card">
        <span class="service-card__icon"><i data-lucide="inbox"></i></span>
        <h3>Collection</h3>
        <p>Counter QR stand included with every Till, so walk-in customers can scan and pay in seconds.</p>
        <a class="service-card__link" href="<?= e($contactUrl) ?>">Contact us<i data-lucide="arrow-right"></i></a>
      </article>
      <article class="card service-card">
        <span class="service-card__icon"><i data-lucide="receipt"></i></span>
        <h3>Transactions</h3>
        <p>Every customer payment lands in your M-Pesa with a confirmation message you can reconcile at close of day.</p>
        <a class="service-card__link" href="<?= e($contactUrl) ?>">Contact us<i data-lucide="arrow-right"></i></a>
      </article>
      <article class="card service-card">
        <span class="service-card__icon"><i data-lucide="life-buoy"></i></span>
        <h3>Support</h3>
        <p>MEMA onboarding help plus WhatsApp sales on <a href="https://wa.me/<?= e($whatsapp) ?>" rel="noopener" target="_blank"><?= e($whatsapp) ?></a>. We reply within 1 business day.</p>
        <a class="service-card__link" href="<?= e($contactUrl) ?>">Talk to support<i data-lucide="arrow-right"></i></a>
      </article>
      <article class="card service-card" style="border-color:rgba(230,0,0,.35)">
        <span class="service-card__icon"><i data-lucide="badge-check"></i></span>
        <h3><?= e($offerName) ?></h3>
        <p><?= e($offerDesc) ?> <strong><?= e($offerPriceLabel) ?></strong>.</p>
        <a class="service-card__link" href="<?= e($registerUrl) ?>" style="color:var(--primary-red)">Become Lipa Merchant<i data-lucide="arrow-right"></i></a>
      </article>
    </div>
  </div>
</section>

<section class="section section--surface" aria-labelledby="lipa-steps">
  <div class="container">
    <p class="eyebrow">How it works</p>
    <h2 class="h-display" id="lipa-steps" style="font-size:var(--text-3xl)">Till in 24 hours, in 3 steps</h2>
    <ol style="display:grid;grid-template-columns:repeat(3,1fr);gap:22px;list-style:none;margin:26px 0 0;padding:0" class="grid grid--3">
      <li class="card" style="padding:24px"><strong>1 · Register</strong><p class="muted" style="margin:8px 0 0">Tell us your business name, owner, phone and location on the merchant form.</p></li>
      <li class="card" style="padding:24px"><strong>2 · Get your Till</strong><p class="muted" style="margin:8px 0 0">We issue your Till number within 24 hours with a counter QR stand.</p></li>
      <li class="card" style="padding:24px"><strong>3 · Get paid</strong><p class="muted" style="margin:8px 0 0">Customers scan or enter your Till and you receive M-Pesa instantly.</p></li>
    </ol>
    <p style="display:flex;gap:12px;flex-wrap:wrap;margin-top:26px">
      <a class="btn btn--primary" href="<?= e($registerUrl) ?>">Become Lipa Merchant<i data-lucide="arrow-right"></i></a>
      <a class="btn btn--outline" href="<?= e($contactUrl) ?>">Contact us</a>
    </p>
  </div>
</section>
