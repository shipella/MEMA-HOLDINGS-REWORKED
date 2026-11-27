<?php
/** MEMA FAQ — accordion grouped by admin categories. */
$lang = function_exists('mema_lang') ? mema_lang() : 'en';
$tr = static fn(string $en, string $sw) => $lang === 'sw' ? $sw : $en;
$faqsGrouped = $faqsGrouped ?? [];
?>
<style>
.faq-group{margin-bottom:26px}.faq-item{border:1px solid var(--border);border-radius:14px;background:#fff;margin-bottom:10px;overflow:hidden}
.faq-q{width:100%;text-align:left;background:none;border:0;padding:16px 18px;font:inherit;font-weight:700;display:flex;justify-content:space-between;gap:12px;align-items:center;cursor:pointer}
.faq-q .lucide{width:18px;height:18px;color:var(--primary-red);transition:transform .25s ease}
.faq-item[data-open="true"] .faq-q .lucide{transform:rotate(45deg)}
.faq-a{padding:0 18px 18px;color:var(--text-2);font-size:.95rem}
</style>
<section class="section" aria-labelledby="faq-title">
  <div class="container" style="max-width:860px">
    <p class="eyebrow"><?= e($tr('Help centre', 'Msaada')) ?></p>
    <h1 class="h-display" id="faq-title"><?= e($tr('Frequently asked questions', 'Maswali yanayoulizwa')) ?></h1>
    <p class="lead"><?= e($tr('Internet, FWA, VodaFibre, Lipa, M-Kulima, M2M and General — answers from our team.', 'Intaneti, FWA, VodaFibre, Lipa, M-Kulima, M2M na Mengine.')) ?></p>
    <?php if ($faqsGrouped !== []): ?>
      <?php foreach ($faqsGrouped as $cat => $items): ?>
        <div class="faq-group">
          <h2 style="font-family:var(--font-display);font-size:1.2rem;margin:26px 0 12px"><?= e((string)$cat) ?></h2>
          <?php foreach ($items as $i => $f): $uid = 'faq-' . md5((string)$cat . '-' . (string)($f['id'] ?? $i)); ?>
            <div class="faq-item" data-open="false">
              <button class="faq-q" type="button" aria-expanded="false" aria-controls="<?= e($uid) ?>"><span><?= e((string)$f['question']) ?></span><i data-lucide="plus"></i></button>
              <div class="faq-a" id="<?= e($uid) ?>" hidden><p style="margin:0"><?= e((string)$f['answer']) ?></p></div>
            </div>
          <?php endforeach; ?>
        </div>
      <?php endforeach; ?>
    <?php else: ?>
      <p class="muted"><?= e($tr('FAQs are being updated — ask us on WhatsApp +255763444442 or ', 'Maswali yanaandaliwa — ')) ?><a href="<?= e(mema_url('/contact')) ?>"><?= e($tr('Contact us', 'Wasiliana nasi')) ?></a></p>
    <?php endif; ?>
    <div style="margin-top:26px;display:flex;gap:12px;flex-wrap:wrap">
      <a class="btn btn--primary" href="<?= e(mema_url('/contact')) ?>"><?= e($tr('Talk to Us', 'Wasiliana Nasi')) ?><i data-lucide="arrow-right"></i></a>
      <a class="btn btn--outline" href="<?= e(mema_url('/solutions')) ?>"><?= e($tr('Explore Solutions', 'Chungua Huduma')) ?></a>
    </div>
  </div>
</section>
<script>
(function(){document.querySelectorAll('.faq-item').forEach(function(item){var btn=item.querySelector('.faq-q');var panel=item.querySelector('.faq-a');if(!btn||!panel)return;btn.addEventListener('click',function(){var open=item.getAttribute('data-open')==='true';item.setAttribute('data-open',open?'false':'true');btn.setAttribute('aria-expanded',open?'false':'true');panel.hidden=open;});});})();
</script>
