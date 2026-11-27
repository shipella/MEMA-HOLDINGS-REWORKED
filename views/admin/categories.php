<?php
/** MEMA Admin — categories. Vars: $rows (each w/ product_count, DB-driven). */
declare(strict_types=1);
require __DIR__ . '/_nav.php';
?>
<h1>Categories</h1>
<form action="<?= e(mema_url('/admin/categories')) ?>" method="post" style="border:1px solid #eee;border-radius:12px;padding:14px;margin-bottom:16px">
  <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>">
  <input type="hidden" name="id" value="0">
  <h3 style="margin:0">Add category</h3>
  <div class="grid2">
    <div><label>Name *</label><input name="name" required></div>
    <div><label>Slug (auto)</label><input name="slug" placeholder="fibre"></div>
  </div>
  <label>Description</label><textarea name="description" rows="2"></textarea>
  <div class="grid2">
    <div><label>Sort order</label><input name="sort_order" type="number" value="0"></div>
    <div><label>&nbsp;</label><label><input type="checkbox" name="is_active" value="1" checked style="width:auto"> Active</label></div>
  </div>
  <button class="btn" type="submit" style="margin-top:10px">Add category</button>
</form>
<table><thead><tr><th>Name</th><th>Slug</th><th>Products</th><th>Active</th><th></th></tr></thead><tbody>
<?php foreach (($rows ?? []) as $c): ?>
<tr>
  <td><strong><?= e((string) $c['name']) ?></strong></td>
  <td class="muted"><?= e((string) $c['slug']) ?></td>
  <td><?= (int) ($c['product_count'] ?? 0) ?></td>
  <td><?= !empty($c['is_active']) ? 'Yes' : 'No' ?></td>
  <td>
    <form action="<?= e(mema_url('/admin/categories')) ?>" method="post" style="display:inline-flex;gap:6px;align-items:center">
      <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>">
      <input type="hidden" name="id" value="<?= (int) $c['id'] ?>">
      <input type="hidden" name="slug" value="<?= e((string) $c['slug']) ?>">
      <input type="text" name="name" value="<?= e((string) $c['name']) ?>" aria-label="Rename category" style="width:130px">
      <button class="btn btn--ghost" type="submit">Rename</button>
    </form>
    <form action="<?= e(mema_url('/admin/categories')) ?>" method="post" style="display:inline" onsubmit="return confirm('Delete?')">
      <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>">
      <input type="hidden" name="_action" value="delete">
      <input type="hidden" name="id" value="<?= (int) $c['id'] ?>">
      <button class="btn btn--danger" type="submit">Delete</button>
    </form>
  </td>
</tr>
<?php endforeach; ?>
<?php if (empty($rows)): ?><tr><td colspan="5" class="muted">No categories yet.</td></tr><?php endif; ?>
</tbody></table>
</div></div>
