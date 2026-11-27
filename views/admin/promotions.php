<?php
/** MEMA Admin — promotions (settings promo_*). Vars: $promos. */
declare(strict_types=1);
require __DIR__ . '/_nav.php';
$promos = $promos ?? [];
?>
<h1>Promotions</h1>
<p class="muted">Stored as <code>promo_*</code> settings rows — same keys the storefront reads. No hard-coded offers.</p>
<form action="<?= e(mema_url('/admin/promotions')) ?>" method="post">
  <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>">
  <?php foreach ($promos as $k => $v): ?>
    <label><?= e((string) $k) ?></label>
    <input name="promo[<?= e((string) $k) ?>]" value="<?= e((string) ($v['value'] ?? '')) ?>">
    <?php if (!empty($v['description'])): ?><p class="muted"><?= e((string) $v['description']) ?></p><?php endif; ?>
  <?php endforeach; ?>
  <label>New promo key (e.g. promo_ramadan)</label>
  <input name="promo[promo_new]" value="" placeholder="CODE: description">
  <div style="margin-top:12px"><button class="btn" type="submit">Save promotions</button></div>
</form>
</div></div>
