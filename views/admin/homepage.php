<?php
/** MEMA Admin — homepage sections. Vars: $rows (homepage_sections). */
declare(strict_types=1);
require __DIR__ . '/_nav.php';
?>
<h1>Homepage sections</h1>
<form action="<?= e(mema_url('/admin/homepage')) ?>" method="post" style="border:1px solid #eee;border-radius:12px;padding:14px;margin-bottom:16px">
  <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>">
  <input type="hidden" name="id" value="0">
  <h3 style="margin:0">Add section</h3>
  <div class="grid2">
    <div><label>Key * (e.g. why_mema)</label><input name="section_key" required></div>
    <div><label>Title</label><input name="title"></div>
  </div>
  <label>Subtitle</label><input name="subtitle">
  <label>Body</label><textarea name="body" rows="3"></textarea>
  <div class="grid2">
    <div><label>Sort order</label><input name="sort_order" type="number" value="0"></div>
    <div><label>&nbsp;</label><label><input type="checkbox" name="is_active" value="1" checked style="width:auto"> Active</label></div>
  </div>
  <button class="btn" type="submit" style="margin-top:10px">Add section</button>
</form>
<table><thead><tr><th>Key</th><th>Title</th><th>Active</th><th></th></tr></thead><tbody>
<?php foreach (($rows ?? []) as $s): ?>
<tr>
  <td class="muted"><?= e((string) $s['section_key']) ?></td>
  <td><strong><?= e((string) ($s['title'] ?? '')) ?></strong><br><span class="muted"><?= e(mb_substr((string) ($s['subtitle'] ?? ''), 0, 80)) ?></span></td>
  <td><?= !empty($s['is_active']) ? 'Yes' : 'No' ?></td>
  <td>
    <form action="<?= e(mema_url('/admin/homepage')) ?>" method="post" style="display:inline-flex;gap:6px">
      <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>">
      <input type="hidden" name="id" value="<?= (int) $s['id'] ?>">
      <input type="hidden" name="section_key" value="<?= e((string) $s['section_key']) ?>">
      <input type="text" name="title" value="<?= e((string) ($s['title'] ?? '')) ?>" style="width:140px" aria-label="Section title">
      <button class="btn btn--ghost" type="submit">Save</button>
    </form>
    <form action="<?= e(mema_url('/admin/homepage')) ?>" method="post" style="display:inline" onsubmit="return confirm('Delete?')">
      <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>">
      <input type="hidden" name="_action" value="delete">
      <input type="hidden" name="id" value="<?= (int) $s['id'] ?>">
      <button class="btn btn--danger" type="submit">Delete</button>
    </form>
  </td>
</tr>
<?php endforeach; ?>
</tbody></table>
</div></div>
