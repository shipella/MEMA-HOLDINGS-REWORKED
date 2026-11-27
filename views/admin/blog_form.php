<?php
/** MEMA Admin — blog form. Vars: $row, $categories, $errors. */
declare(strict_types=1);
require __DIR__ . '/_nav.php';
$row = $row ?? [];
$errors = $errors ?? [];
$id = (int) ($row['id'] ?? 0);
?>
<h1><?= $id > 0 ? 'Edit post' : 'New post' ?></h1>
<form action="<?= e(mema_url($id > 0 ? '/admin/blog/edit/' . $id : '/admin/blog/new')) ?>" method="post" enctype="multipart/form-data">
  <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>">
  <input type="hidden" name="id" value="<?= $id ?>">
  <div class="grid2">
    <div><label>Title *</label><input name="title" value="<?= e((string) ($row['title'] ?? '')) ?>" required></div>
    <div><label>Slug</label><input name="slug" value="<?= e((string) ($row['slug'] ?? '')) ?>"></div>
  </div>
  <div class="grid2">
    <div><label>Category</label><select name="category_id"><option value="">— none —</option>
      <?php foreach (($categories ?? []) as $c): ?>
      <option value="<?= (int) $c['id'] ?>"<?= ((int) ($row['category_id'] ?? 0) === (int) $c['id']) ? ' selected' : '' ?>><?= e((string) $c['name']) ?></option>
      <?php endforeach; ?></select></div>
    <div><label>Author</label><input name="author" value="<?= e((string) ($row['author'] ?? '')) ?>"></div>
  </div>
  <label>Excerpt</label><textarea name="excerpt" rows="2"><?= e((string) ($row['excerpt'] ?? '')) ?></textarea>
  <label>Body</label><textarea name="body" rows="8"><?= e((string) ($row['body'] ?? '')) ?></textarea>
  <div class="grid2">
    <div><label>Status</label><select name="status">
      <?php foreach (['draft','published'] as $s): ?>
      <option value="<?= e($s) ?>"<?= ((string) ($row['status'] ?? 'draft') === $s) ? ' selected' : '' ?>><?= e($s) ?></option>
      <?php endforeach; ?></select></div>
    <div><label>&nbsp;</label><label><input type="checkbox" name="featured" value="1"<?= !empty($row['featured']) ? ' checked' : '' ?> style="width:auto"> Featured</label></div>
  </div>
  <label>Cover image (max 5MB)</label>
  <?php if (!empty($row['image'])): ?><p class="muted">Current: <?= e((string) $row['image']) ?></p><?php endif; ?>
  <input type="file" name="image" accept=".jpg,.jpeg,.png,.webp">
  <div style="margin-top:14px;display:flex;gap:8px"><button class="btn" type="submit">Save post</button>
  <a class="btn btn--ghost" href="<?= e(mema_url('/admin/blog')) ?>">Cancel</a></div>
</form>
<?php if ($id > 0): ?>
<form action="<?= e(mema_url('/admin/blog/delete')) ?>" method="post" onsubmit="return confirm('Delete?')" style="margin-top:12px">
  <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>"><input type="hidden" name="id" value="<?= $id ?>">
  <button class="btn btn--danger" type="submit">Delete</button>
</form>
<?php endif; ?>
</div></div>
