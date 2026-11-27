<?php
/** MEMA Admin — quick repricing. Vars: $rows, $page, $pages, $total. */
declare(strict_types=1);
require __DIR__ . '/_nav.php';
?>
<h1>Prices <span class="muted">(<?= (int) ($total ?? 0) ?> products)</span></h1>
<p class="muted">Empty price = “Contact us” (seasonal farm-gate). Old price only for genuine markdowns.</p>
<table><thead><tr><th>Product</th><th>Price (TSh)</th><th>Old price</th><th></th></tr></thead><tbody>
<?php foreach (($rows ?? []) as $p): ?>
<tr>
  <td><strong><?= e((string) $p['name']) ?></strong><br><span class="muted"><?= e((string) $p['slug']) ?></span></td>
  <td colspan="3">
    <form action="<?= e(mema_url('/admin/prices')) ?>" method="post" style="display:flex;gap:6px">
      <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>">
      <input type="hidden" name="id" value="<?= (int) $p['id'] ?>">
      <input name="price" inputmode="decimal" placeholder="Contact us" value="<?= e((string) ($p['price'] ?? '')) ?>" aria-label="Price">
      <input name="old_price" inputmode="decimal" placeholder="—" value="<?= e((string) ($p['old_price'] ?? '')) ?>" aria-label="Old price">
      <button class="btn" type="submit">Save</button>
    </form>
  </td>
</tr>
<?php endforeach; ?>
</tbody></table>
<p class="muted">Page <?= (int) ($page ?? 1) ?> of <?= (int) ($pages ?? 1) ?></p>
</div></div>
