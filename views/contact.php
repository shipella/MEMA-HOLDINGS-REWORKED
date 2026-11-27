<?php
/** MEMA contact � Make a Call / Drop Mail + form Name/Email/Subject/Message ? contact_messages. */
$lang = function_exists('mema_lang') ? mema_lang() : 'en';
$tr = static fn(string $en, string $sw) => $lang === 'sw' ? $sw : $en;
$sent = (bool)($sent ?? false);
$errors = $errors ?? [];
$old = $old ?? [];
$config = $GLOBALS['memaConfig'] ?? [];
$email = (string)($config['CONTACT_EMAIL'] ?? 'info@mema.co.tz');
$phone = (string)($config['CONTACT_PHONE'] ?? '+255655210316');
$phoneAlt = (string)($config['CONTACT_PHONE_ALT'] ?? '+255759210314');
$wa = (string)($config['SHOP_WHATSAPP'] ?? '255763444442');
$val = static fn(string $k) => (string)($old[$k] ?? '');
$err = static fn(string $k) => (string)($errors[$k] ?? '');
?>
<section class="section" aria-labelledby="contact-title">
  <div class="container">
    <p class="eyebrow"><?= e($tr('Get in touch', 'Wasiliana nasi')) ?></p>
    <h1 class="h-display" id="contact-title"><?= e($tr('Talk to us', 'Ongea nasi')) ?></h1>
    <p class="lead"><?= e($tr('Make a call, drop us mail, or send the form � we reply within 1 business day and queue a callback where needed.', 'Tupigie, tutumie barua, au tuma fomu � tunajibu ndani ya siku 1 ya kazi.')) ?></p>
    <?php if ($sent): ?><p role="status" style="background:var(--success-bg);border:1px solid #bfe6c9;border-radius:12px;padding:14px 16px"><?= e($tr('Thanks � we received your message and will reply within 1 business day.', 'Asante � tumepokea ujumbe wako.')) ?></p><?php endif; ?>
    <div class="grid grid--2" style="margin-top:22px;align-items:start">
      <div style="display:flex;flex-direction:column;gap:14px">
        <article class="card service-card">
          <span class="why-ico"><i data-lucide="phone-call"></i></span>
          <h3><?= e($tr('Make a Call', 'Tupigie Simu')) ?></h3>
          <p><a href="tel:<?= e(preg_replace('/\s+/', '', $phone)) ?>"><?= e($phone) ?></a><br><a href="tel:<?= e(preg_replace('/\s+/', '', $phoneAlt)) ?>"><?= e($phoneAlt) ?></a><br><a href="https://wa.me/<?= e($wa) ?>" rel="noopener" target="_blank">WhatsApp: +<?= e($wa) ?></a></p>
        </article>
        <article class="card service-card">
          <span class="why-ico"><i data-lucide="mail"></i></span>
          <h3><?= e($tr('Drop Mail', 'Tutumie Barua')) ?></h3>
          <p><a href="mailto:<?= e($email) ?>"><?= e($email) ?></a><br><span class="muted"><?= e($tr('Dar es Salaam, Tanzania', 'Dar es Salaam, Tanzania')) ?></span></p>
        </article>
      </div>
      <div class="card" style="padding:26px">
        <h2 style="font-family:var(--font-display);margin:0 0 14px;font-size:1.25rem"><?= e($tr('Send a message', 'Tuma ujumbe')) ?></h2>
        <form method="post" action="<?= e(mema_url('/contact')) ?>" novalidate>
          <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>">
          <div class="form-control"><label for="c-name"><?= e($tr('Name', 'Jina')) ?></label><input id="c-name" name="name" required maxlength="150" autocomplete="name" value="<?= e($val('name')) ?>"><?php if ($err('name') !== ''): ?><span class="error"><?= e($err('name')) ?></span><?php endif; ?></div>
          <div class="form-control"><label for="c-email"><?= e($tr('Email', 'Barua pepe')) ?></label><input id="c-email" name="email" type="email" required maxlength="191" autocomplete="email" value="<?= e($val('email')) ?>"><?php if ($err('email') !== ''): ?><span class="error"><?= e($err('email')) ?></span><?php endif; ?></div>
          <div class="form-row">
            <div class="form-control"><label for="c-subject"><?= e($tr('Subject', 'Kichwa')) ?></label><input id="c-subject" name="subject" maxlength="191" value="<?= e($val('subject')) ?>"><?php if ($err('subject') !== ''): ?><span class="error"><?= e($err('subject')) ?></span><?php endif; ?></div>
            <div class="form-control"><label for="c-phone"><?= e($tr('Phone (for callback)', 'Simu (kukupigia)')) ?></label><input id="c-phone" name="phone" maxlength="30" autocomplete="tel" placeholder="0754�" value="<?= e($val('phone')) ?>"></div>
          </div>
          <div class="form-control"><label for="c-msg"><?= e($tr('Message', 'Ujumbe')) ?></label><textarea id="c-msg" name="message" required maxlength="5000" rows="5"><?= e($val('message')) ?></textarea><?php if ($err('message') !== ''): ?><span class="error"><?= e($err('message')) ?></span><?php endif; ?></div>
          <button class="btn btn--secondary btn--block" type="submit"><?= e($tr('Send message', 'Tuma ujumbe')) ?><i data-lucide="send"></i></button>
          <p class="hint" style="font-size:.82rem;color:var(--muted)"><?= e($tr('Leave a phone number and we will call you back.', 'Acha namba ya simu tutakupigia.')) ?></p>
        </form>
      </div>
    </div>
    <div class="card" style="margin-top:18px;padding:0;overflow:hidden">
      <iframe src="https://maps.google.com/maps?q=-6.777961477762495,39.255744937420864&z=16&output=embed" width="100%" height="380" style="border:0;width:100%;height:380px;display:block" loading="lazy" title="MEMA — Victoria House, 2nd Floor Wing B, New Bagamoyo Rd" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
      <div style="padding:18px 20px;display:flex;gap:14px;flex-wrap:wrap;align-items:center;justify-content:space-between">
        <address style="font-style:normal;line-height:1.6;margin:0">2nd Floor, Wing B, Victoria House,<br>New Bagamoyo Rd, Dar es Salaam, Tanzania</address>
        <a class="btn btn--outline" href="https://www.google.com/maps/dir/?api=1&amp;destination=-6.777961477762495,39.255744937420864" target="_blank" rel="noopener">Get Directions<i data-lucide="navigation"></i></a>
      </div>
    </div>
  </div>
</section>
