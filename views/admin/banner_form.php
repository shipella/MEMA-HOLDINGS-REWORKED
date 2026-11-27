<?php
/** MEMA Admin — banner form. Vars: $row, $errors. */
declare(strict_types=1);
require __DIR__ . '/_nav.php';
$row = $row ?? [];
$errors = $errors ?? [];
$id = (int) ($row['id'] ?? 0);
?>
<h1><?= $id > 0 ? 'Edit banner' : 'New banner' ?></h1>
<form action="<?= e(mema_url($id > 0 ? '/admin/banners/edit/' . $id : '/admin/banners/new')) ?>" method="post" enctype="multipart/form-data">
  <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>">
  <input type="hidden" name="id" value="<?= $id ?>">
  <label>Headline *</label><input name="headline" value="<?= e((string) ($row['headline'] ?? '')) ?>" required>
  <?php if (isset($errors['headline'])): ?><div class="err"><?= e($errors['headline']) ?></div><?php endif; ?>
  <label>Eyebrow</label><input name="eyebrow" value="<?= e((string) ($row['eyebrow'] ?? '')) ?>">
  <label>Description</label><textarea name="description" rows="3"><?= e((string) ($row['description'] ?? '')) ?></textarea>
  <div class="grid2">
    <div><label>Primary label</label><input name="primary_label" value="<?= e((string) ($row['primary_label'] ?? '')) ?>"></div>
    <div><label>Primary URL</label><input name="primary_url" value="<?= e((string) ($row['primary_url'] ?? '')) ?>"></div>
  </div>
  <div class="grid2">
    <div><label>Secondary label</label><input name="secondary_label" value="<?= e((string) ($row['secondary_label'] ?? '')) ?>"></div>
    <div><label>Secondary URL</label><input name="secondary_url" value="<?= e((string) ($row['secondary_url'] ?? '')) ?>"></div>
  </div>
  <div class="grid2">
    <div><label>Sort order</label><input name="sort_order" type="number" value="<?= (int) ($row['sort_order'] ?? 0) ?>"></div>
    <div><label>&nbsp;</label><label><input type="checkbox" name="is_active" value="1"<?= !empty($row['is_active']) ? ' checked' : '' ?> style="width:auto"> Active</label></div>
  </div>
  <label>Background image (max 5MB)</label>
  <?php if (!empty($row['background_image'])): ?><p class="muted">Current: <?= e((string) $row['background_image']) ?></p><?php endif; ?>
  <input type="file" name="background_image" accept=".jpg,.jpeg,.png,.webp">
  <div style="margin-top:14px;display:flex;gap:8px"><button class="btn" type="submit">Save banner</button>
  <a class="btn btn--ghost" href="<?= e(mema_url('/admin/banners')) ?>">Cancel</a></div>
</form>
<?php if ($id > 0): ?>
<form action="<?= e(mema_url('/admin/banners/delete')) ?>" method="post" onsubmit="return confirm('Delete?')" style="margin-top:12px">
  <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>"><input type="hidden" name="id" value="<?= $id ?>">
  <button class="btn btn--danger" type="submit">Delete</button>
</form>
<?php endif; ?>
</div></div>
