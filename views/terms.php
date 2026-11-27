<?php
/** MEMA terms — editable via settings.terms_body. */
$lang = function_exists('mema_lang') ? mema_lang() : 'en';
$tr = static fn(string $en, string $sw) => $lang === 'sw' ? $sw : $en;
$body = trim((string)($body ?? ''));
?>
<section class="section" aria-labelledby="terms-title">
  <div class="container" style="max-width:860px">
    <p class="eyebrow"><?= e($tr('Legal', 'Kisheria')) ?></p>
    <h1 class="h-display" id="terms-title"><?= e($tr('Terms of Service', 'Masharti ya Huduma')) ?></h1>
    <?php if ($body !== ''): ?>
      <div style="white-space:pre-wrap;line-height:1.7"><?= e($body) ?></div>
    <?php else: ?>
      <p class="lead"><?= e($tr('Fair terms for connectivity, payments and agri trade.', 'Masharti ya haki.')) ?></p>
      <h2 style="font-family:var(--font-display)">1. <?= e($tr('Orders & pricing', 'Oda na bei')) ?></h2>
      <p><?= e($tr('Prices are as listed; where seasonal (M-Kulima farm-gate) the Contact-us price at confirmation applies. Pay via M-Pesa on confirmation.', 'Bei kama ilivyoorodheshwa; ya msimu inathibitishwa.')) ?></p>
      <h2 style="font-family:var(--font-display)">2. <?= e($tr('Delivery & installation', 'Usafirishaji')) ?></h2>
      <p><?= e($tr('Free delivery in Dar es Salaam on routers; VodaFibre includes free router with coverage confirmation.', 'Usafirishaji bure Dar; VodaFibre na ruta bure.')) ?></p>
      <h2 style="font-family:var(--font-display)">3. <?= e($tr('Support', 'Msaada')) ?></h2>
      <p><?= e($tr('WhatsApp +255763444442 or info@mema.co.tz — we respond within 1 business day.', 'WhatsApp +255763444442 au info@mema.co.tz.')) ?></p>
      <p class="muted"><?= e($tr('Full terms are maintained in admin settings (terms_body).', 'Masharti kamili yanatunzwa kwenye settings.')) ?></p>
    <?php endif; ?>
  </div>
</section>
