<?php
/** MEMA Admin — FAQs. Vars: $rows. */
declare(strict_types=1);
require __DIR__ . '/_nav.php';
?>
<h1>FAQs</h1>
<form action="<?= e(mema_url('/admin/faqs')) ?>" method="post" style="border:1px solid #eee;border-radius:12px;padding:14px;margin-bottom:16px">
  <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>">
  <input type="hidden" name="id" value="0">
  <h3 style="margin:0">Add FAQ</h3>
  <div class="grid2">
    <div><label>Category</label><select name="category">
      <?php foreach (['Internet','FWA','VodaFibre','Lipa','M-Kulima','M2M','General'] as $c): ?>
      <option><?= e($c) ?></option><?php endforeach; ?></select></div>
    <div><label>Sort order</label><input name="sort_order" type="number" value="0"></div>
  </div>
  <label>Question *</label><input name="question" required>
  <label>Answer *</label><textarea name="answer" rows="3" required></textarea>
  <label><input type="checkbox" name="is_active" value="1" checked style="width:auto"> Active</label>
  <div><button class="btn" type="submit" style="margin-top:10px">Add FAQ</button></div>
</form>
<table><thead><tr><th>Category</th><th>Q / A</th><th></th></tr></thead><tbody>
<?php foreach (($rows ?? []) as $f): ?>
<tr>
  <td><?= e((string) $f['category']) ?></td>
  <td><strong><?= e((string) $f['question']) ?></strong><br><span class="muted"><?= e(mb_substr((string) $f['answer'], 0, 160)) ?></span></td>
  <td>
    <form action="<?= e(mema_url('/admin/faqs')) ?>" method="post" style="display:inline" onsubmit="return confirm('Delete?')">
      <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>">
      <input type="hidden" name="_action" value="delete">
      <input type="hidden" name="id" value="<?= (int) $f['id'] ?>">
      <button class="btn btn--danger" type="submit">Delete</button>
    </form>
  </td>
</tr>
<?php endforeach; ?>
</tbody></table>
</div></div>
