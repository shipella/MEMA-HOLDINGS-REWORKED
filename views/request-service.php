<?php
/**
 * MEMA Holdings — Request a service (T8).
 * Fields: Name/Company/Phone/Email/Location/Service/Message
 * → service_requests + leads (source WEBSITE), PRG thank-you.
 * Controller passes $services/$preselect/$sent/$errors/$old; view re-queries services as fallback.
 */
$sent = !empty($sent);
$errors = is_array($errors ?? null) ? $errors : [];
$old = is_array($old ?? null) ? $old : [];
$services = is_array($services ?? null) ? $services : [];
$preselect = trim((string)($preselect ?? ($old['service'] ?? '')));

if ($services === [] && function_exists('mema_database_connect')) {
    try {
        $pdo = mema_database_connect();
        if ($pdo instanceof PDO) {
            $st = $pdo->query("SELECT slug, name FROM services WHERE status = 'active' ORDER BY sort_order ASC LIMIT 40");
            $services = $st ? ($st->fetchAll() ?: []) : [];
        }
    } catch (Throwable $e) { /* fallback options below */ }
}
$val = static fn(string $k) => (string)($old[$k] ?? '');
$err = static fn(string $k) => (string)($errors[$k] ?? '');
$svcOptions = [];
foreach ($services as $s) {
    if (isset($s['slug'])) $svcOptions[(string)$s['slug']] = (string)($s['name'] ?? $s['slug']);
}
if ($svcOptions === []) {
    $svcOptions = [
        'fwa-home' => 'FWA / Home internet', 'sme-business' => 'SME / Business',
        'm2m' => 'M2M', 'lipa-onboarding' => 'Lipa Till',
        'm-kulima-trade' => 'M-Kulima', 'vodafibre' => 'VodaFibre',
    ];
}
/* Keep preselect visible even when slug is a product/package code. */
if ($preselect !== '' && !isset($svcOptions[$preselect])) {
    $svcOptions = [$preselect => ucwords(str_replace(['-', '_'], ' ', $preselect))] + $svcOptions;
}
$wa = preg_replace('/\D+/', '', (string)($GLOBALS['memaConfig']['SHOP_WHATSAPP'] ?? '255763444442')) ?: '255763444442';
?>
<section class="section" aria-labelledby="rs-title">
  <div class="container" style="max-width:1020px">
    <p class="eyebrow">Request a service</p>
    <h1 class="h-display" id="rs-title">Tell us what you need</h1>
    <p class="lead">Site survey, fibre install, Lipa onboarding, M-Kulima. We reply within 1 business day. Prefer chat? <a href="https://wa.me/<?= e($wa) ?>" rel="noopener" target="_blank">WhatsApp us</a>.</p>

    <?php if ($sent): ?>
      <div class="card" role="status" style="margin-top:26px;padding:28px;border-color:#15803d">
        <p style="display:flex;align-items:center;gap:9px;font-weight:800;margin:0"><i data-lucide="badge-check" style="width:20px;height:20px;color:#15803d"></i>Thanks — we received your request.</p>
        <p class="muted" style="margin:10px 0 18px">Our team confirms coverage and scope within 1 business day. Keep your phone nearby — we may call or WhatsApp you.</p>
        <p style="display:flex;gap:12px;flex-wrap:wrap;margin:0">
          <a class="btn btn--primary" href="<?= e(mema_url('/solutions')) ?>">Browse solutions</a>
          <a class="btn btn--outline" href="<?= e(mema_url('/contact')) ?>">Contact us</a>
        </p>
      </div>
    <?php else: ?>
      <?php if ($errors !== []): ?>
        <div class="card" role="alert" style="margin-top:26px;padding:20px 22px;border-color:var(--primary-red);background:var(--primary-red-soft)">
          <strong>Please fix <?= e((string)count($errors)) ?> field<?= count($errors) === 1 ? '' : 's' ?>:</strong>
          <ul style="margin:10px 0 0;padding-left:20px">
            <?php foreach ($errors as $field => $msg): ?><li><strong><?= e((string)$field) ?>:</strong> <?= e((string)$msg) ?></li><?php endforeach; ?>
          </ul>
        </div>
      <?php endif; ?>
      <div class="grid grid--2" style="margin-top:26px;align-items:start">
        <form class="card" method="post" action="<?= e(mema_url('/request-service')) ?>" novalidate style="padding:28px">
          <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>">
          <input type="hidden" name="source" value="WEBSITE">
          <div class="form-row">
            <div class="form-control"><label for="rs-name">Name *</label><input id="rs-name" name="name" required maxlength="150" autocomplete="name" placeholder="e.g. Asha Juma" value="<?= e($val('name')) ?>"><?php if ($err('Name') !== ''): ?><span class="error"><?= e($err('Name')) ?></span><?php endif; ?></div>
            <div class="form-control"><label for="rs-company">Company</label><input id="rs-company" name="company" maxlength="191" autocomplete="organization" placeholder="Business / org (optional)" value="<?= e($val('company')) ?>"></div>
          </div>
          <div class="form-row">
            <div class="form-control"><label for="rs-phone">Phone *</label><input id="rs-phone" name="phone" required maxlength="30" inputmode="tel" autocomplete="tel" placeholder="0754…" value="<?= e($val('phone')) ?>"><?php if ($err('Phone') !== ''): ?><span class="error"><?= e($err('Phone')) ?></span><?php endif; ?><span class="hint">07… / 255… — we call or WhatsApp back.</span></div>
            <div class="form-control"><label for="rs-email">Email</label><input id="rs-email" name="email" type="email" maxlength="191" autocomplete="email" placeholder="you@example.com (optional)" value="<?= e($val('email')) ?>"><?php if ($err('Email') !== ''): ?><span class="error"><?= e($err('Email')) ?></span><?php endif; ?></div>
          </div>
          <div class="form-control"><label for="rs-location">Location</label><input id="rs-location" name="location" maxlength="255" autocomplete="address-level2" placeholder="e.g. Goba, Dar es Salaam" value="<?= e($val('location')) ?>"></div>
          <div class="form-control"><label for="rs-service">Service *</label>
            <select id="rs-service" name="service" required>
              <option value="">Select…</option>
              <?php foreach ($svcOptions as $slugOpt => $label): ?>
                <option value="<?= e($slugOpt) ?>"<?= ($val('service') !== '' ? $val('service') : $preselect) === $slugOpt ? ' selected' : '' ?>><?= e($label) ?></option>
              <?php endforeach; ?>
            </select>
            <?php if ($err('Service') !== ''): ?><span class="error"><?= e($err('Service')) ?></span><?php endif; ?>
          </div>
          <div class="form-control"><label for="rs-msg">Message</label><textarea id="rs-msg" name="message" maxlength="5000" rows="4" placeholder="Need, timeline, premises… (optional)"><?= e($val('message')) ?></textarea><?php if ($err('Message') !== ''): ?><span class="error"><?= e($err('Message')) ?></span><?php endif; ?></div>
          <button class="btn btn--secondary btn--block btn--lg" type="submit">Request Service<i data-lucide="arrow-right"></i></button>
          <p class="muted" style="font-size:.83rem;margin:12px 0 0">Saved as source WEBSITE. No payment now — we confirm scope first. Trouble? <a href="<?= e(mema_url('/contact')) ?>">Contact us</a>.</p>
        </form>
        <aside class="card" style="padding:28px;background:var(--surface-ink);color:#fff;border-color:#111">
          <p class="eyebrow" style="color:#ffb4b4">What happens next</p>
          <h2 style="font-family:var(--font-display);margin:0 0 12px;font-size:1.3rem">Reply in 1 business day</h2>
          <ul style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:10px;color:#d9d9d9;font-size:.94rem">
            <li>We confirm coverage for your location (free check).</li>
            <li>We recommend the right package — no overselling.</li>
            <li>Pay via M-Pesa only on confirmation.</li>
          </ul>
          <p style="display:flex;gap:10px;flex-wrap:wrap;margin:20px 0 0">
            <a class="btn btn--light btn--sm" href="https://wa.me/<?= e($wa) ?>" rel="noopener" target="_blank"><i data-lucide="message-circle"></i>WhatsApp us</a>
            <a class="btn btn--sm" href="<?= e(mema_url('/contact')) ?>" style="border:1px solid rgba(255,255,255,.3);color:#fff">Contact us</a>
          </p>
        </aside>
      </div>
    <?php endif; ?>
  </div>
</section>
