<?php
/** MEMA Admin — shared sidebar (routes only; all content rows stay DB-driven). */
declare(strict_types=1);
$flash = $flash ?? null;
$adminLinks = [
    ['/admin', 'Dashboard'],
    ['/admin/products', 'Products'],
    ['/admin/prices', 'Prices'],
    ['/admin/services', 'Services'],
    ['/admin/categories', 'Categories'],
    ['/admin/banners', 'Hero banners'],
    ['/admin/homepage', 'Homepage'],
    ['/admin/promotions', 'Promotions'],
    ['/admin/blog', 'Blog'],
    ['/admin/faqs', 'FAQs'],
    ['/admin/leads', 'Leads'],
    ['/admin/inquiries', 'Inquiries'],
    ['/admin/media', 'Images'],
    ['/admin/settings', 'Settings'],
];
$cur = $_SERVER['REQUEST_URI'] ?? '';
?>
<style>
.mema-admin{display:flex;gap:18px;max-width:1180px;margin:18px auto;padding:0 16px}
.mema-admin__nav{width:210px;flex:none;background:#111;color:#fff;border-radius:14px;padding:14px;align-self:flex-start}
.mema-admin__nav a{display:block;color:#ddd;padding:8px 10px;border-radius:9px;text-decoration:none;font-size:14px}
.mema-admin__nav a.on,.mema-admin__nav a:hover{background:#2a2a2a;color:#fff}
.mema-admin__main{flex:1;min-width:0;background:#fff;border:1px solid #e7e7e7;border-radius:14px;padding:18px}
.mema-admin table{width:100%;border-collapse:collapse;font-size:14px}
.mema-admin th,.mema-admin td{padding:9px 10px;border-bottom:1px solid #eee;text-align:left;vertical-align:top}
.mema-admin .btn{display:inline-block;padding:9px 14px;border-radius:10px;background:#111;color:#fff;text-decoration:none;border:0;cursor:pointer;font-size:14px}
.mema-admin .btn--ghost{background:#f2f2f2;color:#111}
.mema-admin .btn--danger{background:#b42318}
.mema-admin input,.mema-admin select,.mema-admin textarea{width:100%;padding:10px 12px;border:1px solid #d9d9d9;border-radius:10px;font:inherit;font-size:14px}
.mema-admin label{display:block;font-size:13px;font-weight:600;margin:12px 0 5px}
.mema-admin .grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.mema-admin .flash{padding:11px 14px;border-radius:10px;margin-bottom:14px;font-size:14px}
.mema-admin .flash--ok{background:#e9f7ef;color:#14532d}
.mema-admin .flash--err{background:#fdecec;color:#7a1f1f}
.mema-admin .muted{color:#666;font-size:13px}
.mema-admin .err{color:#b42318;font-size:13px;margin-top:4px}
@media(max-width:860px){.mema-admin{flex-direction:column}.mema-admin__nav{width:auto}.mema-admin .grid2{grid-template-columns:1fr}}
</style>
<div class="mema-admin">
<aside class="mema-admin__nav" aria-label="Admin">
  <div style="font-weight:800;margin:2px 0 10px">MEMA Admin</div>
  <?php foreach ($adminLinks as [$href, $label]): ?>
    <?php $on = str_starts_with($cur, parse_url(mema_url($href), PHP_URL_PATH) ?? $href) ? ' class="on"' : ''; ?>
    <a href="<?= e(mema_url($href)) ?>"<?= $on ?>><?= e($label) ?></a>
  <?php endforeach; ?>
  <a href="<?= e(mema_url('/admin/logout')) ?>">Logout</a>
</aside>
<div class="mema-admin__main">
<?php if (is_array($flash) && ($flash['msg'] ?? '') !== ''): ?>
  <div class="flash <?= !empty($flash['ok']) ? 'flash--ok' : 'flash--err' ?>" role="status"><?= e((string) $flash['msg']) ?></div>
<?php endif; ?>
