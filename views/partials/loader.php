<?php
/**
 * MEMA — VodacomLoader partial (PHP stack mirror).
 * Mirrors components/vodacom-loader.tsx + app/globals.css (.mema-* classes).
 * Self-contained <style> so PHP pages work without Next globals.css.
 *
 * Usage: <?php $loaderMessage = 'Loading…'; include __DIR__ . '/loader.php'; ?>
 */
$loaderMessage = isset($loaderMessage) && is_string($loaderMessage) && $loaderMessage !== '' ? $loaderMessage : 'Loading…';
?>
<style>
@keyframes vodacom-spin { to { transform: rotate(360deg); } }
.mema-loader-overlay { position: fixed; inset: 0; background: rgb(255 255 255 / 0.8); display: grid; place-items: center; z-index: 9999; }
.mema-loader-inner { display: flex; flex-direction: column; align-items: center; gap: 16px; text-align: center; padding: 24px; }
.mema-spinner { width: 56px; height: 56px; border-radius: 9999px; border: 4px solid #e6e6e6; border-top-color: #e60000; animation: vodacom-spin 0.8s linear infinite; }
.mema-loader-logo { width: 120px; height: auto; object-fit: contain; }
.mema-loader-message { font-size: 0.875rem; font-weight: 600; color: #111111; margin: 0; }
.mema-partner-pill { display: inline-flex; align-items: center; gap: 6px; border: 1px solid rgb(230 0 0 / 0.35); background: #fdecec; color: #7a0000; padding: 3px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; letter-spacing: 0.02em; }
@media (prefers-reduced-motion: reduce) { .mema-spinner { animation: none; border-top-color: #e6e6e6; } }
</style>
<div class="mema-loader-overlay" role="status" aria-busy="true" aria-live="polite">
  <div class="mema-loader-inner">
    <div class="mema-spinner" aria-hidden="true"></div>
    <img class="mema-loader-logo" src="/assets/img/mema-logo.png" alt="MEMA" width="120" height="48" />
    <p class="mema-loader-message"><?= htmlspecialchars($loaderMessage, ENT_QUOTES, 'UTF-8') ?></p>
    <span class="mema-partner-pill">Vodacom Business Partner</span>
  </div>
</div>
