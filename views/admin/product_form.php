<?php
/** MEMA Admin — product form. Vars: $row, $categories, $errors. */
declare(strict_types=1);
require __DIR__ . '/_nav.php';
$row = $row ?? [];
$errors = $errors ?? [];
$cats = $categories ?? [];
$err = static function (string $k) use ($errors): string {
    return isset($errors[$k]) ? '<div class="err">' . e((string) $errors[$k]) . '</div>' : '';
};
$id = (int) ($row['id'] ?? 0);
?>
<h1><?= $id > 0 ? 'Edit product' : 'New product' ?></h1>
<form action="<?= e(mema_url($id > 0 ? '/admin/products/edit/' . $id : '/admin/products/new')) ?>" method="post" enctype="multipart/form-data">
  <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>">
  <input type="hidden" name="id" value="<?= $id ?>">
  <div class="grid2">
    <div><label for="p-name">Name *</label><input id="p-name" name="name" value="<?= e((string) ($row['name'] ?? '')) ?>" required><?= $err('name') ?></div>
    <div><label for="p-slug">Slug</label><input id="p-slug" name="slug" value="<?= e((string) ($row['slug'] ?? '')) ?>" placeholder="auto from name"><?= $err('slug') ?></div>
  </div>
  <div class="grid2">
    <div><label for="p-cat">Category</label>
      <select id="p-cat" name="category_id"><option value="">— none —</option>
      <?php foreach ($cats as $c): ?>
        <option value="<?= (int) $c['id'] ?>"<?= ((int) ($row['category_id'] ?? 0) === (int) $c['id']) ? ' selected' : '' ?>><?= e((string) $c['name']) ?></option>
      <?php endforeach; ?></select><?= $err('category_id') ?></div>
    <div><label for="p-badge">Badge</label>
      <select id="p-badge" name="badge"><option value="">— none —</option>
      <?php foreach (['NEW','POPULAR','FEATURED','BUSINESS','PROMOTION'] as $b): ?>
        <option<?= (strtoupper((string) ($row['badge'] ?? '')) === $b) ? ' selected' : '' ?>><?= e($b) ?></option>
      <?php endforeach; ?></select><?= $err('badge') ?></div>
  </div>
  <label for="p-short">Short description</label>
  <input id="p-short" name="short_desc" maxlength="255" value="<?= e((string) ($row['short_desc'] ?? '')) ?>">
  <label for="p-desc">Description</label>
  <textarea id="p-desc" name="description" rows="5"><?= e((string) ($row['description'] ?? '')) ?></textarea>
  <div class="grid2">
    <div><label for="p-price">Price (empty = Contact us)</label><input id="p-price" name="price" inputmode="decimal" value="<?= e((string) ($row['price'] ?? '')) ?>"><?= $err('price') ?></div>
    <div><label for="p-old">Old price (markdowns only)</label><input id="p-old" name="old_price" inputmode="decimal" value="<?= e((string) ($row['old_price'] ?? '')) ?>"><?= $err('old_price') ?></div>
  </div>
  <div class="grid2">
    <div><label for="p-status">Status</label>
      <select id="p-status" name="status">
      <?php foreach (['active','inactive','draft'] as $s): ?>
        <option value="<?= e($s) ?>"<?= ((string) ($row['status'] ?? 'active') === $s) ? ' selected' : '' ?>><?= e($s) ?></option>
      <?php endforeach; ?></select><?= $err('status') ?></div>
    <div><label for="p-sort">Sort order</label><input id="p-sort" name="sort_order" type="number" value="<?= (int) ($row['sort_order'] ?? 0) ?>"></div>
  </div>
  <label><input type="checkbox" name="featured" value="1"<?= !empty($row['featured']) ? ' checked' : '' ?> style="width:auto"> Featured</label>
  <label for="p-img">Image (JPG/PNG/WEBP/PDF, max 5MB)</label>
  <?php if (!empty($row['image'])): ?><p class="muted">Current: <?= e((string) $row['image']) ?></p><?php endif; ?>
  <input id="p-img" type="file" name="image" accept=".jpg,.jpeg,.png,.webp,.pdf"><?= $err('image') ?>
  <div style="margin-top:14px;display:flex;gap:8px">
    <button class="btn" type="submit">Save product</button>
    <a class="btn btn--ghost" href="<?= e(mema_url('/admin/products')) ?>">Cancel</a>
  </div>
</form>
<?php if ($id > 0): ?>
<form action="<?= e(mema_url('/admin/products/delete')) ?>" method="post" onsubmit="return confirm('Delete this product?')" style="margin-top:12px">
  <input type="hidden" name="_csrf" value="<?= e(mema_csrf()) ?>">
  <input type="hidden" name="id" value="<?= $id ?>">
  <button class="btn btn--danger" type="submit">Delete</button>
</form>
<?php endif; ?>
</div></div>
