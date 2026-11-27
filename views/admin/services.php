<?php
/** MEMA Admin — services list. Vars: $rows, $total, $page, $pages. */
declare(strict_types=1);
require __DIR__ . '/_nav.php';
?>
<h1>Services <span class="muted">(<?= (int) ($total ?? 0) ?>)</span></h1>
<p><a class="btn" href="<?= e(mema_url('/admin/services/new')) ?>">+ New service</a></p>
<table><thead><tr><th>Name</th><th>Status</th><th>Price</th><th></th></tr></thead><tbody>
<?php foreach (($rows ?? []) as $s): ?>
<tr>
  <td><strong><?= e((string) ($s['name'] ?? '')) ?></strong><br><span class="muted"><?= e((string) ($s['slug'] ?? '')) ?></span></td>
  <td><?= e((string) ($s['status'] ?? '')) ?><?= !empty($s['featured']) ? ' ★' : '' ?></td>
  <td><?= $s['price'] === null ? '<span class="muted">Contact us</span>' : e(number_format((float) $s['price'], 0)) ?></td>
  <td><a href="<?= e(mema_url('/admin/services/edit/' . (int) $s['id'])) ?>">Edit</a></td>
</tr>
<?php endforeach; ?>
<?php if (empty($rows)): ?><tr><td colspan="4" class="muted">No services yet.</td></tr><?php endif; ?>
</tbody></table>
</div></div>
