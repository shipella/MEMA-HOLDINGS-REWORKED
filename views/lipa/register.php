<?php
/**
 * MEMA Holdings — Become Lipa Merchant (T7).
 * Journey form → POST /lipa/register → leads (source WEBSITE).
 * Fields: Business Name / Owner / Phone / Business Type / Location /
 * Expected Transactions / Preferred Contact. All output via e().
 * $sent, $errors, $old are supplied by VerticalController on PRG/error.
 */

$sent = !empty($sent);
$errors = is_array($errors ?? null) ? $errors : [];
$old = is_array($old ?? null) ? $old : [];

$val = static function (string $k) use ($old): string {
    return (string) ($old[$k] ?? '');
};

$contactUrl = mema_url('/contact');
$lipaUrl = mema_url('/lipa');
$postUrl = mema_url('/lipa/register');
$whatsapp = preg_replace('/\D+/', '', (string) ($GLOBALS['memaConfig']['SHOP_WHATSAPP'] ?? '255763444442')) ?: '255763444442';

$bizTypes = ['Retail Shop', 'Salon / Barbershop', 'Restaurant / Café', 'Pharmacy', 'Services', 'Other'];
$txBands = ['Under 50 per day', '50 – 200 per day', '200+ per day'];
$contactPrefs = ['Phone call', 'WhatsApp'];
?>
<section class="section" aria-labelledby="lipa-reg-title">
  <div class="container" style="max-width:1020px">
    <p class="eyebrow">Lipa na M-Pesa · Free registration</p>
    <h1 class="h-display" id="lipa-reg-title" style="font-size:var(--text-4xl)">Become Lipa <em>Merchant</em></h1>
    <p class="lead">Share your business details and we issue your Till number within 24 hours — QR stand included. Prefer to talk? <a href="<?= e($contactUrl) ?>">Contact us</a> or WhatsApp <a href="https://wa.me/<?= e($whatsapp) ?>" rel="noopener" target="_blank"><?= e($whatsapp) ?></a>.</p>

    <ol style="list-style:none;display:flex;gap:10px;flex-wrap:wrap;margin:22px 0 0;padding:0;font-size:.85rem;font-weight:700">
      <li style="border:1px solid var(--border-strong);border-radius:999px;padding:7px 14px;background:#111;color:#fff">1 · Your business</li>
      <li style="border:1px solid var(--border);border-radius:999px;padding:7px 14px;color:var(--muted)">2 · Till in 24h</li>
      <li style="border:1px solid var(--border);border-radius:999px;padding:7px 14px;color:var(--muted)">3 · Get paid</li>
    </ol>

    <?php if ($sent): ?>
      <div class="card" role="status" style="margin-top:26px;padding:28px;border-color:#15803d">
        <p style="display:flex;align-items:center;gap:9px;font-weight:800;margin:0"><i data-lucide="badge-check" style="width:20px;height:20px;color:#15803d"></i>Thanks — we received your merchant request.</p>
        <p class="muted" style="margin:10px 0 18px">Our team confirms Till details within 1 business day and issues your number within 24 hours of complete details.</p>
        <p style="display:flex;gap:12px;flex-wrap:wrap;margin:0">
          <a class="btn btn--primary" href="<?= e($lipaUrl) ?>">Back to Lipa</a>
          <a class="btn btn--outline" href="<?= e($contactUrl) ?>">Contact us</a>
        </p>
      </div>
    <?php else: ?>
      <?php if (!empty($errors)): ?>
        <div class="card" role="alert" style="margin-top:26px;padding:20px 22px;border-color:var(--primary-red);background:var(--primary-red-soft)">
          <strong>Please fix <?= e((string) count($errors)) ?> field<?= count($errors) === 1 ? '' : 's' ?>:</strong>
          <ul style="margin:10px 0 0;padding-left:20px">
            <?php foreach ($errors as $field => $msg): ?>
              <li><strong><?= e((string) $field) ?>:</strong> <?= e((string) $msg) ?></li>
            <?php endforeach; ?>
          </ul>
        </div>
      <?php endif; ?>

      <div class="grid grid--2" style="margin-top:26px;align-items:start">
        <form class="card" method="post" action="<?= e($postUrl) ?>" novalidate style="padding:28px">
          <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>">
          <input type="hidden" name="source" value="WEBSITE">

          <div class="form-control">
            <label for="lipa-company">Business Name *</label>
            <input id="lipa-company" name="company" required maxlength="191" autocomplete="organization" placeholder="e.g. Asha Salon" value="<?= e($val('company')) ?>">
          </div>

          <div class="form-row">
            <div class="form-control">
              <label for="lipa-name">Owner Name *</label>
              <input id="lipa-name" name="name" required maxlength="150" autocomplete="name" placeholder="e.g. Asha Juma" value="<?= e($val('name')) ?>">
            </div>
            <div class="form-control">
              <label for="lipa-phone">Phone *</label>
              <input id="lipa-phone" name="phone" required maxlength="30" inputmode="tel" autocomplete="tel" placeholder="0754…" value="<?= e($val('phone')) ?>">
              <span class="hint">M-Pesa reachable: 07… / 255…</span>
            </div>
          </div>

          <div class="form-row">
            <div class="form-control">
              <label for="lipa-biztype">Business Type *</label>
              <select id="lipa-biztype" name="business_type" required>
                <option value="">Select…</option>
                <?php foreach ($bizTypes as $t): ?>
                  <option value="<?= e($t) ?>"<?= $val('business_type') === $t ? ' selected' : '' ?>><?= e($t) ?></option>
                <?php endforeach; ?>
              </select>
            </div>
            <div class="form-control">
              <label for="lipa-tx">Expected Transactions *</label>
              <select id="lipa-tx" name="expected_tx" required>
                <option value="">Select…</option>
                <?php foreach ($txBands as $t): ?>
                  <option value="<?= e($t) ?>"<?= $val('expected_tx') === $t ? ' selected' : '' ?>><?= e($t) ?></option>
                <?php endforeach; ?>
              </select>
            </div>
          </div>

          <div class="form-control">
            <label for="lipa-location">Location *</label>
            <input id="lipa-location" name="location" required maxlength="255" autocomplete="address-level2" placeholder="e.g. Goba, Dar es Salaam" value="<?= e($val('location')) ?>">
          </div>

          <div class="form-control">
            <label for="lipa-pref">Preferred Contact *</label>
            <select id="lipa-pref" name="preferred_contact" required>
              <option value="">Select…</option>
              <?php foreach ($contactPrefs as $t): ?>
                <option value="<?= e($t) ?>"<?= $val('preferred_contact') === $t ? ' selected' : '' ?>><?= e($t) ?></option>
              <?php endforeach; ?>
            </select>
            <span class="hint">Saved with your request as source WEBSITE; we never share your number.</span>
          </div>

          <button class="btn btn--secondary btn--block btn--lg" type="submit">Request my Till<i data-lucide="arrow-right"></i></button>
          <p class="muted" style="font-size:.83rem;margin:12px 0 0">No payment now — registration is free. Having trouble? <a href="<?= e($contactUrl) ?>">Contact us</a>.</p>
        </form>

        <aside class="card" style="padding:28px;background:var(--surface-ink);color:#fff;border-color:#111">
          <p class="eyebrow" style="color:#ffb4b4">What happens next</p>
          <h2 style="font-family:var(--font-display);margin:0 0 12px;font-size:1.3rem">Till in 24 hours</h2>
          <ul style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:10px;color:#d9d9d9;font-size:.94rem">
            <li>We call or WhatsApp you to confirm business details.</li>
            <li>Your Till number is issued within 24 hours.</li>
            <li>Counter QR stand included — start collecting instantly.</li>
          </ul>
          <p style="display:flex;gap:10px;flex-wrap:wrap;margin:20px 0 0">
            <a class="btn btn--light btn--sm" href="https://wa.me/<?= e($whatsapp) ?>" rel="noopener" target="_blank"><i data-lucide="message-circle"></i>WhatsApp us</a>
            <a class="btn btn--sm" href="<?= e($contactUrl) ?>" style="border:1px solid rgba(255,255,255,.3);color:#fff">Contact us</a>
          </p>
        </aside>
      </div>
    <?php endif; ?>
  </div>
</section>
