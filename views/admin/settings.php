<?php
/** MEMA Admin — settings + contact info. Vars: $settings (key => [value,description]). */
declare(strict_types=1);
require __DIR__ . '/_nav.php';
$settings = $settings ?? [];
$contactKeys = ['site_name','partner_label','contact_email','contact_phone','contact_phone_alt','shop_whatsapp','support_email','base_url'];
$contact = [];
$other = [];
foreach ($settings as $k => $v) {
    if (in_array($k, $contactKeys, true)) {
        $contact[$k] = $v;
    } else {
        $other[$k] = $v;
    }
}
?>
<h1>Settings &amp; contact</h1>
<p class="muted">Every storefront label (contact, WhatsApp, promos) reads from these rows — editing here updates the site.</p>
<h2>Contact info</h2>
<form action="<?= e(mema_url('/admin/settings')) ?>" method="post">
  <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>">
  <?php foreach ($contact as $k => $v): ?>
    <label><?= e($k) ?></label>
    <input name="settings[<?= e($k) ?>]" value="<?= e((string) ($v['value'] ?? '')) ?>">
    <?php if (!empty($v['description'])): ?><p class="muted"><?= e((string) $v['description']) ?></p><?php endif; ?>
  <?php endforeach; ?>
  <h2>Other settings</h2>
  <?php foreach ($other as $k => $v): ?>
    <label><?= e($k) ?></label>
    <input name="settings[<?= e($k) ?>]" value="<?= e((string) ($v['value'] ?? '')) ?>">
  <?php endforeach; ?>
  <label>New key (a-z, 0-9, _)</label>
  <input name="settings[new_key_placeholder]" value="" placeholder="leave blank unless adding">
  <div style="margin-top:12px"><button class="btn" type="submit">Save settings</button></div>
</form>
</div></div>
