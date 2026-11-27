<?php
/** MEMA privacy — editable via settings.privacy_body. */
$lang = function_exists('mema_lang') ? mema_lang() : 'en';
$tr = static fn(string $en, string $sw) => $lang === 'sw' ? $sw : $en;
$body = trim((string)($body ?? ''));
?>
<section class="section" aria-labelledby="privacy-title">
  <div class="container" style="max-width:860px">
    <p class="eyebrow"><?= e($tr('Legal', 'Kisheria')) ?></p>
    <h1 class="h-display" id="privacy-title"><?= e($tr('Privacy Policy', 'Sera ya Faragha')) ?></h1>
    <?php if ($body !== ''): ?>
      <div style="white-space:pre-wrap;line-height:1.7"><?= e($body) ?></div>
    <?php else: ?>
      <p class="lead"><?= e($tr('How we handle your information.', 'Jinsi tunavyoshughulikia taarifa zako.')) ?></p>
      <h2 style="font-family:var(--font-display)">1. <?= e($tr('What we collect', 'Tunachokusanya')) ?></h2>
      <p><?= e($tr('Contact details you share (name, phone, email, location) plus order and support messages — only what is needed to serve you.', 'Mawasiliano unayoshiriki na ujumbe wa oda/msaada.')) ?></p>
      <h2 style="font-family:var(--font-display)">2. <?= e($tr('How we use it', 'Tunavyotumia')) ?></h2>
      <p><?= e($tr('Coverage checks, orders, Lipa onboarding, M-Kulima delivery and support callbacks. We never sell your data.', 'Kuangalia coverage, oda, Lipa, M-Kulima na msaada.')) ?></p>
      <h2 style="font-family:var(--font-display)">3. <?= e($tr('Contact', 'Mawasiliano')) ?></h2>
      <p><?= e($tr('Questions: info@mema.co.tz or +255655210316.', 'Maswali: info@mema.co.tz au +255655210316.')) ?></p>
      <p class="muted"><?= e($tr('Full policy is maintained in admin settings (privacy_body).', 'Sera kamili inatunzwa kwenye settings.')) ?></p>
    <?php endif; ?>
  </div>
</section>
