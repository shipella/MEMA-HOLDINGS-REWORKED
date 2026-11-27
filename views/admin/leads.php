<?php
/** MEMA Admin — leads. Vars: $rows, $total, $page, $pages, $status, $statuses. */
declare(strict_types=1);
require __DIR__ . '/_nav.php';
$status = $status ?? '';
?>
<h1>Leads <span class="muted">(<?= (int) ($total ?? 0) ?>)</span></h1>
<form action="<?= e(mema_url('/admin/leads')) ?>" method="get" style="display:flex;gap:8px;margin-bottom:12px">
  <select name="status" onchange="this.form.submit()">
    <option value="">All statuses</option>
    <?php foreach (($statuses ?? []) as $s): ?>
    <option value="<?= e($s) ?>"<?= ($status === $s) ? ' selected' : '' ?>><?= e($s) ?></option>
    <?php endforeach; ?>
  </select>
  <noscript><button class="btn btn--ghost" type="submit">Filter</button></noscript>
</form>
<table><thead><tr><th>Name / contact</th><th>Package</th><th>Status</th><th></th></tr></thead><tbody>
<?php foreach (($rows ?? []) as $l): ?>
<tr>
  <td><strong><?= e((string) $l['name']) ?></strong><br><span class="muted"><?= e((string) $l['phone']) ?> · <?= e((string) ($l['email'] ?? '')) ?></span></td>
  <td><?= e((string) ($l['package'] ?? '')) ?></td>
  <td>
    <form action="<?= e(mema_url('/admin/leads')) ?>" method="post" style="display:flex;gap:6px">
      <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>">
      <input type="hidden" name="id" value="<?= (int) $l['id'] ?>">
      <select name="status">
        <?php foreach (($statuses ?? []) as $s): ?>
        <option value="<?= e($s) ?>"<?= ((string) $l['status'] === $s) ? ' selected' : '' ?>><?= e($s) ?></option>
        <?php endforeach; ?>
      </select>
      <button class="btn btn--ghost" type="submit">Save</button>
    </form>
  </td>
  <td>
    <form action="<?= e(mema_url('/admin/leads')) ?>" method="post" onsubmit="return confirm('Delete?')">
      <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>">
      <input type="hidden" name="_action" value="delete">
      <input type="hidden" name="id" value="<?= (int) $l['id'] ?>">
      <button class="btn btn--danger" type="submit">Delete</button>
    </form>
  </td>
</tr>
<?php endforeach; ?>
<?php if (empty($rows)): ?><tr><td colspan="4" class="muted">No leads.</td></tr><?php endif; ?>
</tbody></table>
<p class="muted">Page <?= (int) ($page ?? 1) ?> of <?= (int) ($pages ?? 1) ?></p>
</div></div>
