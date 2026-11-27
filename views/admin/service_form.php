<?php
/** MEMA Admin — service form. Vars: $row, $errors. */
declare(strict_types=1);
require __DIR__ . '/_nav.php';
$row = $row ?? [];
$errors = $errors ?? [];
$id = (int) ($row['id'] ?? 0);
$err = static function (string $k) use ($errors): string {
    return isset($errors[$k]) ? '<div class="err">' . e((string) $errors[$k]) . '</div>' : '';
};
?>
<h1><?= $id > 0 ? 'Edit service' : 'New service' ?></h1>
<form action="<?= e(mema_url($id > 0 ? '/admin/services/edit/' . $id : '/admin/services/new')) ?>" method="post" enctype="multipart/form-data">
  <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>">
  <input type="hidden" name="id" value="<?= $id ?>">
  <div class="grid2">
    <div><label for="s-name">Name *</label><input id="s-name" name="name" value="<?= e((string) ($row['name'] ?? '')) ?>" required><?= $err('name') ?></div>
    <div><label for="s-slug">Slug</label><input id="s-slug" name="slug" value="<?= e((string) ($row['slug'] ?? '')) ?>"><?= $err('slug') ?></div>
  </div>
  <label for="s-short">Short description</label><input id="s-short" name="short_desc" value="<?= e((string) ($row['short_desc'] ?? '')) ?>">
  <label for="s-desc">Description</label><textarea id="s-desc" name="description" rows="5"><?= e((string) ($row['description'] ?? '')) ?></textarea>
  <div class="grid2">
    <div><label for="s-icon">Icon</label><input id="s-icon" name="icon" value="<?= e((string) ($row['icon'] ?? '')) ?>"></div>
    <div><label for="s-price">Price (empty = Contact us)</label><input id="s-price" name="price" inputmode="decimal" value="<?= e((string) ($row['price'] ?? '')) ?>"><?= $err('price') ?></div>
  </div>
  <div class="grid2">
    <div><label for="s-status">Status</label><select id="s-status" name="status">
      <?php foreach (['active','inactive','draft'] as $s): ?>
      <option value="<?= e($s) ?>"<?= ((string) ($row['status'] ?? 'active') === $s) ? ' selected' : '' ?>><?= e($s) ?></option>
      <?php endforeach; ?></select></div>
    <div><label for="s-sort">Sort order</label><input id="s-sort" name="sort_order" type="number" value="<?= (int) ($row['sort_order'] ?? 0) ?>"></div>
  </div>
  <label><input type="checkbox" name="featured" value="1"<?= !empty($row['featured']) ? ' checked' : '' ?> style="width:auto"> Featured</label>
  <label for="s-img">Image (max 5MB)</label>
  <?php if (!empty($row['image'])): ?><p class="muted">Current: <?= e((string) $row['image']) ?></p><?php endif; ?>
  <input id="s-img" type="file" name="image" accept=".jpg,.jpeg,.png,.webp,.pdf"><?= $err('image') ?>
  <div style="margin-top:14px;display:flex;gap:8px"><button class="btn" type="submit">Save service</button>
  <a class="btn btn--ghost" href="<?= e(mema_url('/admin/services')) ?>">Cancel</a></div>
</form>
<?php if ($id > 0): ?>
<form action="<?= e(mema_url('/admin/services/delete')) ?>" method="post" onsubmit="return confirm('Delete this service?')" style="margin-top:12px">
  <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>"><input type="hidden" name="id" value="<?= $id ?>">
  <button class="btn btn--danger" type="submit">Delete</button>
</form>
<?php endif; ?>
</div></div>
