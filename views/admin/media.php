<?php
/** MEMA Admin — media library. Vars: $rows, $total, $page, $pages. */
declare(strict_types=1);
require __DIR__ . '/_nav.php';
?>
<h1>Images &amp; files <span class="muted">(<?= (int) ($total ?? 0) ?>)</span></h1>
<form action="<?= e(mema_url('/admin/media')) ?>" method="post" enctype="multipart/form-data" style="border:1px solid #eee;border-radius:12px;padding:14px;margin-bottom:16px">
  <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>">
  <label>Upload (PDF/JPG/PNG/WEBP, max 5MB)</label>
  <input type="file" name="file" required accept=".pdf,.jpg,.jpeg,.png,.webp">
  <button class="btn" type="submit" style="margin-top:10px">Upload</button>
</form>
<table><thead><tr><th>File</th><th>MIME</th><th>Size</th><th></th></tr></thead><tbody>
<?php foreach (($rows ?? []) as $m): ?>
<tr>
  <td><span class="muted"><?= e((string) $m['file_path']) ?></span><br><?= e((string) ($m['file_name'] ?? '')) ?></td>
  <td class="muted"><?= e((string) ($m['mime_type'] ?? '')) ?></td>
  <td class="muted"><?= e((string) ($m['size_bytes'] ?? '')) ?></td>
  <td>
    <form action="<?= e(mema_url('/admin/media')) ?>" method="post" onsubmit="return confirm('Delete file?')">
      <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>">
      <input type="hidden" name="_action" value="delete">
      <input type="hidden" name="id" value="<?= (int) $m['id'] ?>">
      <button class="btn btn--danger" type="submit">Delete</button>
    </form>
  </td>
</tr>
<?php endforeach; ?>
<?php if (empty($rows)): ?><tr><td colspan="4" class="muted">Library is empty.</td></tr><?php endif; ?>
</tbody></table>
</div></div>
