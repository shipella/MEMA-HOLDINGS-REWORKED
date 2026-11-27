<?php /** MEMA footer — closes #mema-main opened in header. */ ?>
</main>
<footer class="mema-footer" role="contentinfo">
  <div class="mema-footgrid">
    <div>
      <strong>MEMA Holdings</strong>
      <p>Vodacom Business Partner — connecting homes, SMEs, farms and machines across Tanzania.</p>
    </div>
    <nav aria-label="Footer">
      <a href="<?= e(mema_url('/about')) ?>">About</a>
      <a href="<?= e(mema_url('/solutions')) ?>">Solutions</a>
      <a href="<?= e(mema_url('/faq')) ?>">FAQ</a>
      <a href="<?= e(mema_url('/contact')) ?>">Contact</a>
      <a href="<?= e(mema_url('/privacy')) ?>">Privacy</a>
      <a href="<?= e(mema_url('/terms')) ?>">Terms</a>
    </nav>
    <div>
      <a href="mailto:<?= e(($GLOBALS['memaConfig']['CONTACT_EMAIL'] ?? 'info@mema.co.tz')) ?>"><?= e(($GLOBALS['memaConfig']['CONTACT_EMAIL'] ?? 'info@mema.co.tz')) ?></a><br>
      <a href="tel:+255655210316">+255655210316</a>
    </div>
  </div>
  <p class="mema-copy">© <?= date('Y') ?> MEMA Holdings. All rights reserved.</p>
</footer>
</body>
</html>
