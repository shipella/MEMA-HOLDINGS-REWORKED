<?php
/** MEMA Admin — products list. Vars: $rows, $total, $page, $pages, $q. */
declare(strict_types=1);
require __DIR__ . '/_nav.php';
$q = $q ?? '';
?>
<h1>Products <span class="muted">(<?= (int) ($total ?? 0) ?>)</span></h1>
<form action="<?= e(mema_url('/admin/products')) ?>" method="get" style="display:flex;gap:8px;margin:12px 0">
  <input name="q" value="<?= e((string) $q) ?>" placeholder="Search name or slug…" aria-label="Search products">
  <button class="btn btn--ghost" type="submit">Search</button>
  <a class="btn" href="<?= e(mema_url('/admin/products/new')) ?>">+ New</a>
</form>
<table><thead><tr><th>Name</th><th>Category</th><th>Price</th><th>Badge</th><th>Status</th><th></th></tr></thead><tbody>
<?php foreach (($rows ?? []) as $p): ?>
<tr>
  <td><strong><?= e((string) ($p['name'] ?? '')) ?></strong><br><span class="muted"><?= e((string) ($p['slug'] ?? '')) ?></span></td>
  <td><?= e((string) ($p['category_name'] ?? '')) ?></td>
  <td><?= $p['price'] === null ? '<span class="muted">Contact us</span>' : e(number_format((float) $p['price'], 0) . ' ' . ($p['currency'] ?? 'TSh')) ?></td>
  <td><?= e((string) ($p['badge'] ?? '—')) ?></td>
  <td><?= e((string) ($p['status'] ?? '')) ?><?= !empty($p['featured']) ? ' ★' : '' ?></td>
  <td style="white-space:nowrap"><a href="<?= e(mema_url('/admin/products/edit/' . (int) $p['id'])) ?>">Edit</a></td>
</tr>
<?php endforeach; ?>
<?php if (empty($rows)): ?><tr><td colspan="6" class="muted">No products found.</td></tr><?php endif; ?>
</tbody></table>
<p class="muted">Page <?= (int) ($page ?? 1) ?> of <?= (int) ($pages ?? 1) ?></p>
</div></div>
