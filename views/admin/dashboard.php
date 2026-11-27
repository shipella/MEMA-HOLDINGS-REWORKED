<?php
/** MEMA Admin — dashboard. Vars: $stats (DB counts), $feed (recent rows). */
declare(strict_types=1);
$stats = $stats ?? [];
$feed = $feed ?? ['leads' => [], 'requests' => [], 'messages' => []];
require __DIR__ . '/_nav.php';
?>
<h1>Dashboard</h1>
<p class="muted">Live counts from MySQL — no hard-coded figures.</p>
<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin:14px 0">
  <?php foreach (($stats ?? []) as $k => $v): ?>
    <div style="border:1px solid #eee;border-radius:12px;padding:12px">
      <div style="font-size:22px;font-weight:800"><?= e((string) (int) $v) ?></div>
      <div class="muted"><?= e(ucwords(str_replace('_', ' ', (string) $k))) ?></div>
    </div>
  <?php endforeach; ?>
</div>
<h2>Latest leads</h2>
<table><thead><tr><th>Name</th><th>Phone</th><th>Package</th><th>Status</th><th>When</th></tr></thead><tbody>
<?php foreach (($feed['leads'] ?? []) as $l): ?>
  <tr><td><?= e((string) ($l['name'] ?? '')) ?></td><td><?= e((string) ($l['phone'] ?? '')) ?></td><td><?= e((string) ($l['package'] ?? '')) ?></td><td><?= e((string) ($l['status'] ?? '')) ?></td><td class="muted"><?= e((string) ($l['created_at'] ?? '')) ?></td></tr>
<?php endforeach; ?>
<?php if (empty($feed['leads'])): ?><tr><td colspan="5" class="muted">No leads yet.</td></tr><?php endif; ?>
</tbody></table>
<h2>Latest requests</h2>
<table><thead><tr><th>Name</th><th>Phone</th><th>Status</th><th>When</th></tr></thead><tbody>
<?php foreach (($feed['requests'] ?? []) as $r): ?>
  <tr><td><?= e((string) ($r['name'] ?? '')) ?></td><td><?= e((string) ($r['phone'] ?? '')) ?></td><td><?= e((string) ($r['status'] ?? '')) ?></td><td class="muted"><?= e((string) ($r['created_at'] ?? '')) ?></td></tr>
<?php endforeach; ?>
<?php if (empty($feed['requests'])): ?><tr><td colspan="4" class="muted">No requests yet.</td></tr><?php endif; ?>
</tbody></table>
</div></div>
