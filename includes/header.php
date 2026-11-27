<?php
/**
 * MEMA Holdings — KUMO site header (T1).
 * [MEMA LOGO] Home | Solutions | M2M&Internet | Lipa | M-Kulima | About | Resources | Contact + search + Get Started
 */
$config = $GLOBALS['memaConfig'] ?? [];
$active = $active ?? '/';
$isActive = static function (string $href) use ($active): string {
    $a = rtrim($active, '/') === '' ? '/' : rtrim($active, '/');
    $h = rtrim($href, '/') === '' ? '/' : rtrim($href, '/');
    if ($a === $h) return ' aria-current="page" class="active"';
    if ($h !== '/' && str_starts_with($a, $h . '/')) return ' aria-current="true" class="active-parent"';
    return '';
};
?>
<header class="mema-header" role="banner">
  <div class="mema-topbar">
    <span><?= e($config['PARTNER_LABEL'] ?? 'Vodacom Business Partner') ?></span>
    <a href="mailto:<?= e($config['CONTACT_EMAIL'] ?? 'info@mema.co.tz') ?>"><?= e($config['CONTACT_EMAIL'] ?? 'info@mema.co.tz') ?></a>
    <a href="tel:+255655210316"><?= e($config['CONTACT_PHONE'] ?? '+255655210316') ?></a>
  </div>
  <div class="mema-navwrap">
    <a class="mema-brand" href="<?= e(mema_url('/')) ?>" aria-label="MEMA Holdings home">
      <img src="<?= e(mema_url('/images/MEMA%20LOGO.png')) ?>" alt="MEMA LOGO" width="44" height="44"
           onerror="this.onerror=null;this.src='<?= e(mema_url('/images/LOGO.png')) ?>'">
      <span class="mema-brand-text"><strong>MEMA</strong><small>HOLDINGS</small></span>
    </a>
    <nav class="mema-nav" aria-label="Primary">
      <a href="<?= e(mema_url('/')) ?>"<?= $isActive('/') ?>>Home</a>
      <a href="<?= e(mema_url('/solutions')) ?>"<?= $isActive('/solutions') ?>>Solutions</a>
      <a href="<?= e(mema_url('/m2m')) ?>"<?= $isActive('/m2m') ?>>M2M&amp;Internet</a>
      <a href="<?= e(mema_url('/lipa')) ?>"<?= $isActive('/lipa') ?>>Lipa</a>
      <a href="<?= e(mema_url('/m-kulima')) ?>"<?= $isActive('/m-kulima') ?>>M-Kulima</a>
      <a href="<?= e(mema_url('/about')) ?>"<?= $isActive('/about') ?>>About</a>
      <a href="<?= e(mema_url('/blog')) ?>"<?= $isActive('/blog') ?>>Resources</a>
      <a href="<?= e(mema_url('/contact')) ?>"<?= $isActive('/contact') ?>>Contact</a>
    </nav>
    <div class="mema-actions">
      <form class="mema-search" action="<?= e(mema_url('/blog')) ?>" method="get" role="search">
        <label class="sr-only" for="mema-q">Search</label>
        <input id="mema-q" name="q" type="search" placeholder="Search…" autocomplete="off">
      </form>
      <a class="mema-cta" href="<?= e(mema_url('/request-service')) ?>">Get Started</a>
    </div>
  </div>
</header>
<main id="mema-main">
